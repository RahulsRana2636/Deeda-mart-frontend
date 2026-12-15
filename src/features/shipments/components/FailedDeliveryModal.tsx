'use client';

import React, { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import Button from '@/components/ui/Button';
import type { DeliveryFailureReasonCode, Shipment } from '../types/shipment.types';

const REASON_OPTIONS: Array<{ code: DeliveryFailureReasonCode; label: string }> = [
  { code: 'CUSTOMER_UNAVAILABLE', label: 'Customer unavailable at address' },
  { code: 'COD_NOT_READY', label: 'Cash on Delivery (COD) amount not ready' },
  { code: 'ADDRESS_INCOMPLETE', label: 'Address incomplete or unreachable' },
  { code: 'PREMISES_CLOSED', label: 'Premises / gate closed' },
  { code: 'RESCHEDULE_REQUESTED', label: 'Customer requested reschedule' },
  { code: 'CUSTOMER_REFUSED', label: 'Customer refused delivery' },
];

interface FailedDeliveryModalProps {
  isOpen: boolean;
  shipment: Shipment | null;
  onClose: () => void;
  onConfirm: (
    shipmentId: string,
    payload: {
      reasonCode: DeliveryFailureReasonCode;
      reasonDetails?: string;
      location?: string;
    },
  ) => Promise<void>;
  isSubmitting?: boolean;
}

export const FailedDeliveryModal: React.FC<FailedDeliveryModalProps> = ({
  isOpen,
  shipment,
  onClose,
  onConfirm,
  isSubmitting = false,
}) => {
  const [reasonCode, setReasonCode] = useState<DeliveryFailureReasonCode>('CUSTOMER_UNAVAILABLE');
  const [reasonDetails, setReasonDetails] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !shipment) return null;

  const willTriggerRto = shipment.deliveryAttempts + 1 >= shipment.maxDeliveryAttempts;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      await onConfirm(shipment.id, {
        reasonCode,
        reasonDetails: reasonDetails.trim() || undefined,
        location: location.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record failed attempt.');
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
          <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Record Failed Delivery</h3>
            <p className="text-xs text-slate-500 font-mono">
              AWB: {shipment.trackingNumber} · Attempt {shipment.deliveryAttempts + 1}/{shipment.maxDeliveryAttempts}
            </p>
          </div>
        </div>

        {willTriggerRto && (
          <div className="mb-4 rounded-xl bg-orange-50 border border-orange-200 p-3 text-xs text-orange-900">
            <strong>Warning:</strong> This is the final allowed attempt. Recording this failure will automatically initiate <strong>Return to Origin (RTO)</strong>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Failure Reason <span className="text-rose-500">*</span>
            </label>
            <select
              value={reasonCode}
              onChange={(e) => setReasonCode(e.target.value as DeliveryFailureReasonCode)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            >
              {REASON_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Hub / Location (Optional)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Andheri Delivery Center"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Courier Remarks (Optional)
            </label>
            <textarea
              value={reasonDetails}
              onChange={(e) => setReasonDetails(e.target.value)}
              rows={2}
              placeholder="e.g. Called twice, phone switched off"
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 resize-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" size="sm" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="primary" loading={isSubmitting}>
              {willTriggerRto ? 'Log Failure & Start RTO' : 'Record Failed Attempt'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
