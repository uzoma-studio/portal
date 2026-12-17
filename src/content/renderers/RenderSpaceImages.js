import React, { useEffect, useState } from 'react'
import { Rnd } from 'react-rnd';
import styled from 'styled-components';
import Image from 'next/image';
import { useSpace } from '@/context/SpaceProvider';
import { useSaveDraft } from '@/hooks/useSaveDraft';

const RenderSpaceImages = ({ isBuildMode, currentEditImageId, setCurrentEditImageId, backgroundDimensions, setSelectedElementPosition, setCurrentPageId }) => {
    
    const { images: spaceImages, setImages, pages } = useSpace()
    const { saveDraft } = useSaveDraft()
    const [currentDimensions, setCurrentDimensions] = useState({ width: 0, height: 0 });
    const [resizedImages, setResizedImages] = useState(new Set());
    const [hoveredImageId, setHoveredImageId] = useState(null);
    const [loadedAspectRatios, setLoadedAspectRatios] = useState({});

    // Update dimensions when backgroundDimensions change
    useEffect(() => {
        const dimensions = backgroundDimensions?.width > 0 && backgroundDimensions?.height > 0 
            ? backgroundDimensions 
            : { width: window.innerWidth || 1200, height: window.innerHeight || 800 };
        
        setCurrentDimensions(dimensions);
    }, [backgroundDimensions]);
    
    const handleImageClick = (id, event) => {
        if (isBuildMode) {
            setCurrentEditImageId(id);
            // Get the element's position for ElementControl
            const rect = event.currentTarget.getBoundingClientRect();
            setSelectedElementPosition({
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height
            });
        } else {
            // In preview mode, check if image is linked to a page
            const image = spaceImages.find(img => img.id === id);
            if (image?.linkToPage) {
                setCurrentPageId(image.linkToPage);
            }
        }
    };
    
    
    return (
        <>
            { spaceImages.map(({ id, image, position, size, linkToPage, rotation = 0, flipX = false, flipY = false }, index) => {
                // Calculate pixel positions from percentages
                
                const pixelX = (position.x / 100) * currentDimensions.width
                const pixelY = (position.y / 100) * currentDimensions.height

                // Calculate size from percentages
                const pixelWidth = (size.width / 100) * currentDimensions.width
                const pixelHeight = (size.height / 100) * currentDimensions.height
                const aspectRatio = image?.width > 0 && image?.height > 0
                    ? image.width / image.height
                    : loadedAspectRatios[id]
                // Fit the resize frame to the visible image content when stored dimensions have letterboxing.
                const visibleWidth = aspectRatio
                    ? Math.min(pixelWidth, pixelHeight * aspectRatio)
                    : pixelWidth
                const visibleHeight = aspectRatio
                    ? visibleWidth / aspectRatio
                    : pixelHeight
                const visibleX = pixelX + (pixelWidth - visibleWidth) / 2
                const visibleY = pixelY + (pixelHeight - visibleHeight) / 2

                return <Rnd
                        key={id}
                        position={{
                            x: visibleX,
                            y: visibleY
                        }}
                        size={{
                            width: visibleWidth,
                            height: visibleHeight
                        }}
                        lockAspectRatio={aspectRatio || true}
                        onClick={(e) => handleImageClick(id, e)}
                        onMouseEnter={() => setHoveredImageId(id)}
                        onMouseLeave={() => setHoveredImageId(null)}
                        onResizeStop={(e, direction, ref, delta, position) => {
                            // Save the new size dimensions of the preview image
                            const updatedImages = spaceImages.map((img, idx) => {
                                if (idx === index) {
                                    const imgWidthPx = Number(ref.style.width.split('px')[0])
                                    const imgHeightPx = Number(ref.style.height.split('px')[0])
                                    return {
                                        ...img,
                                        size: {
                                            width: (imgWidthPx / currentDimensions.width) * 100,
                                            height: (imgHeightPx / currentDimensions.height) * 100
                                        },
                                        position: {
                                            x: (position.x / currentDimensions.width) * 100,
                                            y: (position.y / currentDimensions.height) * 100
                                        },
                                        isEdited: true
                                    };
                                }
                                return img;
                            });
                            setImages(updatedImages);
                            setResizedImages(prev => new Set([...prev, id]));
                            
                            // Save draft on interaction with updated values
                            // TODO: Make this automatic on every change to images, texts, and settings instead of having to call it manually in every interaction handler
                            saveDraft(updatedImages);
                        }}
                        onDragStop={(e, direction) => {
                            const updatedImages = spaceImages.map((img, idx) => {
                                if (idx === index) {
                                return {
                                    ...img,
                                    position: {
                                    x: (direction.x / currentDimensions.width) * 100,
                                    y: (direction.y / currentDimensions.height) * 100
                                    },
                                    size: {
                                        width: (visibleWidth / currentDimensions.width) * 100,
                                        height: (visibleHeight / currentDimensions.height) * 100
                                    },
                                    isEdited: true
                                };
                                }
                                return img;
                            });
                            
                            setImages(updatedImages);
                            setCurrentEditImageId(null);
                            
                            // Save draft on interaction with updated values
                            saveDraft(updatedImages);
                        }}
                        disableDragging={!isBuildMode}
                        enableResizing={isBuildMode}
                        className={isBuildMode && currentEditImageId === id ? 'active-edit-image' : ''}
                    >
                        <StyledSpaceImage
                            $zIndex={index+1}
                            $hasLink={!!linkToPage}
                            $isCurrentEditImage={currentEditImageId === id}
                            $isBuildMode={isBuildMode}
                            $rotation={rotation}
                            $flipX={flipX}
                            $flipY={flipY}
                            onDragStart={(e) => e.preventDefault()}
                        >
                            <Image
                                src={image.url} 
                                alt={image.alt || `space image ${image.filename}`}
                                // Preview images use blob URLs until the space is saved; bypass Next's optimizer for those.
                                unoptimized={image.url?.startsWith('blob:') || image.url?.startsWith('data:')}
                                fill
                                style={{ objectFit: 'contain' }}
                                onLoad={(event) => {
                                    const { naturalWidth, naturalHeight } = event.currentTarget;
                                    if (!naturalWidth || !naturalHeight || loadedAspectRatios[id]) return;
                                    setLoadedAspectRatios(prev => ({
                                        ...prev,
                                        [id]: naturalWidth / naturalHeight,
                                    }));
                                }}
                                draggable={false}
                            />
                            {hoveredImageId === id && linkToPage && (() => {
                                let tooltipText = '';
                                if(typeof linkToPage === 'string'){
                                    tooltipText = linkToPage
                                } else if(typeof linkToPage === 'object' && linkToPage.contentType === 'page'){
                                    tooltipText = linkToPage.title
                                } else if(typeof linkToPage === 'number') {
                                    tooltipText = pages?.find(p => p.id === linkToPage )?.title
                                } else {
                                    tooltipText = 'Internal link'
                                }
                                return <StyledImageTooltip>{tooltipText}</StyledImageTooltip>;
                            })()}
                        </StyledSpaceImage>
                    </Rnd>
                })
            }
        </>
    )
}

