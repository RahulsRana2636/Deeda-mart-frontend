'use client';

import React, { useRef, useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, ImagePlus, Link as LinkIcon, Trash2 } from 'lucide-react';
import type { ShopGalleryImageEntry } from '@/features/cms/types/cms.types';

interface ShopGalleryManagerProps {
  images: ShopGalleryImageEntry[];
  onChange: (next: ShopGalleryImageEntry[]) => void;
  maxImages?: number;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

export const ShopGalleryManager: React.FC<ShopGalleryManagerProps> = ({
  images,
  onChange,
  maxImages = 12,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const normalize = (list: ShopGalleryImageEntry[]) =>
    list.map((item, idx) => ({ ...item, sort_order: idx }));

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (images.length + files.length > maxImages) {
      setError(`You can attach up to ${maxImages} gallery images per shop.`);
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    const added: ShopGalleryImageEntry[] = [];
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
          caption: '',
          sort_order: images.length + added.length,
        });
      }
    }

    if (added.length > 0) {
      setError(null);
      onChange(normalize([...images, ...added]));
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
      setError(`Maximum ${maxImages} gallery images reached.`);
      return;
    }
    setError(null);
    onChange(
      normalize([
        ...images,
        { image_url: clean, alt_text: '', caption: '', sort_order: images.length },
      ]),
    );
    setUrlInput('');
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChange(normalize(copy));
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-semibold text-slate-700">
          Storefront Gallery ({images.length}/{maxImages})
        </label>
        <p className="text-[11px] text-slate-500">
          Showcase your physical store, warehouse, packaging standards, or featured displays.
        </p>
      </div>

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
            <span>Add Gallery Photos</span>
          </button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <LinkIcon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Or paste https:// gallery URL..."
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
        <div className="space-y-2">
          {images.map((img, idx) => {
            const preview = img.imageDataUri || img.image_url || '';
            return (
              <div
                key={img.id || `${idx}-${preview.slice(0, 20)}`}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-2.5 rounded-lg border border-slate-200 bg-slate-50/60"
              >
                <div className="w-16 h-14 rounded-md bg-white border border-slate-200 overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt={img.alt_text || 'Shop gallery'} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={img.caption || ''}
                    onChange={(e) =>
                      onChange(
                        images.map((item, i) => (i === idx ? { ...item, caption: e.target.value } : item)),
                      )
                    }
                    placeholder="Caption (optional)"
                    maxLength={240}
                    className="h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-md outline-none focus:border-indigo-600"
                  />
                  <input
                    type="text"
                    value={img.alt_text || ''}
                    onChange={(e) =>
                      onChange(
                        images.map((item, i) => (i === idx ? { ...item, alt_text: e.target.value } : item)),
                      )
                    }
                    placeholder="Alt text (accessibility)"
                    maxLength={240}
                    className="h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-md outline-none focus:border-indigo-600"
                  />
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === images.length - 1}
                    className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(normalize(images.filter((_, i) => i !== idx)))}
                    className="p-1.5 rounded border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 cursor-pointer"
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
