'use client';

import { useState, useRef, useEffect } from 'react';
import { compressImage, hashFile } from '@/lib/photo';
import { db } from '@/lib/offline';

interface PhotoUploadProps {
    edlCaseId: string;
    category: string;
    roomId?: string;
    defectId?: string;
    onUpload: (mediaId: string, previewUrl: string) => void;
    maxPhotos?: number;
    initialPhotos?: Array<{ id: string; url: string }>;
}

export function PhotoUpload({
    edlCaseId,
    category,
    roomId,
    defectId,
    onUpload,
    maxPhotos = 10,
    initialPhotos = []
}: PhotoUploadProps) {
    const [uploading, setUploading] = useState(false);
    const [photos, setPhotos] = useState<Array<{ id: string; url: string }>>([]);
    const inputRef = useRef<HTMLInputElement>(null);

    // Load initial photos
    useEffect(() => {
        if (initialPhotos && initialPhotos.length > 0) {
            setPhotos(initialPhotos);
        }
    }, [initialPhotos]);

    const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files?.length) return;

        setUploading(true);

        for (const file of Array.from(files)) {
            try {
                // Compress image
                const compressed = await compressImage(file, { maxWidth: 1920, quality: 0.8 });

                // Generate hash
                const hash = await hashFile(compressed);

                // Create preview URL
                const previewUrl = URL.createObjectURL(compressed);

                // Get signed upload URL from API
                const token = localStorage.getItem('wizardToken'); // Or from context/cookie

                // Optimistically add to UI
                const tempId = `temp-${Date.now()}`;
                setPhotos(prev => [...prev, { id: tempId, url: previewUrl }]);

                // Start upload process
                const prepareRes = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL}/api/v1/edl-cases/${edlCaseId}/media:prepare-upload`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}` // Assuming token is available
                        },
                        body: JSON.stringify({
                            fileName: file.name,
                            mimeType: compressed.type,
                            fileSize: compressed.size,
                            category,
                            roomId,
                            defectId
                        })
                    }
                );

                if (prepareRes.ok) {
                    const { mediaId, uploadUrl } = await prepareRes.json();

                    // Upload to storage
                    await fetch(uploadUrl, {
                        method: 'PUT',
                        body: compressed,
                        headers: { 'Content-Type': compressed.type }
                    });

                    // Confirm upload
                    await fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/edl-cases/${edlCaseId}/media/${mediaId}:confirm`,
                        {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({ sha256Hash: hash })
                        }
                    );

                    // Update ID in state
                    setPhotos(prev => prev.map(p => p.id === tempId ? { id: mediaId, url: previewUrl } : p));
                    onUpload(mediaId, previewUrl);
                } else {
                    // Queue for offline upload
                    const pendingId = crypto.randomUUID();
                    await db.queueMediaUpload({
                        edlCaseId,
                        mediaId: pendingId,
                        file: compressed,
                        metadata: { category, roomId, defectId, hash },
                        timestamp: Date.now()
                    });

                    setPhotos(prev => prev.map(p => p.id === tempId ? { id: 'pending', url: previewUrl } : p));
                }
            } catch (error) {
                console.error('Upload error:', error);
            }
        }

        setUploading(false);
        if (inputRef.current) inputRef.current.value = '';
    };

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
                {photos.map((photo, i) => (
                    <div key={i} className="relative aspect-square">
                        <img
                            src={photo.url}
                            alt=""
                            className="w-full h-full object-cover rounded-lg border border-gray-200"
                        />
                        {photo.id === 'pending' && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                                <span className="text-white text-xs font-medium">En attente</span>
                            </div>
                        )}
                        {/* Remove button could be added here */}
                        <button
                            className="absolute top-1 right-1 bg-white/80 rounded-full p-1 text-xs text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                                e.stopPropagation();
                                // Logic to remove photo
                            }}
                        >
                            ✕
                        </button>
                    </div>
                ))}

                {photos.length < maxPhotos && (
                    <label className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 hover:border-primary-400 transition-colors">
                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            multiple
                            onChange={handleCapture}
                            className="hidden"
                            disabled={uploading}
                        />
                        <span className="text-2xl text-gray-400">📷</span>
                        <span className="text-xs text-gray-500 mt-1 font-medium">Ajouter</span>
                    </label>
                )}
            </div>

            {uploading && (
                <div className="flex items-center justify-center space-x-2 text-sm text-primary-600">
                    <div className="animate-spin h-3 w-3 border-2 border-primary-600 border-t-transparent rounded-full"></div>
                    <span>Traitement...</span>
                </div>
            )}
        </div>
    );
}
