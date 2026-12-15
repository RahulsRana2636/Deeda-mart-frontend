'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Link as LinkIcon,
  Star,
  Trash2,
} from 'lucide-react';
import type { ProductImageEntry } from '@/features/cms/types/cms.types';

interface MultiProductImageManagerProps {
  images: ProductImageEntry[];
  onChange: (next: ProductImageEntry[]) => void;
  maxImages?: number;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

export const MultiProductImageManager: React.FC<MultiProductImageManagerProps> = ({
  images,
  onChange,
  maxImages = 10,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const normalizeOrder = (list: ProductImageEntry[]): ProductImageEntry[] => {
    const hasPrimary = list.some((i) => i.is_primary);
    return list.map((item, idx) => ({
      ...item,
      sort_order: idx,
      is_primary: hasPrimary ? Boolean(item.is_primary) : idx === 0,
    }));
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (images.length + files.length > maxImages) {
      setError(`You can upload at most ${maxImages} images per product.`);
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    const added: ProductImageEntry[] = [];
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
          alt_text: '',
          is_primary: images.length === 0 && added.length === 0,
          sort_order: images.length + added.length,
        });
      }
    }

    if (added.length > 0) {
      setError(null);
      onChange(normalizeOrder([...images, ...added]));
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleAddUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/')) {
      setError('Please enter a valid http(s):// image URL.');
      return;
    }
    if (images.length >= maxImages) {
      setError(`Maximum ${maxImages} images reached.`);
      return;
    }
    setError(null);
    onChange(
      normalizeOrder([
        ...images,
        {
          image_url: clean,
          alt_text: '',
          is_primary: images.length === 0,
          sort_order: images.length,
        },
      ]),
    );
    setUrlInput('');
  };

  const handleSetPrimary = (index: number) => {
    onChange(
      images.map((item, idx) => ({
        ...item,
        is_primary: idx === index,
      })),
    );
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(normalizeOrder(copy));
  };

  const handleRemove = (index: number) => {
    const next = images.filter((_, idx) => idx !== index);
    onChange(normalizeOrder(next));
  };

  const handleAltChange = (index: number, altText: string) => {
    onChange(
      images.map((item, idx) => (idx === index ? { ...item, alt_text: altText } : item)),
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Product Gallery ({images.length}/{maxImages})
          </label>
          <p className="text-[11px] text-slate-500">
            Upload multiple photos, set the primary thumbnail, reorder display sequence, and add descriptive alt text for SEO &amp; accessibility.
          </p>
        </div>
      </div>

      {/* Upload + URL bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFilesSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={images.length >= maxImages}
            className="w-full h-10 px-3 border border-dashed border-slate-300 hover:border-indigo-500 rounded-lg bg-slate-50/70 hover:bg-indigo-50/30 flex items-center justify-center gap-2 text-xs font-semibold text-indigo-600 transition-colors cursor-pointer disabled:opacity-50"
          >
            <ImagePlus size={16} />
            <span>Upload Images (JPEG, PNG, WebP · Max 5 MB)</span>
          </button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <LinkIcon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Or paste https:// image URL..."
              className="w-full h-10 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-lg focus:border-indigo-600 outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleAddUrl}
            disabled={!urlInput.trim() || images.length >= maxImages}
            className="px-3 h-10 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
          >
            Add URL
          </button>
        </div>
      </div>

      {error && (
        <p className="text-[11px] text-rose-600 flex items-center gap-1 font-medium">
          <AlertCircle size={12} />
          <span>{error}</span>
        </p>
      )}

      {images.length > 0 && (
        <div className="space-y-2.5">
          {images.map((img, index) => {
            const preview = img.imageDataUri || img.image_url || '';
            return (
              <div
                key={img.id || `${index}-${preview.slice(0, 24)}`}
                className={`flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl border transition-colors ${
                  img.is_primary
                    ? 'bg-indigo-50/40 border-indigo-300'
                    : 'bg-slate-50/60 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 text-center text-[11px] font-bold text-slate-400">
                    #{index + 1}
                  </span>
                  <div className="w-16 h-16 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preview}
                      alt={img.alt_text || `Product photo ${index + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {img.is_primary ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                        <Star size={10} className="fill-white" />
                        Primary Image
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(index)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-slate-300 hover:border-indigo-400 text-slate-700 hover:text-indigo-600 text-[10px] font-semibold cursor-pointer"
                      >
                        <Star size={10} />
                        Set as Primary
                      </button>
                    )}
                    <span className="text-[10px] text-slate-400 truncate max-w-[220px]">
                      {img.imageDataUri ? 'Ready to upload to Cloudinary' : img.image_url}
                    </span>
                  </div>

                  <input
                    type="text"
                    value={img.alt_text || ''}
                    onChange={(e) => handleAltChange(index, e.target.value)}
                    placeholder="Alt text (e.g. Front angle in matte black)"
                    maxLength={240}
                    className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0}
                    title="Move up"
                    className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-indigo-600 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === images.length - 1}
                    title="Move down"
                    className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-indigo-600 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    title="Remove image"
                    className="p-1.5 rounded-md border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 hover:border-rose-200 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
