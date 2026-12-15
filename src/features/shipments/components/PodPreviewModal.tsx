'use client';

import React from 'react';
import { X, Camera, ExternalLink } from 'lucide-react';
import Button from '@/components/ui/Button';
import { formatOrderDate } from '@/features/orders/utils/order.utils';

interface PodPreviewModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  receiverName?: string | null;
  capturedAt?: string | null;
  trackingNumber?: string | null;
  onClose: () => void;
}

export const PodPreviewModal: React.FC<PodPreviewModalProps> = ({
  isOpen,
  imageUrl,
  receiverName,
  capturedAt,
  trackingNumber,
  onClose,
}) => {
  if (!isOpen || !imageUrl) return null;

  const isHttpUrl = /^https?:\/\//i.test(imageUrl);

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs" />

      <div className="relative z-10 w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
              <Camera size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Proof of Delivery (POD)</h3>
              {trackingNumber && (
                <p className="text-[11px] font-mono text-slate-500">AWB: {trackingNumber}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
            aria-label="Close POD preview"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Proof of Delivery"
              className="max-h-[60vh] w-auto object-contain"
            />
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap text-xs text-slate-600">
            <div>
              {receiverName && (
                <p>
                  Received by: <strong className="text-slate-900">{receiverName}</strong>
                </p>
              )}
              {capturedAt && (
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Captured on {formatOrderDate(capturedAt)}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isHttpUrl && (
                <a
                  href={imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                >
                  <span>Open Original</span>
                  <ExternalLink size={12} />
                </a>
              )}
              <Button size="sm" variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
