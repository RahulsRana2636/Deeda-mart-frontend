'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  AlertTriangle,
  Truck,
  Camera,
  RotateCcw,
} from 'lucide-react';
import type { ShipmentEvent, ShipmentStatus } from '../types/shipment.types';
import { formatOrderDate } from '@/features/orders/utils/order.utils';
import { PodPreviewModal } from './PodPreviewModal';

const SHIPMENT_STEPS: Array<{ key: ShipmentStatus; label: string }> = [
  { key: 'label_created', label: 'Label' },
  { key: 'pickup_scheduled', label: 'Pickup' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'out_for_delivery', label: 'Out' },
  { key: 'delivered', label: 'Delivered' },
];

function getStepIndex(status: ShipmentStatus): number {
  if (status === 'delivery_failed') return 4;
  const idx = SHIPMENT_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

interface ShipmentTimelineProps {
  status: ShipmentStatus;
  events: ShipmentEvent[];
  deliveryAttempts?: number;
  maxDeliveryAttempts?: number;
  lastFailureReason?: string | null;
  nextRetryAt?: string | null;
  podImageUrl?: string | null;
  podReceiverName?: string | null;
  podCapturedAt?: string | null;
}

export const ShipmentTimeline: React.FC<ShipmentTimelineProps> = ({
  status,
  events,
  deliveryAttempts = 0,
  maxDeliveryAttempts = 3,
  lastFailureReason,
  nextRetryAt,
  podImageUrl,
  podReceiverName,
  podCapturedAt,
}) => {
  const [isPodModalOpen, setIsPodModalOpen] = useState(false);
  const isRtoOrCancelled =
    status === 'rto_initiated' || status === 'rto_delivered' || status === 'cancelled';
  const currentIdx = getStepIndex(status);

  return (
    <div className="space-y-4">
      {/* Progress Stepper */}
      {isRtoOrCancelled ? (
        <div className="rounded-xl border border-orange-200 bg-orange-50/80 p-3.5 flex items-start gap-2.5 text-xs text-orange-900">
          <RotateCcw size={16} className="text-orange-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">
              {status === 'cancelled'
                ? 'Shipment Cancelled'
                : status === 'rto_delivered'
                  ? 'Returned to Seller (RTO Complete)'
                  : 'Return to Origin (RTO) In Progress'}
            </p>
            {lastFailureReason && (
              <p className="mt-0.5 text-orange-800">Reason: {lastFailureReason}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {SHIPMENT_STEPS.map((step, index) => {
              const completed = index <= currentIdx;
              const current = index === currentIdx;
              const isFailedOnStep = status === 'delivery_failed' && step.key === 'out_for_delivery';

              return (
                <div key={step.key} className="flex flex-col items-center text-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border transition-colors ${
                      isFailedOnStep
                        ? 'bg-rose-600 text-white border-rose-600 ring-4 ring-rose-100'
                        : current
                          ? 'bg-indigo-600 text-white border-indigo-600 ring-4 ring-indigo-100'
                          : completed
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-400 border-slate-200'
                    }`}
                  >
                    {completed && !current && !isFailedOnStep ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      index + 1
                    )}
                  </div>
                  <span
                    className={`text-[10px] mt-1 ${
                      isFailedOnStep
                        ? 'font-bold text-rose-700'
                        : current
                          ? 'font-bold text-indigo-700'
                          : completed
                            ? 'font-semibold text-slate-700'
                            : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Failed Delivery Banner */}
      {status === 'delivery_failed' && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 flex items-start gap-2.5 text-xs text-rose-900">
          <AlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">
              Delivery Attempt Failed ({deliveryAttempts} of {maxDeliveryAttempts})
            </p>
            {lastFailureReason && <p className="mt-0.5">{lastFailureReason}</p>}
            {nextRetryAt && (
              <p className="mt-1 text-[11px] text-rose-700">
                Next delivery re-attempt scheduled around {formatOrderDate(nextRetryAt)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Proof of Delivery Card */}
      {(podImageUrl || podReceiverName) && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-emerald-900 inline-flex items-center gap-1.5">
              <Camera size={14} className="text-emerald-600" />
              Proof of Delivery (POD)
            </span>
            {podCapturedAt && (
              <span className="text-[11px] text-emerald-700">
                {formatOrderDate(podCapturedAt)}
              </span>
            )}
          </div>
          {podReceiverName && (
            <p className="text-xs text-emerald-900">
              Received by: <strong>{podReceiverName}</strong>
            </p>
          )}
          {podImageUrl && (
            <button
              type="button"
              onClick={() => setIsPodModalOpen(true)}
              className="block rounded-lg overflow-hidden border border-emerald-200 bg-white max-w-xs hover:opacity-95 transition-opacity cursor-pointer"
              title="Click to enlarge Proof of Delivery"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={podImageUrl}
                alt="Proof of Delivery"
                className="w-full h-36 object-cover"
              />
            </button>
          )}
        </div>
      )}

      {/* Chronological Events */}
      <div className="space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Tracking Events ({events.length})
        </p>
        {events.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No courier scans recorded yet.</p>
        ) : (
          <div className="relative pl-5 space-y-3 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
            {events.map((ev, idx) => (
              <div key={ev.id} className="relative">
                <div
                  className={`absolute -left-5 top-1.5 h-3 w-3 rounded-full border-2 ${
                    idx === 0
                      ? 'bg-indigo-600 border-indigo-200'
                      : 'bg-white border-slate-400'
                  }`}
                />
                <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                      <Truck size={12} className="text-indigo-500" />
                      {ev.description}
                    </span>
                    <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                      <Clock size={11} />
                      {formatOrderDate(ev.occurredAt || ev.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
                    {ev.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={10} />
                        {ev.location}
                      </span>
                    )}
                    <span className="uppercase font-mono text-[10px] text-slate-400">
                      {ev.eventCode}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <PodPreviewModal
        isOpen={isPodModalOpen}
        imageUrl={podImageUrl || null}
        receiverName={podReceiverName}
        capturedAt={podCapturedAt}
        onClose={() => setIsPodModalOpen(false)}
      />
    </div>
  );
};
