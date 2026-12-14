import React, { useState, useRef, useEffect } from 'react'
import Image from 'next/image';

import { StyledDisplayModeWrapper, StyledHeaderContainer, StyledPortalLogo, StyledControlsContainer } from './styles'
import { StyledMessage } from '@/styles/rootStyles';

import RenderPages from '@/utils/renderPages';
import SinglePage from '@/content/singlePage'
import BackgroundContainer from '@/content/layout/BackgroundContainer'

import { useSpace } from '@/context/SpaceProvider';
import { useAuth } from '@/context/AuthProvider';

import Icon from '@/content/displayModes/icon'
import Hotspot from '@/content/displayModes/hotspot'
import ImageDisplay from '@/content/displayModes/image'
import WindowDisplay from '@/content/displayModes/window'

import DragIconToPosition from '@/editor/components/DragIconToPosition'
import Toolbar from '@/editor/menus/Toolbar'
import ActionControls from '@/editor/menus/ActionControls'
import ElementControl from '@/editor/menus/ElementControl'
import ModalWrapper from '@/editor/modals/ModalWrapper';
import AddPageModal from '@/editor/modals/AddPageModal';
import EditSpaceModal from '@/editor/modals/EditSpaceModal'

import RenderSpaceImages from '@/content/renderers/RenderSpaceImages'
import RenderSpaceTexts from '@/content/renderers/RenderSpaceTexts'

import UserProfile from '@/widgets/Authentication/UserProfile';

import { updateEntry } from '@root/data/createContent.server';
import { handleMediaUpload, loadDraftFromLocalStorage, clearDraftFromLocalStorage, getDraftImage, deleteDraftImage } from '@/utils/helpers';
import useKeyboardShortcuts from '@/editor/hooks/useKeyboardShortcuts';
import PagesSidebar from '@/editor/menus/components/PagesSidebar'

