'use client';

import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Link as LinkIcon, X, AlertCircle } from 'lucide-react';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  helperText?: string;
  aspect?: 'square' | 'banner' | 'avatar';
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'https://example.com/image.jpg',
  helperText,
  aspect = 'square',
}) => {
  const [mode, setMode] = useState<'upload' | 'url'>(
    value && !value.startsWith('data:') ? 'url' : 'upload',
  );
  const [localError, setLocalError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      setLocalError('Please choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError('Image must be 5 MB or smaller.');
      return;
    }

    setLocalError(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      onChange(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleClear = () => {
    setLocalError(null);
    onChange('');
    if (fileRef.current) {
      fileRef.current.value = '';
    }
  };

  const previewClass =
    aspect === 'avatar'
      ? 'w-16 h-16 rounded-full'
      : aspect === 'banner'
        ? 'w-28 h-16 rounded-md'
        : 'w-16 h-16 rounded-md';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="block text-xs font-semibold text-slate-700">{label}</label>
        <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
              mode === 'upload'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Upload File
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
              mode === 'url'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Image URL
          </button>
        </div>
      </div>

      {mode === 'url' ? (
        <div className="relative">
          <LinkIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="url"
            value={value.startsWith('data:') ? '' : value}
            onChange={(e) => {
              setLocalError(null);
              onChange(e.target.value);
            }}
            placeholder={placeholder}
            className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none"
          />
        </div>
      ) : (
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full border border-dashed border-slate-300 hover:border-indigo-500 rounded-lg p-4 flex flex-col items-center justify-center text-center transition-colors cursor-pointer bg-slate-50/60"
          >
            <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-1.5">
              <ImageIcon size={18} />
            </div>
            <p className="text-xs font-medium text-slate-700">
              <span className="text-indigo-600 font-semibold">Click to select image</span>
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">JPEG, PNG, WebP · Max 5 MB</p>
          </button>
        </div>
      )}

      {localError && (
        <p className="text-[11px] text-rose-600 flex items-center gap-1 font-medium">
          <AlertCircle size={12} />
          <span>{localError}</span>
        </p>
      )}

      {value && (
        <div className="flex items-center gap-3 p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
          <div
            className={`${previewClass} bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt={label} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-800">
              {value.startsWith('data:') ? 'Image selected' : 'Image URL attached'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {value.startsWith('data:') ? 'Preview ready — will be uploaded when you save' : value}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-md cursor-pointer"
            title="Remove image"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <p className="text-[11px] text-slate-400">{helperText}</p>
    </div>
  );
};

export default ImageUploadField;
