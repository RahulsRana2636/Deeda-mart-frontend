'use client';

import React from 'react';
import { Truck } from 'lucide-react';
import type { ShipmentStatus } from '../types/shipment.types';

export function getShipmentStatusMeta(status: ShipmentStatus | string): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'label_created':
      return { label: 'Label Created', classes: 'bg-slate-100 text-slate-700 border-slate-200' };
    case 'pickup_scheduled':
      return { label: 'Pickup Scheduled', classes: 'bg-sky-50 text-sky-700 border-sky-200' };
    case 'picked_up':
      return { label: 'Picked Up', classes: 'bg-blue-50 text-blue-700 border-blue-200' };
    case 'in_transit':
      return { label: 'In Transit', classes: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    case 'out_for_delivery':
      return { label: 'Out for Delivery', classes: 'bg-amber-50 text-amber-800 border-amber-200' };
    case 'delivery_failed':
      return { label: 'Delivery Failed', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'delivered':
      return { label: 'Delivered', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'rto_initiated':
      return { label: 'RTO Initiated', classes: 'bg-orange-50 text-orange-800 border-orange-200' };
    case 'rto_delivered':
      return { label: 'RTO Returned', classes: 'bg-purple-50 text-purple-700 border-purple-200' };
    case 'cancelled':
      return { label: 'Cancelled', classes: 'bg-slate-100 text-slate-500 border-slate-200' };
    default:
      return {
        label: status ? status.replace(/_/g, ' ') : 'Unknown',
        classes: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
}

export const ShipmentStatusBadge: React.FC<{
  status: ShipmentStatus | string;
  size?: 'sm' | 'md';
}> = ({ status, size = 'sm' }) => {
  const meta = getShipmentStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold whitespace-nowrap ${meta.classes} ${
        size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      {meta.label}
    </span>
  );
};

export const CourierBadge: React.FC<{
  courierName: string;
  serviceType?: string;
}> = ({ courierName, serviceType }) => {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50/80 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
      <Truck size={11} className="text-indigo-600 shrink-0" />
      <span>{courierName}</span>
      {serviceType && (
        <span className="text-[10px] uppercase tracking-wide text-indigo-600 font-bold">
          · {serviceType.replace(/_/g, ' ')}
        </span>
      )}
    </span>
  );
};
