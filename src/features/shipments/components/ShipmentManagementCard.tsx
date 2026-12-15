'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileDown,
  CalendarClock,
  Truck,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  XCircle,
  Package,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import type { DeliveryFailureReasonCode, Shipment } from '../types/shipment.types';
import { shipmentApi } from '../services/shipmentApi';
import { CourierBadge, ShipmentStatusBadge } from './ShipmentStatusBadge';
import { ShipmentTimeline } from './ShipmentTimeline';
import { PodUploadModal } from './PodUploadModal';
import { FailedDeliveryModal } from './FailedDeliveryModal';
import { formatOrderDate } from '@/features/orders/utils/order.utils';

interface ShipmentManagementCardProps {
  shipment: Shipment;
  onUpdated: (updated: Shipment) => void;
}

export const ShipmentManagementCard: React.FC<ShipmentManagementCardProps> = ({
  shipment,
  onUpdated,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [downloadingLabel, setDownloadingLabel] = useState(false);
  const [podOpen, setPodOpen] = useState(false);
  const [failOpen, setFailOpen] = useState(false);

  const runAction = async (fn: () => Promise<Shipment>, successMsg: string) => {
    setBusy(true);
    try {
      const updated = await fn();
      onUpdated(updated);
      toast.success(successMsg);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadLabel = async () => {
    setDownloadingLabel(true);
    try {
      await shipmentApi.downloadLabelPdf(shipment.id, shipment.trackingNumber);
      toast.success(`Downloaded shipping label (${shipment.trackingNumber})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to download label.');
    } finally {
      setDownloadingLabel(false);
    }
  };

  const handleConfirmDelivery = async (
    shipmentId: string,
    payload: {
      receiverName: string;
      notes?: string;
      location?: string;
      podImageDataUri?: string;
      podFileName?: string;
    },
  ) => {
    const updated = await shipmentApi.confirmDelivery(shipmentId, payload);
    onUpdated(updated);
    toast.success('Delivery confirmed & Proof of Delivery saved!');
  };

  const handleRecordFailure = async (
    shipmentId: string,
    payload: {
      reasonCode: DeliveryFailureReasonCode;
      reasonDetails?: string;
      location?: string;
    },
  ) => {
    const updated = await shipmentApi.recordFailedDelivery(shipmentId, payload);
    onUpdated(updated);
    toast.info(
      updated.status === 'rto_initiated'
        ? 'Max attempts reached; RTO initiated.'
        : 'Failed delivery attempt recorded.',
    );
  };

  const isClosed =
    shipment.status === 'delivered' ||
    shipment.status === 'rto_delivered' ||
    shipment.status === 'cancelled';

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 border-b border-slate-200">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold text-slate-900">
              {shipment.trackingNumber}
            </span>
            <ShipmentStatusBadge status={shipment.status} size="sm" />
            <CourierBadge courierName={shipment.courierName} serviceType={shipment.serviceType} />
            {shipment.isCod ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                COD ₹{shipment.codAmount}
              </span>
            ) : (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                PREPAID
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
            <span className="font-mono">{shipment.shipmentNumber}</span>
            {shipment.sellerOrderNumber && <span>Pkg #{shipment.sellerOrderNumber}</span>}
            <span>ETA: {formatOrderDate(shipment.estimatedDeliveryAt).split(',')[0]}</span>
            {shipment.pickupToken && (
              <span className="font-mono text-sky-700 font-semibold">
                Pickup: {shipment.pickupToken} ({shipment.pickupSlot})
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Button
            size="sm"
            variant="outline"
            loading={downloadingLabel}
            onClick={handleDownloadLabel}
            icon={<FileDown size={13} />}
          >
            Label PDF
          </Button>
          <Link
            href={`/track/${encodeURIComponent(shipment.trackingNumber)}`}
            target="_blank"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors"
          >
            <span>Track URL</span>
            <ExternalLink size={12} />
          </Link>
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle tracking timeline"
          >
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>
      </div>

      {/* Items & Simulation Controls */}
      <div className="p-4 space-y-3">
        {shipment.items && shipment.items.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap text-xs text-slate-600">
            <Package size={13} className="text-slate-400 shrink-0" />
            {shipment.items.map((it) => (
              <span
                key={it.id}
                className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md font-medium text-slate-800"
              >
                {it.quantity}× {it.productName}
              </span>
            ))}
          </div>
        )}

        {/* Mock Courier Progression Controls */}
        {!isClosed && (
          <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Simulate Courier:
            </span>

            {shipment.status === 'label_created' && (
              <Button
                size="sm"
                variant="outline"
                loading={busy}
                onClick={() =>
                  void runAction(
                    () => shipmentApi.schedulePickup(shipment.id),
                    'Courier pickup scheduled!',
                  )
                }
                icon={<CalendarClock size={13} />}
              >
                Schedule Pickup
              </Button>
            )}

            {(shipment.status === 'label_created' || shipment.status === 'pickup_scheduled') && (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  loading={busy}
                  onClick={() =>
                    void runAction(
                      () => shipmentApi.updateStatus(shipment.id, { status: 'picked_up' }),
                      'Marked as Picked Up',
                    )
                  }
                  icon={<Truck size={13} />}
                >
                  Mark Picked Up
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={busy}
                  className="text-rose-600 border-rose-200 hover:bg-rose-50"
                  onClick={() =>
                    void runAction(
                      () => shipmentApi.cancelShipment(shipment.id, 'Cancelled by seller before pickup'),
                      'Shipment cancelled',
                    )
                  }
                  icon={<XCircle size={13} />}
                >
                  Cancel
                </Button>
              </>
            )}

            {shipment.status === 'picked_up' && (
              <Button
                size="sm"
                variant="primary"
                loading={busy}
                onClick={() =>
                  void runAction(
                    () =>
                      shipmentApi.updateStatus(shipment.id, {
                        status: 'in_transit',
                        location: 'Regional Sortation Hub',
                      }),
                    'Shipment moved to In Transit',
                  )
                }
                icon={<Truck size={13} />}
              >
                Move to In Transit
              </Button>
            )}

            {(shipment.status === 'in_transit' || shipment.status === 'delivery_failed') && (
              <Button
                size="sm"
                variant="primary"
                loading={busy}
                onClick={() =>
                  void runAction(
                    () => shipmentApi.updateStatus(shipment.id, { status: 'out_for_delivery' }),
                    shipment.status === 'delivery_failed'
                      ? 'Re-attempting Out for Delivery'
                      : 'Shipment is Out for Delivery',
                  )
                }
                icon={<RefreshCw size={13} />}
              >
                {shipment.status === 'delivery_failed' ? 'Retry Out for Delivery' : 'Out for Delivery'}
              </Button>
            )}

            {(shipment.status === 'out_for_delivery' || shipment.status === 'delivery_failed') && (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  loading={busy}
                  onClick={() => setPodOpen(true)}
                  icon={<CheckCircle2 size={13} />}
                >
                  Confirm Delivery (+POD)
                </Button>
                {shipment.status === 'out_for_delivery' && (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={busy}
                    className="text-rose-600 border-rose-200 hover:bg-rose-50"
                    onClick={() => setFailOpen(true)}
                    icon={<AlertTriangle size={13} />}
                  >
                    Simulate Failed Attempt
                  </Button>
                )}
              </>
            )}

            {shipment.status === 'rto_initiated' && (
              <Button
                size="sm"
                variant="outline"
                loading={busy}
                onClick={() =>
                  void runAction(
                    () => shipmentApi.updateStatus(shipment.id, { status: 'rto_delivered' }),
                    'RTO package marked returned to seller',
                  )
                }
              >
                Mark RTO Returned
              </Button>
            )}
          </div>
        )}

        {expanded && (
          <div className="pt-3 border-t border-slate-100">
            <ShipmentTimeline
              status={shipment.status}
              events={shipment.events || []}
              deliveryAttempts={shipment.deliveryAttempts}
              maxDeliveryAttempts={shipment.maxDeliveryAttempts}
              lastFailureReason={shipment.lastFailureReason}
              nextRetryAt={shipment.nextRetryAt}
              podImageUrl={shipment.podImageUrl}
              podReceiverName={shipment.podReceiverName}
              podCapturedAt={shipment.podCapturedAt}
            />
          </div>
        )}
      </div>

      <PodUploadModal
        isOpen={podOpen}
        shipment={shipment}
        onClose={() => setPodOpen(false)}
        onConfirm={handleConfirmDelivery}
      />

      <FailedDeliveryModal
        isOpen={failOpen}
        shipment={shipment}
        onClose={() => setFailOpen(false)}
        onConfirm={handleRecordFailure}
      />
    </div>
  );
};
