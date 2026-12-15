'use client';

import React, { useState, useRef } from 'react';
import { X, Upload, CheckCircle2, Camera, AlertCircle } from 'lucide-react';
import Button from '@/components/ui/Button';
import type { Shipment } from '../types/shipment.types';

interface PodUploadModalProps {
  isOpen: boolean;
  shipment: Shipment | null;
  onClose: () => void;
  onConfirm: (
    shipmentId: string,
    payload: {
      receiverName: string;
      notes?: string;
      location?: string;
      podImageDataUri?: string;
      podFileName?: string;
    },
  ) => Promise<void>;
  isSubmitting?: boolean;
}

export const PodUploadModal: React.FC<PodUploadModalProps> = ({
  isOpen,
  shipment,
  onClose,
  onConfirm,
  isSubmitting = false,
}) => {
  const [receiverName, setReceiverName] = useState(shipment?.customerName || '');
  const [notes, setNotes] = useState('');
  const [location, setLocation] = useState(shipment?.currentLocation || '');
  const [dataUri, setDataUri] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (shipment) {
      setReceiverName(shipment.customerName || '');
      setLocation(shipment.currentLocation || '');
      setNotes('');
      setDataUri('');
      setFileName('');
      setError(null);
    }
  }, [shipment]);

  if (!isOpen || !shipment) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5 MB or smaller.');
      return;
    }

    setError(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      setDataUri(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiverName.trim()) {
      setError('Receiver name is required to confirm delivery.');
      return;
    }

    try {
      setError(null);
      await onConfirm(shipment.id, {
        receiverName: receiverName.trim(),
        notes: notes.trim() || undefined,
        location: location.trim() || undefined,
        podImageDataUri: dataUri || undefined,
        podFileName: fileName || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm delivery.');
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={isSubmitting ? undefined : onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <button
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
            <Camera size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Confirm Delivery & POD</h3>
            <p className="text-xs text-slate-500 font-mono">AWB: {shipment.trackingNumber}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Delivered To (Receiver Name) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
              placeholder="e.g. Riya Patel (Self)"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Delivery Location / Hub
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Bandra West, Mumbai"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Proof of Delivery Image
            </label>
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
              className="w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 p-4 text-center transition-colors cursor-pointer"
            >
              {dataUri ? (
                <div className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={dataUri}
                    alt="POD preview"
                    className="mx-auto max-h-36 rounded-lg object-cover border border-slate-200"
                  />
                  <p className="text-[11px] font-medium text-indigo-600">{fileName}</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-slate-500">
                  <Upload size={18} className="text-indigo-500" />
                  <span className="text-xs font-semibold text-slate-700">
                    Click to attach delivery photo (optional)
                  </span>
                  <span className="text-[11px] text-slate-400">JPEG, PNG or WebP · Max 5 MB</span>
                </div>
              )}
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Delivery Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="e.g. Handed over at security desk, OTP verified"
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 resize-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" size="sm" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="primary"
              loading={isSubmitting}
              icon={<CheckCircle2 size={14} />}
            >
              Confirm Delivery
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
