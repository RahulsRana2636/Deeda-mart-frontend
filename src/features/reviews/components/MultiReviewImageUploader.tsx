'use client';

import React, { useRef, useState } from 'react';
import { ImagePlus, X, AlertCircle } from 'lucide-react';
import type { ProductReviewImage, ReviewImageUploadPayload } from '../types/review.types';

interface MultiReviewImageUploaderProps {
  existingImages?: ProductReviewImage[];
  keepImageIds?: string[];
  onKeepImageIdsChange?: (ids: string[]) => void;
  newImages: ReviewImageUploadPayload[];
  onNewImagesChange: (next: ReviewImageUploadPayload[]) => void;
  maxImages?: number;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

export const MultiReviewImageUploader: React.FC<MultiReviewImageUploaderProps> = ({
  existingImages = [],
  keepImageIds = [],
  onKeepImageIdsChange,
  newImages,
  onNewImagesChange,
  maxImages = 5,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const retainedExisting = existingImages.filter((img) => keepImageIds.includes(img.id));
  const totalCount = retainedExisting.length + newImages.length;

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (totalCount + files.length > maxImages) {
      setError(`You can upload at most ${maxImages} images per review.`);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    const added: ReviewImageUploadPayload[] = [];
    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setError('Only JPEG, PNG, or WebP images are supported.');
        continue;
      }
      if (file.size > MAX_BYTES) {
        setError(`"${file.name}" exceeds the 5 MB limit.`);
        continue;
      }

      const dataUri = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });

      if (dataUri) {
        added.push({
          imageDataUri: dataUri,
          mimeType: file.type,
          fileName: file.name,
        });
      }
    }

    if (added.length > 0) {
      setError(null);
      onNewImagesChange([...newImages, ...added]);
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-700">
          Photos (Optional — up to {maxImages})
        </label>
        <span className="text-[11px] text-slate-400">
          {totalCount}/{maxImages} selected
        </span>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {retainedExisting.map((img) => (
          <div
            key={img.id}
            className="relative w-16 h-16 rounded-lg border border-slate-200 overflow-hidden bg-slate-50 group"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.imageUrl} alt="Review attachment" className="w-full h-full object-cover" />
            {onKeepImageIdsChange && (
              <button
                type="button"
                onClick={() =>
                  onKeepImageIdsChange(keepImageIds.filter((keptId) => keptId !== img.id))
                }
                aria-label="Remove existing image"
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
              >
                <X size={11} />
              </button>
            )}
          </div>
        ))}

        {newImages.map((img, idx) => (
          <div
            key={`new-${idx}`}
            className="relative w-16 h-16 rounded-lg border border-indigo-200 overflow-hidden bg-slate-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.imageDataUri || img.imageUrl || ''}
              alt={img.fileName || 'New upload'}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => onNewImagesChange(newImages.filter((_, i) => i !== idx))}
              aria-label="Remove selected image"
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
            >
              <X size={11} />
            </button>
          </div>
        ))}

        {totalCount < maxImages && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-16 h-16 rounded-lg border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/40 flex flex-col items-center justify-center text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
          >
            <ImagePlus size={18} />
            <span className="text-[10px] font-medium mt-0.5">Add</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleFilesSelected}
        className="hidden"
      />

      {error && (
        <p className="text-[11px] text-rose-600 flex items-center gap-1">
          <AlertCircle size={12} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};
