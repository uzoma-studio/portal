import React, { useEffect, useState } from 'react'
import { Rnd } from 'react-rnd';
import styled from 'styled-components';
import { useSpace } from '@/context/SpaceProvider';
import { useSaveDraft } from '@/hooks/useSaveDraft';

// TODO: Explore combining RenderSpaceTexts and RenderSpaceImages into a single component that can render both types based on props
const RenderSpaceTexts = ({ isBuildMode, currentEditTextId, setCurrentEditTextId, backgroundDimensions, setSelectedElementPosition, setCurrentPageId }) => {
    
    const { texts: spaceTexts, setTexts, pages } = useSpace()
    const { saveDraft } = useSaveDraft()
    const [currentDimensions, setCurrentDimensions] = useState({ width: 0, height: 0 });
    const [hoveredTextId, setHoveredTextId] = useState(null);

    // Update dimensions when backgroundDimensions change
    useEffect(() => {
        const dimensions = backgroundDimensions?.width > 0 && backgroundDimensions?.height > 0 
            ? backgroundDimensions 
            : { width: window.innerWidth || 1200, height: window.innerHeight || 800 };
        
        setCurrentDimensions(dimensions);
    }, [backgroundDimensions]);

    const handleTextClick = (id, event) => {
        if (isBuildMode) {
            setCurrentEditTextId(id);
            // Get the element's position for ElementControl
            const rect = event.currentTarget.getBoundingClientRect();
            setSelectedElementPosition({
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height
            });
        } else {
            // In preview mode, check if text is linked to a page or external URL
            const text = spaceTexts.find(t => t.id === id);
            if (text?.linkToPage) {
                // Check if linkToPage is an external URL (string) or page ID (object)
                if (typeof text.linkToPage === 'string' && text.linkToPage.startsWith('http')) {
                    window.open(text.linkToPage, '_blank');
                } else {
                    setCurrentPageId(text.linkToPage);
                }
            }
        }
    };
    
    return (
        <>
            { spaceTexts?.map(({ id, content, fontSize, fontColor, position, size, linkToPage, rotation = 0, flipX = false, flipY = false }, index) => {
                // Calculate pixel positions from percentages
                const pixelX = (position.x / 100) * currentDimensions.width
                const pixelY = (position.y / 100) * currentDimensions.height

                // Calculate size from percentages
                const pixelWidth = (size.width / 100) * currentDimensions.width
                const pixelHeight = (size.height / 100) * currentDimensions.height

                return <Rnd
                        key={id}
                        position={{
                            x: pixelX,
                            y: pixelY
                        }}
                        size={{
                            width: pixelWidth,
                            height: pixelHeight
                        }}
                        onClick={(e) => handleTextClick(id, e)}
                        onMouseEnter={() => setHoveredTextId(id)}
                        onMouseLeave={() => setHoveredTextId(null)}
                        onResizeStop={(e, direction, ref, delta, position) => {
                            const updatedTexts = spaceTexts.map((text) => {
                                if (text.id === id) {
                                    const textWidthPx = Number(ref.style.width.split('px')[0])
                                    const textHeightPx = Number(ref.style.height.split('px')[0])
                                    return {
                                        ...text,
                                        size: {
                                            width: (textWidthPx / currentDimensions.width) * 100,
                                            height: (textHeightPx / currentDimensions.height) * 100
                                        },
                                        position: {
                                            x: (position.x / currentDimensions.width) * 100,
                                            y: (position.y / currentDimensions.height) * 100
                                        },
                                        isEdited: true
                                    };
                                }
                                return text;
                            });
                            setTexts(updatedTexts);
                            
                            // Save draft on interaction with updated values
                            saveDraft(undefined, updatedTexts);
                        }}
                        onDragStop={(e, direction) => {
                            const updatedTexts = spaceTexts.map((text) => {
                                if (text.id === id) {
                                    return {
                                        ...text,
                                        position: {
                                            x: (direction.x / currentDimensions.width) * 100,
                                            y: (direction.y / currentDimensions.height) * 100
                                        },
                                        isEdited: true
                                    };
                                }
                                return text;
                            });
                            setTexts(updatedTexts);
                            setCurrentEditTextId(null);
                            
                            // Save draft on interaction with updated values
                            saveDraft(undefined, updatedTexts);
                        }}
                        disableDragging={!isBuildMode}
                        enableResizing={isBuildMode}
                        className={isBuildMode && currentEditTextId === id ? 'active-edit-text' : ''}
                    >
                        <StyledSpaceText
                            $fontSize={fontSize}
                            $fontColor={fontColor}
                            $isBuildMode={isBuildMode}
                            $isCurrentEdit={currentEditTextId === id}
                            $hasLink={!!linkToPage}
                            $rotation={rotation}
                            $flipX={flipX}
                            $flipY={flipY}
                            onDragStart={(e) => e.preventDefault()}
                        >
                            {content}
                            {hoveredTextId === id && linkToPage && (() => {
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
                                return <StyledTooltip>{tooltipText}</StyledTooltip>;
                            })()}
                        </StyledSpaceText>
                    </Rnd>
                })
            }
        </>
    )
}

export default RenderSpaceTexts

export const StyledSpaceText = styled.div`
    position: relative;
    width: 100%;
    height: 100%;
    padding: 8px;
    font-size: ${props => `${props.$fontSize}px`};
    color: ${props => props.$fontColor};
    word-wrap: break-word;
    overflow: visible;
    cursor: ${props => {
        if (!props.$isBuildMode) {
            return props.$hasLink ? 'pointer' : 'default';
        }
        return props.$isCurrentEdit ? 'move' : 'grab';
    }};
    border: ${props => props.$isCurrentEdit ? '2px dashed #4a90e2' : 'none'};
    border-radius: 4px;
    background: ${props => props.$isCurrentEdit ? 'rgba(74, 144, 226, 0.1)' : 'transparent'};
    transition: all 0.2s ease;
    transform: rotate(${props => props.$rotation || 0}deg) scaleX(${props => props.$flipX ? -1 : 1}) scaleY(${props => props.$flipY ? -1 : 1});
    
    ${props => props.$hasLink && `
        &:hover {
            transform: rotate(${props.$rotation || 0}deg) scaleX(${props.$flipX ? -1 : 1}) scaleY(${props.$flipY ? -1 : 1}) scale(1.02);
            opacity: 0.8;
        }
    `}
`;

export const StyledTooltip = styled.div`
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.9);
    color: white;
    padding: 8px 12px;
    border-radius: 4px;
    font-size: 12px;
    white-space: nowrap;
    margin-bottom: 8px;
    max-width: 300px;
    overflow: hidden;
    text-overflow: ellipsis;
    z-index: 1000;
    
    &::after {
        content: '';
        position: absolute;
        top: 100%;
        left: 50%;
        transform: translateX(-50%);
        width: 0;
        height: 0;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-top: 4px solid rgba(0, 0, 0, 0.9);
    }
`;
