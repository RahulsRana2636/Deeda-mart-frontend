'use client';

import React, { useRef } from 'react';
import { Upload, X } from 'lucide-react';

const STATUS_STYLES: Record<string, string> = {
  requested: 'bg-amber-50 text-amber-800 border-amber-200',
  under_review: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  overridden_approved: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled_by_customer: 'bg-slate-100 text-slate-600 border-slate-200',
  pickup_scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  in_transit: 'bg-blue-50 text-blue-700 border-blue-200',
  received_by_seller: 'bg-violet-50 text-violet-700 border-violet-200',
  inspected: 'bg-purple-50 text-purple-700 border-purple-200',
  refund_initiated: 'bg-amber-50 text-amber-800 border-amber-200',
  replacement_dispatched: 'bg-teal-50 text-teal-800 border-teal-200',
  completed: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  disputed: 'bg-rose-100 text-rose-800 border-rose-300',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  succeeded: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  exception: 'bg-rose-100 text-rose-800 border-rose-300',
  open: 'bg-amber-50 text-amber-800 border-amber-200',
  awaiting_seller: 'bg-orange-50 text-orange-800 border-orange-200',
  awaiting_customer: 'bg-sky-50 text-sky-800 border-sky-200',
  escalated: 'bg-rose-100 text-rose-800 border-rose-300',
  resolved_customer_favor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  resolved_seller_favor: 'bg-slate-100 text-slate-700 border-slate-300',
  resolved_partial_refund: 'bg-teal-50 text-teal-800 border-teal-200',
  resolved_replacement: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const PostPurchaseStatusBadge: React.FC<{ status: string; className?: string }> = ({
  status,
  className = '',
}) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${style} ${className}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
};

export interface EvidenceDraftItem {
  imageDataUri: string;
  fileName: string;
  mimeType: string;
  caption?: string;
}

export const EvidenceImageUploader: React.FC<{
  images: EvidenceDraftItem[];
  onChange: (next: EvidenceDraftItem[]) => void;
  maxImages?: number;
  label?: string;
}> = ({ images, onChange, maxImages = 5, label = 'Upload Evidence Photos' }) => {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = Math.max(0, maxImages - images.length);
    const chosen = files.slice(0, remaining);

    const loaded = await Promise.all(
      chosen.map(
        (file) =>
          new Promise<EvidenceDraftItem | null>((resolve) => {
            if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
              resolve(null);
              return;
            }
            if (file.size > 5 * 1024 * 1024) {
              resolve(null);
              return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
              resolve({
                imageDataUri: String(reader.result || ''),
                fileName: file.name,
                mimeType: file.type,
              });
            };
            reader.readAsDataURL(file);
          }),
      ),
    );

    const valid = loaded.filter((x): x is EvidenceDraftItem => Boolean(x && x.imageDataUri));
    if (valid.length > 0) {
      onChange([...images, ...valid]);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700">{label}</label>
        <span className="text-[11px] text-slate-400">
          {images.length}/{maxImages} (JPEG/PNG/WebP, max 5MB)
        </span>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {images.map((img, idx) => (
          <div
            key={`${img.fileName}-${idx}`}
            className="relative w-16 h-16 rounded-lg border border-slate-200 overflow-hidden bg-slate-50 group"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.imageDataUri} alt={img.fileName} className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(images.filter((_, i) => i !== idx))}
              className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center opacity-90 hover:bg-rose-600 cursor-pointer"
              aria-label="Remove image"
            >
              <X size={11} />
            </button>
          </div>
        ))}

        {images.length < maxImages && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-16 h-16 rounded-lg border-2 border-dashed border-slate-300 hover:border-indigo-500 hover:bg-indigo-50/40 flex flex-col items-center justify-center text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
          >
            <Upload size={16} />
            <span className="text-[10px] font-medium mt-0.5">Add</span>
          </button>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleFiles}
        className="hidden"
      />
    </div>
  );
};
