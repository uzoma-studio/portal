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

import { updateEntry, updatePage } from '@root/data/createContent.server';
import { handleMediaUpload, loadDraftFromLocalStorage, clearDraftFromLocalStorage, getDraftImage, deleteDraftImage, saveDraftToLocalStorageUtil } from '@/utils/helpers';
import useKeyboardShortcuts from '@/editor/hooks/useKeyboardShortcuts';
import PagesSidebar from '@/editor/menus/components/PagesSidebar'

// Compare persisted data while ignoring editor-only values that cannot be meaningfully saved.
const signatureFor = (value) => JSON.stringify(value, (key, item) => {
    if (key === 'file' || key === 'isEdited') return undefined;
    if (key === 'url' && typeof item === 'string' && item.startsWith('blob:')) return undefined;
    return item;
});

const Index = () => {
    const { space, setSpace, pages, settings, setSettings, isCurrentUserSpaceOwner, images: spaceImages, texts: spaceTexts, message, setMessage, setTexts, setPages, setImages, loadingState } = useSpace()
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
    const [saveStatus, setSaveStatus] = useState('saved')

    const [currentEditImageId, setCurrentEditImageId] = useState(null)
    const [currentEditTextId, setCurrentEditTextId] = useState(null)
    const [selectedElementPosition, setSelectedElementPosition] = useState(null)
    // const [showImageDialogModal, setShowImageDialogModal] = useState(false)

    const [backgroundDimensions, setBackgroundDimensions] = useState({ width: 0, height: 0 });
    const [hasDraftRestored, setHasDraftRestored] = useState(false);
    // Keep the last server-confirmed snapshot for dirty checks and page-level diffs.
    const savedSnapshotRef = useRef(null);
    // A ref prevents overlapping saves before React has updated isSaving.
    const isSavingRef = useRef(false);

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

    // Restore the local draft after the server data loads, but keep the server state as the save baseline.
    useEffect(() => {
        const restoreDraft = async () => {
            if (space?.id && !loadingState?.isLoading && isCurrentUserSpaceOwner && !hasDraftRestored) {
                const savedSnapshot = {
                    images: spaceImages,
                    texts: spaceTexts,
                    pages,
                    space,
                };
                const draft = loadDraftFromLocalStorage(space.id);
                if (!draft) {
                    savedSnapshotRef.current = savedSnapshot;
                    setHasDraftRestored(true);
                    return;
                }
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
                savedSnapshotRef.current = savedSnapshot;
                setHasDraftRestored(true);
            }
        };
        restoreDraft();
    }, [space?.id, isCurrentUserSpaceOwner, loadingState?.isLoading, hasDraftRestored]);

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

    // Save the current space and any changed pages; auto-save keeps the editor open.
    const saveSpaceEdits = async ({ autoSave = false, exitBuildMode = !autoSave } = {}) => {
        if (isSavingRef.current) return false;
        isSavingRef.current = true;
        setIsSaving(true);
        setSaveStatus('saving');
        const snapshot = { images: spaceImages, texts: spaceTexts, pages, space };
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
                                throw new Error(`Failed to save ${image.image?.alt || 'image'}`);
                            }
                        } catch (error) {
                            console.error('Error uploading image:', error);
                            throw new Error(`Error saving ${image.image?.alt || 'image'}: ${error.message}`);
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
            
            // Page positions are stored as separate records, so only update pages that differ from baseline.
            const baselinePages = savedSnapshotRef.current?.pages || [];
            const changedPages = pages.filter(page => {
                const previousPage = baselinePages.find(previous => previous.id === page.id);
                return !previousPage || signatureFor(previousPage) !== signatureFor(page);
            });
            const [updatedSpace] = await Promise.all([
                updateEntry('spaces', space.id, spaceData),
                ...changedPages.map(page => updatePage(page.id, page)),
            ]);
            
            if (updatedSpace?.id) {
                await Promise.all(spaceImages.filter(image => image.localId).map(image => deleteDraftImage(image.localId)));
                clearDraftFromLocalStorage(space.id);
                // Payload assigns IDs to array rows; its returned document also has the canonical saved image relationships.
                const persistedImages = (updatedSpace.images || updatedImages).map((savedImage, index) => {
                    const localImage = updatedImages[index] || {};
                    const savedMedia = savedImage.image;
                    return {
                        ...localImage,
                        ...savedImage,
                        id: savedImage.id || localImage.id,
                        image: savedMedia && typeof savedMedia === 'object' && savedMedia.url
                            ? savedMedia
                            : localImage.image,
                    };
                });
                const persistedSpace = { ...spaceData, images: persistedImages };
                // Advance the baseline only after the server confirms the save.
                const persistedSnapshot = {
                    images: persistedImages,
                    texts: updatedTexts,
                    pages: snapshot.pages,
                    space: persistedSpace,
                };
                savedSnapshotRef.current = persistedSnapshot;
                setImages(persistedImages);
                setTexts(updatedTexts);
                setSpace(persistedSpace);
                setSaveStatus('saved');
                if (!autoSave) setMessage({ type: 'success', text: 'Space saved successfully!' });
            } else {
                throw new Error('Failed to save space. Please try again.');
            }
            
            isSavingRef.current = false;
            setIsSaving(false);
            if (exitBuildMode) setIsBuildMode(false);
            return true;
        } catch (error) {
            isSavingRef.current = false;
            setIsSaving(false);
            setSaveStatus('error');
            console.error('Error in saveSpaceEdits:', error);
            if (!autoSave) setMessage({ type: 'error', text: `Error saving space: ${error.message}` });
            return false;
        }
    }

    // Keep a recovery draft immediately, then debounce the server save while the owner is editing.
    useEffect(() => {
        if (!isCurrentUserSpaceOwner || !isBuildMode || !hasDraftRestored || !space?.id || !savedSnapshotRef.current) return;

        const currentSnapshot = { images: spaceImages, texts: spaceTexts, pages, space };
        if (signatureFor(currentSnapshot) === signatureFor(savedSnapshotRef.current)) return;

        setSaveStatus('unsaved');
        saveDraftToLocalStorageUtil(space.id, currentSnapshot);
        let timeout;
        const runSave = () => {
            if (isSavingRef.current) {
                timeout = setTimeout(runSave, 300);
                return;
            }
            saveSpaceEdits({ autoSave: true, exitBuildMode: false });
        };
        timeout = setTimeout(runSave, 900);

        return () => clearTimeout(timeout);
    }, [spaceImages, spaceTexts, pages, space, isCurrentUserSpaceOwner, isBuildMode, hasDraftRestored, space?.id]);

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
                                    saveStatus={saveStatus}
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
