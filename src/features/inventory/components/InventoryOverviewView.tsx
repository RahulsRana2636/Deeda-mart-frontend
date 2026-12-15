'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Boxes,
  AlertTriangle,
  PackageX,
  Lock,
  SlidersHorizontal,
  History,
  ShieldCheck,
  RefreshCw,
  Clock,
  Layers,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { normalizeUserRole, formatDate } from '@/lib/data-normalizers';
import { useInventoryStore } from '../store/useInventoryStore';
import type { ProductInventoryItem, StockHealthStatus } from '../types/inventory.types';
import { StockAdjustmentModal } from './StockAdjustmentModal';
import { BulkStockUpdateModal } from './BulkStockUpdateModal';

export const InventoryOverviewView: React.FC = () => {
  const { user } = useAuthStore();
  const role = normalizeUserRole(user?.role);
  const basePath = role === 'admin' ? '/admin/inventory' : '/shopkeeper/inventory';

  const {
    kpis,
    items,
    overviewPagination,
    reservations,
    loadingOverview,
    loadingReservations,
    submittingAdjustment,
    fetchOverview,
    fetchReservations,
    adjustStock,
    bulkAdjustStock,
    expireReservationsNow,
  } = useInventoryStore();

  const [statusFilter, setStatusFilter] = useState<StockHealthStatus | 'all' | 'reserved'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'stock' | 'reservations'>('stock');

  const [adjustItem, setAdjustItem] = useState<ProductInventoryItem | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);

  useEffect(() => {
    void fetchOverview({ status: statusFilter, search, page, limit });
  }, [fetchOverview, statusFilter, search, page, limit]);

  useEffect(() => {
    if (activeTab === 'reservations') {
      void fetchReservations({ status: 'active', page: 1, limit: 25 });
    }
  }, [activeTab, fetchReservations]);

  const selectedProducts = useMemo(
    () => items.filter((it) => selectedIds.includes(it.productId)),
    [items, selectedIds],
  );

  const handleAdjustSubmit = async (payload: Parameters<typeof adjustStock>[0]) => {
    try {
      await adjustStock(payload);
      toast.success('Stock adjusted successfully');
      setAdjustItem(null);
      await fetchOverview({ status: statusFilter, search, page, limit });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to adjust stock');
    }
  };

  const handleBulkSubmit = async (payload: Parameters<typeof bulkAdjustStock>[0]) => {
    try {
      const res = await bulkAdjustStock(payload);
      toast.success(`Updated ${res.updatedCount} product(s) successfully`);
      setShowBulkModal(false);
      setSelectedIds([]);
      await fetchOverview({ status: statusFilter, search, page, limit });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to run bulk stock update');
    }
  };

  const handleExpireReservations = async () => {
    try {
      const res = await expireReservationsNow();
      toast.success(`Expired ${res.expiredReservations} overdue reservation(s)`);
      await Promise.all([
        fetchOverview({ status: statusFilter, search, page, limit }),
        fetchReservations({ status: 'active', page: 1, limit: 25 }),
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to expire reservations');
    }
  };

  const columns: Column<ProductInventoryItem>[] = [
    {
      key: 'name',
      header: 'Product / SKU',
      render: (item) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-900 truncate max-w-[240px]" title={item.name}>
            {item.name}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
            <span className="font-mono">{item.sku || `#${item.productId.slice(0, 8)}`}</span>
            {item.shopName && <span>• {item.shopName}</span>}
          </div>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'On-Hand',
      align: 'center',
      render: (item) => <span className="font-semibold text-slate-800">{item.quantity}</span>,
    },
    {
      key: 'reservedQuantity',
      header: 'Reserved',
      align: 'center',
      render: (item) => (
        <span
          className={`font-semibold ${
            item.reservedQuantity > 0 ? 'text-amber-700' : 'text-slate-400'
          }`}
        >
          {item.reservedQuantity}
        </span>
      ),
    },
    {
      key: 'availableQuantity',
      header: 'Available',
      align: 'center',
      render: (item) => (
        <span
          className={`font-bold ${
            item.availableQuantity <= 0
              ? 'text-rose-600'
              : item.availableQuantity <= item.lowStockThreshold
                ? 'text-amber-700'
                : 'text-emerald-700'
          }`}
        >
          {item.availableQuantity}
        </span>
      ),
    },
    {
      key: 'lowStockThreshold',
      header: 'Threshold',
      align: 'center',
      render: (item) => (
        <span className="text-xs text-slate-600">≤ {item.lowStockThreshold}</span>
      ),
    },
    {
      key: 'stockHealth',
      header: 'Status',
      render: (item) => {
        if (item.stockHealth === 'out_of_stock') {
          return <Badge variant="danger">Out of Stock</Badge>;
        }
        if (item.stockHealth === 'low_stock') {
          return <Badge variant="warning">Low Stock</Badge>;
        }
        return <Badge variant="success">In Stock</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<SlidersHorizontal size={13} />}
            onClick={() => setAdjustItem(item)}
            className="whitespace-nowrap"
          >
            Adjust
          </Button>
          <Link
            href={`${basePath}/movements?productId=${item.productId}`}
            className="inline-flex items-center justify-center h-8 px-3 text-xs font-medium text-slate-700 bg-white hover:text-indigo-600 hover:bg-indigo-50 rounded-md border border-slate-300 shadow-xs transition-colors whitespace-nowrap"
          >
            Ledger
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Management"
        description="Real-time on-hand, reserved, and sellable stock powered by the PostgreSQL ledger"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`${basePath}/movements`}>
              <Button variant="outline" size="sm" icon={<History size={14} />} className="whitespace-nowrap">
                Movement Ledger
              </Button>
            </Link>
            {role === 'admin' && (
              <Link href="/admin/inventory/reconciliation">
                <Button variant="outline" size="sm" icon={<ShieldCheck size={14} />} className="whitespace-nowrap">
                  Reconciliation
                </Button>
              </Link>
            )}
            <Button
              size="sm"
              icon={<Layers size={14} />}
              disabled={selectedProducts.length === 0}
              onClick={() => setShowBulkModal(true)}
              className="whitespace-nowrap"
            >
              Bulk Adjust ({selectedProducts.length})
            </Button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Sellable Stock"
          value={kpis?.totalAvailableUnits ?? 0}
          icon={Boxes}
          description={`${kpis?.totalOnHandUnits ?? 0} on-hand across ${kpis?.totalSkus ?? 0} SKUs`}
        />
        <StatsCard
          title="Reserved Holds"
          value={kpis?.totalReservedUnits ?? 0}
          icon={Lock}
          badge={`${kpis?.activeReservationsCount ?? 0} active`}
          description="Units locked for pending online checkouts"
        />
        <StatsCard
          title="Low Stock SKUs"
          value={kpis?.lowStockCount ?? 0}
          icon={AlertTriangle}
          trend={kpis && kpis.lowStockCount > 0 ? 'down' : 'neutral'}
          description="Available stock at or below threshold"
        />
        <StatsCard
          title="Out of Stock"
          value={kpis?.outOfStockCount ?? 0}
          icon={PackageX}
          trend={kpis && kpis.outOfStockCount > 0 ? 'down' : 'neutral'}
          description="SKUs blocked from purchase"
        />
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('stock')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              activeTab === 'stock'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Stock Levels
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reservations')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              activeTab === 'reservations'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Active Reservations ({kpis?.activeReservationsCount ?? 0})
          </button>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw size={13} />}
          onClick={() =>
            activeTab === 'stock'
              ? fetchOverview({ status: statusFilter, search, page, limit })
              : fetchReservations({ status: 'active', page: 1, limit: 25 })
          }
          className="whitespace-nowrap"
        >
          Refresh
        </Button>
      </div>

      {activeTab === 'stock' ? (
        <DataTable
          columns={columns}
          data={items}
          loading={loadingOverview}
          selectable
          selectedIds={selectedIds}
          getId={(item) => item.productId}
          onSelectAll={(checked) =>
            setSelectedIds(checked ? items.map((i) => i.productId) : [])
          }
          onSelectRow={(id, checked) =>
            setSelectedIds((prev) =>
              checked ? Array.from(new Set([...prev, id])) : prev.filter((x) => x !== id),
            )
          }
          searchPlaceholder="Search by product name, SKU, brand, or shop..."
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          filters={
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'low_stock', label: 'Low Stock' },
                  { id: 'out_of_stock', label: 'Out of Stock' },
                  { id: 'reserved', label: 'With Holds' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-indigo-50 border-indigo-400 text-indigo-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
          pagination={
            overviewPagination
              ? {
                  currentPage: overviewPagination.page,
                  totalPages: overviewPagination.totalPages,
                  totalItems: overviewPagination.total,
                  limit: overviewPagination.limit,
                  onPageChange: setPage,
                  onLimitChange: (nextLimit) => {
                    setLimit(nextLimit);
                    setPage(1);
                  },
                }
              : undefined
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Clock size={14} className="text-amber-600" />
              <span>Pending Online Checkout Stock Holds</span>
            </div>
            {role === 'admin' && (
              <Button size="sm" variant="outline" onClick={handleExpireReservations}>
                Sweep Expired Holds Now
              </Button>
            )}
          </div>
          {loadingReservations ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading reservations...</div>
          ) : reservations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No active inventory reservations right now.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="px-4 py-2.5">Order</th>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5 text-center">Qty Held</th>
                    <th className="px-4 py-2.5">Expires At</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reservations.map((res) => (
                    <tr key={res.id}>
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-800">
                        {res.orderNumber || res.orderId.slice(0, 8)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {res.productName || res.productId.slice(0, 8)}
                      </td>
                      <td className="px-4 py-2.5 text-center font-bold text-amber-700">
                        {res.quantity}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{formatDate(res.expiresAt)}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant="warning">{res.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {adjustItem && (
        <StockAdjustmentModal
          item={adjustItem}
          submitting={submittingAdjustment}
          onClose={() => setAdjustItem(null)}
          onSubmit={handleAdjustSubmit}
        />
      )}

      {showBulkModal && selectedProducts.length > 0 && (
        <BulkStockUpdateModal
          selectedProducts={selectedProducts}
          submitting={submittingAdjustment}
          onClose={() => setShowBulkModal(false)}
          onSubmit={handleBulkSubmit}
        />
      )}
    </div>
  );
};
