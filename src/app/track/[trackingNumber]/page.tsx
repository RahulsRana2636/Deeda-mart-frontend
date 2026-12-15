'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Truck,
  MapPin,
  Store,
  Calendar,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  Package,
  ShieldCheck,
} from 'lucide-react';
import { shipmentApi } from '@/features/shipments/services/shipmentApi';
import type { PublicTrackingInfo } from '@/features/shipments/types/shipment.types';
import {
  CourierBadge,
  ShipmentStatusBadge,
} from '@/features/shipments/components/ShipmentStatusBadge';
import { ShipmentTimeline } from '@/features/shipments/components/ShipmentTimeline';
import { formatOrderDate } from '@/features/orders/utils/order.utils';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';

export default function PublicTrackingPage() {
  const params = useParams();
  const trackingNumber = decodeURIComponent(String(params?.trackingNumber || ''));

  const [data, setData] = useState<PublicTrackingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTracking = useCallback(async () => {
    if (!trackingNumber) return;
    setLoading(true);
    setError(null);
    try {
      const res = await shipmentApi.trackByNumber(trackingNumber);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to retrieve tracking information.');
    } finally {
      setLoading(false);
    }
  }, [trackingNumber]);

  useEffect(() => {
    void fetchTracking();
  }, [fetchTracking]);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/track"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft size={14} />
            Track Another Shipment
          </Link>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void fetchTracking()}
            icon={<RefreshCw size={13} />}
          >
            Refresh
          </Button>
        </div>

        {loading && !data ? (
          <div className="space-y-4">
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center space-y-3 shadow-xs">
            <AlertCircle size={32} className="mx-auto text-rose-500" />
            <h1 className="text-lg font-bold text-slate-900">Tracking Number Not Found</h1>
            <p className="text-xs text-slate-500">{error}</p>
            <Link href="/track">
              <Button size="sm" variant="primary">
                Try Another AWB
              </Button>
            </Link>
          </div>
        ) : data ? (
          <>
            {/* Header Summary Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    AWB / Tracking Number
                  </p>
                  <div className="flex items-center gap-2.5 flex-wrap mt-1">
                    <h1 className="text-xl font-extrabold font-mono text-slate-900">
                      {data.trackingNumber}
                    </h1>
                    <ShipmentStatusBadge status={data.status} size="md" />
                  </div>
                </div>
                <CourierBadge courierName={data.courierName} serviceType={data.serviceType} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <p className="text-slate-400 font-semibold flex items-center gap-1 mb-1">
                    <Calendar size={12} />
                    {data.status === 'delivered' ? 'Delivered On' : 'Estimated Delivery'}
                  </p>
                  <p className="font-bold text-slate-900">
                    {formatOrderDate(data.deliveredAt || data.estimatedDeliveryAt)}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <p className="text-slate-400 font-semibold flex items-center gap-1 mb-1">
                    <MapPin size={12} />
                    Destination
                  </p>
                  <p className="font-bold text-slate-900">
                    {data.destinationSummary
                      ? `${data.destinationSummary.city}, ${data.destinationSummary.state} (${data.destinationSummary.postalCode})`
                      : '—'}
                  </p>
                  {data.destinationSummary?.recipientName && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      For {data.destinationSummary.recipientName}
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <p className="text-slate-400 font-semibold flex items-center gap-1 mb-1">
                    <Store size={12} />
                    Seller / Origin
                  </p>
                  <p className="font-bold text-slate-900">{data.shopName || 'Deeda-Mart Seller'}</p>
                  {data.currentLocation && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Last seen: {data.currentLocation}
                    </p>
                  )}
                </div>
              </div>

              {!data.isAuthenticatedDetail && (
                <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 px-3.5 py-2.5 text-[11px] text-indigo-800 flex items-center gap-2">
                  <ShieldCheck size={14} className="text-indigo-600 shrink-0" />
                  <span>
                    Sign in as the order owner to view package contents and Proof of Delivery photo.
                  </span>
                </div>
              )}

              {data.isAuthenticatedDetail && data.items && data.items.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Package Contents ({data.items.length})
                  </p>
                  {data.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Package size={12} className="text-slate-400" />
                        {item.productName}
                      </span>
                      <span className="font-bold text-slate-900">×{item.quantity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tracking Timeline */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Truck size={16} className="text-indigo-600" />
                Live Tracking History
              </h2>
              <ShipmentTimeline
                status={data.status}
                events={data.events}
                deliveryAttempts={data.deliveryAttempts}
                maxDeliveryAttempts={data.maxDeliveryAttempts}
                lastFailureReason={data.lastFailureReason}
                nextRetryAt={data.nextRetryAt}
                podImageUrl={data.podImageUrl}
                podReceiverName={data.podReceiverName}
                podCapturedAt={data.podCapturedAt}
              />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
