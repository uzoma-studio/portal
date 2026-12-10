import React, { useState, useEffect } from 'react';
import { useSpace } from '@/context/SpaceProvider';

import { StyledDragContainer } from '../styles';

const DragIconToPosition = ({ 
    children,
    dragPosition,
    setDragPosition,
    size = { width: 60, height: 60 }, //default values
    containerRef,
    setDraggedIconPageId,
    pageData
}) => {
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [initialOffset, setInitialOffset] = useState({ x: 0, y: 0 });
    
    const { setPages } = useSpace()

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!isDragging) return;

            const deltaX = e.clientX - dragStart.x;
            const deltaY = e.clientY - dragStart.y;

            // Get container bounds
            const containerRect = containerRef?.current?.getBoundingClientRect();
            const containerWidth = containerRect?.width || window.innerWidth;
            const containerHeight = containerRect?.height || window.innerHeight;

            // Convert pixel movement to percentage, constrained to container bounds
            const newX = Math.max(0, Math.min(100, dragPosition.x + (deltaX / containerWidth) * 100));
            const newY = Math.max(0, Math.min(100, dragPosition.y + (deltaY / containerHeight) * 100));

            setDragPosition({ x: newX, y: newY });
            setDragStart({ x: e.clientX, y: e.clientY });
        };

        const handleMouseUp = () => {
            if (isDragging) {
                setIsDragging(false);
                handleSave()
            }
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, dragStart, dragPosition, size]);

    const handleMouseDown = (e) => {
        // Calculate the offset between click position and icon position
        const rect = e.currentTarget.getBoundingClientRect();
        const offsetX = ((e.clientX - rect.left) / rect.width) * 100;
        const offsetY = ((e.clientY - rect.top) / rect.height) * 100;
        
        setInitialOffset({ x: offsetX, y: offsetY });
        setIsDragging(true);
        setDragStart({ x: e.clientX, y: e.clientY });
    };

    const handleSave = () => {
        setPages(prevPages => 
            prevPages.map(page => 
                page.id === pageData.id 
                    ? {
                        ...page,
                        themeConfig: {
                            ...page.themeConfig,
                            position: {
                                x: dragPosition.x,
                                y: dragPosition.y
                            }
                        }
                    }
                    : page
            )
        );

        setDraggedIconPageId(null)
    }

    return (
        <StyledDragContainer 
            ref={containerRef}
            onMouseDown={handleMouseDown}
        >
            { children }
        </StyledDragContainer>
    );
};

export default DragIconToPosition;
