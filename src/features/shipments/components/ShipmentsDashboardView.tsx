'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Truck, Search, RefreshCw, ChevronLeft, ChevronRight, Package } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import { useShipmentStore } from '../store/useShipmentStore';
import { ShipmentManagementCard } from './ShipmentManagementCard';

const STATUS_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Label Created', value: 'label_created' },
  { label: 'Pickup Scheduled', value: 'pickup_scheduled' },
  { label: 'In Transit', value: 'picked_up,in_transit' },
  { label: 'Out for Delivery', value: 'out_for_delivery' },
  { label: 'Failed Attempt', value: 'delivery_failed' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'RTO', value: 'rto_initiated,rto_delivered' },
];

export const ShipmentsDashboardView: React.FC<{ isAdmin?: boolean }> = ({ isAdmin = false }) => {
  const { shipments, pagination, loading, error, fetchSellerShipments } = useShipmentStore();
  const [statusFilter, setStatusFilter] = useState('all');
  const [courierFilter, setCourierFilter] = useState('all');
  const [search, setSearch] = useState('');

  const load = useCallback(
    (page = 1) => {
      void fetchSellerShipments({
        page,
        limit: 10,
        status: statusFilter,
        courierCode: courierFilter,
        search: search.trim() || undefined,
      });
    },
    [fetchSellerShipments, statusFilter, courierFilter, search],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAdmin ? 'Platform Shipments & Couriers' : 'Shipments & Delivery Management'}
        description="Assign couriers, schedule pickups, download PDF labels, track events, and upload Proof of Delivery."
        actions={
          <Button size="sm" variant="outline" onClick={() => load(pagination.page)} icon={<RefreshCw size={14} />}>
            Refresh
          </Button>
        }
      />

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by AWB tracking number, shipment #, or courier..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
          </div>
          <select
            value={courierFilter}
            onChange={(e) => setCourierFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
          >
            <option value="all">All Couriers</option>
            <option value="delhivery">Delhivery</option>
            <option value="bluedart">Blue Dart</option>
            <option value="dtdc">DTDC</option>
            <option value="xpressbees">Xpressbees</option>
            <option value="ecom_express">Ecom Express</option>
            <option value="shadowfax">Shadowfax</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading && shipments.length === 0 ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          {error}
        </div>
      ) : shipments.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <div className="mx-auto h-11 w-11 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Truck size={20} />
          </div>
          <p className="text-sm font-bold text-slate-900">No Shipments Found</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Open any accepted/packed order in Orders to generate a single or split-package shipment with a mock courier label.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {shipments.map((shp) => (
            <ShipmentManagementCard
              key={shp.id}
              shipment={shp}
              onUpdated={() => load(pagination.page)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Package size={13} />
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} shipments)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={pagination.page <= 1}
              onClick={() => load(pagination.page - 1)}
              icon={<ChevronLeft size={14} />}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => load(pagination.page + 1)}
              icon={<ChevronRight size={14} />}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