const Index = () => {
    const { space, setSpace, pages, settings, setSettings, isCurrentUserSpaceOwner, images: spaceImages, texts: spaceTexts, message, setMessage, setTexts, setImages } = useSpace()
    const { user } = useAuth()

    const containerRef = useRef(null)

    const theme = settings?.theme
    const environment = theme?.style?.environment
    const showEnvironment = theme?.style?.showEnvironment
    const showFooter = theme?.style?.menu?.showFooter

    const [currentPageId, setCurrentPageId] = useState(null)
    const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 })
    const [draggedIconPageId, setDraggedIconPageId] = useState(null)
    
    const [isBuildMode, setIsBuildMode] = useState(isCurrentUserSpaceOwner)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [pageCoords, setPageCoords] = useState(null)
    const [showEditSpaceModal, setShowEditSpaceModal] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const [currentEditImageId, setCurrentEditImageId] = useState(null)
    const [currentEditTextId, setCurrentEditTextId] = useState(null)
    const [selectedElementPosition, setSelectedElementPosition] = useState(null)
    // const [showImageDialogModal, setShowImageDialogModal] = useState(false)

    const [backgroundDimensions, setBackgroundDimensions] = useState({ width: 0, height: 0 });
    const [hasDraftRestored, setHasDraftRestored] = useState(false);

    useKeyboardShortcuts({
        isBuildMode,
        space,
        settings,
        spaceImages,
        spaceTexts,
        selectedImageId: currentEditImageId,
        selectedTextId: currentEditTextId,
        setSpace,
        setSettings,
        setImages,
        setTexts,
        setCurrentEditImageId,
        setCurrentEditTextId,
    });

    const currentPage = pages.find(p => p.id === currentPageId)

    // Restore draft on mount
    useEffect(() => {
        const restoreDraft = async () => {
            if (space?.id && isCurrentUserSpaceOwner && !hasDraftRestored) {
                const draft = loadDraftFromLocalStorage(space.id);
                if (!draft) return;
                const restoredImages = await Promise.all((draft.images || []).map(async image => {
                    const normalizedImage = {
                        ...image,
                        linkToPage: image.linkToPage && typeof image.linkToPage === 'object'
                            ? image.linkToPage.id ?? image.linkToPage._id ?? null
                            : image.linkToPage ?? null,
                    };
                    if (!image.localId) return normalizedImage;
                    const file = await getDraftImage(image.localId);
                    return file ? {
                        ...normalizedImage,
                        file,
                        image: { ...image.image, url: URL.createObjectURL(file) },
                    } : normalizedImage;
                }));
                setImages(restoredImages);
                setTexts((draft.texts || []).map(text => ({
                    ...text,
                    linkToPage: text.linkToPage && typeof text.linkToPage === 'object'
                        ? text.linkToPage.id ?? text.linkToPage._id ?? null
                        : text.linkToPage ?? null,
                })));
                if (draft.space) {
                    setSpace(draft.space);
                    if (draft.space.settings) {
                        setSettings(draft.space.settings);
                    }
                }
                setHasDraftRestored(true);
            }
        };
        restoreDraft();
    }, [space?.id, isCurrentUserSpaceOwner]);

    const getDisplayMode = (pageData) => {
        const getDisplayModePosition = isBuildMode && draggedIconPageId === pageData.id ? dragPosition : pageData.themeConfig.position
        const pageConfig = {
            ...pageData.themeConfig,
            position: getDisplayModePosition
        }
        
        const displayModes = {
            icon: <Icon pageData={pageData} pageConfig={pageConfig} />,
            hotspot: <Hotspot pageData={pageData} pageConfig={pageConfig} spaceTheme={theme} />,
            image: <ImageDisplay pageData={pageData} pageConfig={pageConfig} />,
            window: <WindowDisplay pageData={pageData} pageConfig={pageConfig} spaceTheme={theme} />
        }

        //use the display mode set in the page theme
        return displayModes[pageData.themeConfig.displayMode]
    }
    
    const openAddPageModal = (currentTarget, clientX, clientY) => {
        
        setIsModalOpen(true)
            
        // Calculate the coordinates of the to-be-created page display
        const rect = currentTarget.getBoundingClientRect();
        
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        
        const xPercent = (x / rect.width) * 100;
        const yPercent = (y / rect.height) * 100;
        setPageCoords({ x: xPercent, y: yPercent})
    }

    const saveSpaceEdits = async () => {
        setIsSaving(true);
        try {
            // Start with existing non-preview images
            const updatedImages = spaceImages.filter(img => !img.isPreview);
            
            // Process edited images
            for (const image of spaceImages) {
                if (image.isEdited) {
                    if (image.isPreview) {
                        try {
                            // Draft image files stay in IndexedDB until the user saves the space.
                            const file = image.file || await getDraftImage(image.localId);
                            // The editor renders the media URL immediately after save, so keep the full media doc in state.
                            const imageUpload = image.image?.id
                                ? image.image
                                : (file ? await handleMediaUpload(file, true) : null);

                            if (imageUpload?.id) {
                                updatedImages.push({
                                    image: imageUpload,
                                    size: image.size,
                                    position: image.position,
                                    linkToPage: image.linkToPage
                                });
                            } else {
                                setMessage({ type: 'error', text: `Failed to save ${image.image?.alt || 'image'}` });
                                setIsSaving(false);
                                return;
                            }
                        } catch (error) {
                            console.error('Error uploading image:', error);
                            setIsSaving(false);
                            setMessage({ type: 'error', text: `Error saving ${image.image?.alt || 'image'}: ${error.message}` });
                            return;
                        }
                    } else {
                        // Update existing image properties
                        const idx = updatedImages.findIndex(existing => existing.id === image.id);
                        if (idx !== -1) {
                            updatedImages[idx] = {
                                ...updatedImages[idx],
                                size: image.size,
                                position: image.position,
                                linkToPage: image.linkToPage
                            };
                        }
                    }
                }
            }

            // Process edited texts
            const updatedTexts = spaceTexts.map(text => {
                if (text.isEdited) {
                    return {
                        ...text,
                        isEdited: false
                    };
                }
                return text;
            });

            const spaceData = {
                ...space,
                images: updatedImages,
                texts: updatedTexts
            };
            
            const updatedSpace = await updateEntry('spaces', space.id, spaceData);
            
            if (updatedSpace?.id) {
                await Promise.all(spaceImages.filter(image => image.localId).map(image => deleteDraftImage(image.localId)));
                clearDraftFromLocalStorage(space.id);
                setMessage({ type: 'success', text: 'Space edited successfully!' });
            } else {
                setMessage({ type: 'error', text: 'Failed to edit space. Please try again' });
            }
            
            setIsSaving(false);
            setTimeout(() => {
                setMessage({ type: '', text: '' });
            }, 1500);

            setIsBuildMode(false);
        } catch (error) {
            setIsSaving(false);
            console.error('Error in saveSpaceEdits:', error);
            setMessage({ type: 'error', text: `Error saving space: ${error.message}` });
        }
    }

    return (
        <BackgroundContainer 
            isBuildMode={isBuildMode}
            setIsBuildMode={setIsBuildMode}
            currentEditImageId={currentEditImageId}
            setCurrentEditImageId={setCurrentEditImageId}
            currentEditTextId={currentEditTextId}
            setCurrentEditTextId={setCurrentEditTextId}
            openAddPageModal={openAddPageModal}
            backgroundDimensions={backgroundDimensions}
            setBackgroundDimensions={setBackgroundDimensions}
        >
            <StyledHeaderContainer>
                {
                    isCurrentUserSpaceOwner ? (
                        <>
                            {portalLogo}

                            <h1>{space.name}</h1>

                            <StyledControlsContainer>
                                <ActionControls
                                    isBuildMode={isBuildMode}
                                    setIsBuildMode={setIsBuildMode}
                                    setShowEditSpaceModal={setShowEditSpaceModal}
                                    saveSpaceEdits={saveSpaceEdits}
                                    isSaving={isSaving}
                                    setCurrentPageId={setCurrentPageId}
                                />
                                <PagesSidebar
                                    setCurrentPageId={setCurrentPageId}
                                />
                                <UserProfile />
                            </StyledControlsContainer>
                        </>
                    ):
                    (
                        <>
                            { portalLogo }
                            <p>{` `}</p>
                            <StyledControlsContainer>
                                <PagesSidebar
                                    setCurrentPageId={setCurrentPageId}
                                />
                                { user && <UserProfile /> }
                            </StyledControlsContainer>
                        </>
                    )
                }
            </StyledHeaderContainer>


            {/* Render Pages in their display modes TODO: Move to RenderPages component */}
            {
                theme && pages.map((pageData) => {
                    if(pageData.themeConfig.displayMode === 'none'){
                        return 
                    } else {
                        return <StyledDisplayModeWrapper 
                            key={pageData.id} 
                            onClick={() => {
                                if (!isBuildMode) {
                                    setCurrentPageId(pageData.id);
                                } else {
                                    // TODO: Currently need to click first to be able to then drag but drag should be possible once I click the icon/hotspot etc
                                    setDraggedIconPageId(pageData.id)
                                    setDragPosition(pageData.themeConfig.position || { x: 0, y: 0 });
                                }
                            }}
                            style={{cursor: isBuildMode ? 'move' : 'pointer'}}
                        >
                            { isBuildMode && draggedIconPageId === pageData.id ? 
                                <DragIconToPosition
                                    containerRef={containerRef}
                                    pageData={pageData}
                                    dragPosition={dragPosition}
                                    setDragPosition={setDragPosition}
                                    setDraggedIconPageId={setDraggedIconPageId}
                                >
                                    {getDisplayMode(pageData)}
                                </DragIconToPosition>
                                :
                                getDisplayMode(pageData)
                            }
                        </StyledDisplayModeWrapper>
                    }
                })
            }
            {/* Render Images */}
            <RenderSpaceImages 
                isBuildMode={isBuildMode}
                setCurrentEditImageId={setCurrentEditImageId}
                currentEditImageId={currentEditImageId}
                backgroundDimensions={backgroundDimensions}
                setSelectedElementPosition={setSelectedElementPosition}
                setCurrentPageId={setCurrentPageId}
            />
            {/* Render Text */}
            <RenderSpaceTexts 
                isBuildMode={isBuildMode}
                setCurrentEditTextId={setCurrentEditTextId}
                currentEditTextId={currentEditTextId}
                backgroundDimensions={backgroundDimensions}
                setSelectedElementPosition={setSelectedElementPosition}
                setCurrentPageId={setCurrentPageId}
            />

            {/* Render Currently Opened Page */}
            {
                currentPage && 
                    <RenderPages>
                        <SinglePage
                            pageData={currentPage}
                            pageConfig={currentPage.themeConfig}
                            spaceTheme={theme}
                            showPage={currentPage}
                            setShowPage={setCurrentPageId}
                        />
                    </RenderPages>
            }

            {/* Render Build Mode */}
            { isBuildMode && isCurrentUserSpaceOwner &&
                <>
                    { isModalOpen && 
                        <ModalWrapper tabName='Add Page' modalCloseFn={() => setIsModalOpen(false)} isFullHeight={true}>
                            <AddPageModal
                                setIsModalOpen={setIsModalOpen} 
                                isCreatePageMode={true}  
                                pageCoords={pageCoords}
                            />
                        </ModalWrapper>
                    }
                    <ElementControl
                        selectedImageId={currentEditImageId}
                        selectedTextId={currentEditTextId}
                        elementPosition={selectedElementPosition}
                        backgroundDimensions={backgroundDimensions}
                        setCurrentPageId={setCurrentPageId}
                        setCurrentEditImageId={setCurrentEditImageId}
                        setCurrentEditTextId={setCurrentEditTextId}
                        setMessage={setMessage}
                    />

                    <Toolbar 
                        backgroundDimensions={backgroundDimensions} 
                    />
                    {message.text && (
                        <StyledMessage className={message.type}>{message.text}</StyledMessage>
                    )}
                    { showEditSpaceModal && <EditSpaceModal modalCloseFn={() => setShowEditSpaceModal(false)} />}
                </>
            }
        </BackgroundContainer>
    )
}

const portalLogo = <StyledPortalLogo href="/">
                    <div style={{backgroundColor: '#fff', width: '52px', height: '52px', borderRadius: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                        <Image src="/logo.png" alt="Portal Logo" width={48} height={48} />
                    </div>
                </StyledPortalLogo>

export default Index