export default RenderSpaceImages

export const StyledSpaceImage = styled.div`
    position: relative;
    width: 100%;
    height: 100%;
    object-fit: cover;
    overflow: visible;
    cursor: ${props => {
        if (!props.$isBuildMode) {
            return props.$hasLink ? 'pointer' : 'default';
        }
        return props.$isCurrentEditImage ? 'move' : 'grab';
    }};
    transition: transform 0.2s ease;
    transform: rotate(${props => props.$rotation || 0}deg) scaleX(${props => props.$flipX ? -1 : 1}) scaleY(${props => props.$flipY ? -1 : 1});

    ${props => props.$hasLink && `
        &:hover {
            transform: rotate(${props.$rotation || 0}deg) scaleX(${props.$flipX ? -1 : 1}) scaleY(${props.$flipY ? -1 : 1}) scale(1.05);
        }
    `}
`

export const StyledImageTooltip = styled.div`
    position: absolute;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.9);
    color: white;
    padding: 8px 12px;
    border-radius: 4px;
    font-size: 12px;
    white-space: nowrap;
    max-width: 300px;
    overflow: hidden;
    text-overflow: ellipsis;
    z-index: 1000;
    
    &::after {
        content: '';
        position: absolute;
        bottom: -4px;
        left: 50%;
        transform: translateX(-50%);
        width: 0;
        height: 0;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-top: 4px solid rgba(0, 0, 0, 0.9);
    }
`;
