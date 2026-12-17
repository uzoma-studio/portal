import React, { useState } from 'react';
import Image from 'next/image';
import { useSpace } from '@/context/SpaceProvider';
import { StyledMessage } from '@/styles/rootStyles';
import { getImageDimensions, checkFileSize, saveDraftImage } from '@/utils/helpers';
import { useSaveDraft } from '@/hooks/useSaveDraft';
import { StyledForm, StyledLabel, StyledInput, StyledTabButton } from '../styles';
import { getPortalImageName, portalImageCategories } from './portalImageAssets';

const UploadImageModal = ({ setIsModalOpen, backgroundDimensions }) => {
    const { setImages, images } = useSpace();
    const { saveDraft } = useSaveDraft();

    const [activeTab, setActiveTab] = useState('portal');
    const [activeCategory, setActiveCategory] = useState('environment');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [message, setMessage] = useState({ type: '', text: '' });

    const addImageFile = async (file, displayName = file.name) => {
        setIsSubmitting(true);
        setMessage({ type: '', text: '' });

        try {
            checkFileSize(file);
            const { width, height } = await getImageDimensions(file);
            const previewUrl = URL.createObjectURL(file);
            const localId = `draft-image-${crypto.randomUUID()}`;
            await saveDraftImage(localId, file);

            // Size the preview relative to the space, capped at half its width/height.
            let percentWidth = (width / backgroundDimensions.width) * 100;
            let percentHeight = (height / backgroundDimensions.height) * 100;
            const maxPercent = 50;
            if (percentWidth > maxPercent || percentHeight > maxPercent) {
                const scaleFactor = Math.min(maxPercent / percentWidth, maxPercent / percentHeight);
                percentWidth *= scaleFactor;
                percentHeight *= scaleFactor;
            }

            const newImage = {
                id: `preview_${images.length}_${file.lastModified}_${crypto.randomUUID()}`,
                file,
                localId,
                image: { alt: displayName, url: previewUrl, width, height },
                position: { x: 0, y: 0 },
                size: { width: percentWidth, height: percentHeight },
                isPreview: true,
                isEdited: true,
            };
            const updatedImages = [...images, newImage];
            setImages(updatedImages);
            saveDraft(updatedImages);
            setIsModalOpen(false);
        } catch (error) {
            setMessage({ type: 'error', text: error.message || 'Could not add this image.' });
        } finally {
            setIsSubmitting(false);
            setSelectedAsset(null);
        }
    };

    const handleFileChange = async (event) => {
        const file = event.target.files?.[0];
        if (file) await addImageFile(file);
        // Allow choosing the same file again after a validation error.
        event.target.value = '';
    };

    const handlePortalImageSelect = async (categoryId, filename) => {
        if (isSubmitting) return;
        const asset = `${categoryId}/${filename}`;
        setSelectedAsset(asset);
        try {
            const url = `/space-assets/${asset}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error('Could not load this Portal image. Please try again.');
            const blob = await response.blob();
            const file = new File([blob], filename, { type: blob.type || 'image/png' });
            await addImageFile(file, getPortalImageName(filename));
        } catch (error) {
            setMessage({ type: 'error', text: error.message || 'Could not load this Portal image.' });
            setSelectedAsset(null);
        }
    };

    const category = portalImageCategories.find(({ id }) => id === activeCategory);

    return (
        <div className="mt-2">
            <div role="tablist" aria-label="Image source" className="flex border-b border-gray-200 mb-4 gap-2">
                <StyledTabButton
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'portal'}
                    onClick={() => setActiveTab('portal')}
                    className={`relative mr-2 py-2 px-3 bg-transparent border-none cursor-pointer ${activeTab === 'portal' ? 'active' : ''}`}
                >
                    Portal images
                </StyledTabButton>
                <StyledTabButton
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'upload'}
                    onClick={() => setActiveTab('upload')}
                    className={`relative py-2 px-3 bg-transparent border-none cursor-pointer ${activeTab === 'upload' ? 'active' : ''}`}
                >
                    Upload your own
                </StyledTabButton>
            </div>

            {activeTab === 'portal' ? (
                <>
                    <div role="tablist" aria-label="Portal image category" className="flex gap-2 mb-4">
                        {portalImageCategories.map(({ id, label }) => (
                            <StyledTabButton
                                key={id}
                                type="button"
                                role="tab"
                                aria-selected={activeCategory === id}
                                onClick={() => setActiveCategory(id)}
                                className={`relative mr-2 py-2 px-3 bg-transparent border-none cursor-pointer ${activeCategory === id ? 'active' : ''}`}
                            >
                                {label}
                            </StyledTabButton>
                        ))}
                    </div>

                    <div data-snapshot-ignore className="grid grid-cols-3 gap-3 pb-2" role="tabpanel" aria-label={category?.label}>
                        {category?.files.map((filename) => {
                            const asset = `${category.id}/${filename}`;
                            const isSelected = selectedAsset === asset;
                            return (
                                <button
                                    key={asset}
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={() => handlePortalImageSelect(category.id, filename)}
                                    className={`min-w-0 rounded-lg border p-2 text-left hover:border-blue-500 hover:shadow-sm disabled:opacity-60 ${isSelected ? 'border-blue-600 ring-2 ring-blue-100' : 'border-gray-200'}`}
                                    aria-label={`Add ${getPortalImageName(filename)} to your space`}
                                >
                                    <span className="relative flex h-24 items-center justify-center rounded bg-gray-50">
                                        <Image
                                            src={`/space-assets/${asset}`}
                                            alt=""
                                            fill
                                            sizes="(max-width: 640px) 30vw, 20vw"
                                            loading="lazy"
                                            className="object-contain"
                                        />
                                    </span>
                                    <span className="mt-2 block truncate text-center text-sm text-gray-700">
                                        {isSelected && isSubmitting ? 'Adding…' : getPortalImageName(filename)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </>
            ) : (
                <div className="mt-4">
                    <StyledForm>
                        <div>
                            <StyledLabel htmlFor="image" className="block mb-2">
                                Choose an image from your device
                            </StyledLabel>
                            <StyledInput
                                id="image"
                                name="image"
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                disabled={isSubmitting}
                                className="w-full"
                            />
                            <p style={{ marginTop: '.5rem', fontSize: '14px', color: '#999' }}>Max 5MB</p>
                        </div>
                    </StyledForm>
                </div>
            )}

            {message.text && <StyledMessage className={message.type}>{message.text}</StyledMessage>}
        </div>
    );
};

export default UploadImageModal;
