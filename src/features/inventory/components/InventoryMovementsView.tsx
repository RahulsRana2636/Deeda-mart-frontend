'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { normalizeUserRole, formatDate } from '@/lib/data-normalizers';
import { useInventoryStore } from '../store/useInventoryStore';
import type { InventoryMovement, MovementType } from '../types/inventory.types';

const MOVEMENT_BADGES: Record<
  MovementType,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }
> = {
  initial_stock: { label: 'Initial Stock', variant: 'info' },
  reserve: { label: 'Reserved', variant: 'warning' },
  release: { label: 'Released', variant: 'info' },
  expire: { label: 'Expired', variant: 'neutral' },
  deduct: { label: 'Deducted', variant: 'danger' },
  manual_adjustment: { label: 'Manual Adjust', variant: 'info' },
  bulk_update: { label: 'Bulk Update', variant: 'info' },
  cancel_restock: { label: 'Cancel Restock', variant: 'success' },
  refund_restock: { label: 'Refund Restock', variant: 'success' },
  return_restock: { label: 'Return Restock', variant: 'success' },
  reconciliation_fix: { label: 'Reconcile Fix', variant: 'warning' },
};

export const InventoryMovementsView: React.FC = () => {
  const { user } = useAuthStore();
  const role = normalizeUserRole(user?.role);
  const basePath = role === 'admin' ? '/admin/inventory' : '/shopkeeper/inventory';
  const searchParams = useSearchParams();
  const initialProductId = searchParams?.get('productId') || '';

  const { movements, movementsPagination, loadingMovements, fetchMovements } = useInventoryStore();

  const [onlyAdjustments, setOnlyAdjustments] = useState(false);
  const [movementType, setMovementType] = useState<MovementType | ''>('');
  const [productIdFilter, setProductIdFilter] = useState(initialProductId);
  const [page, setPage] = useState(1);

  useEffect(() => {
    void fetchMovements({
      productId: productIdFilter || undefined,
      movementType: movementType || undefined,
      onlyAdjustments,
      page,
      limit: 25,
    });
  }, [fetchMovements, productIdFilter, movementType, onlyAdjustments, page]);

  const columns: Column<InventoryMovement>[] = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (m) => <span className="text-xs text-slate-600">{formatDate(m.createdAt)}</span>,
    },
    {
      key: 'productName',
      header: 'Product',
      render: (m) => (
        <div>
          <p className="font-semibold text-slate-900 truncate max-w-[200px]">
            {m.productName || m.productId.slice(0, 8)}
          </p>
          <p className="text-[10px] text-slate-400 font-mono">
            {m.productSku || m.productId.slice(0, 8)}
          </p>
        </div>
      ),
    },
    {
      key: 'movementType',
      header: 'Movement',
      render: (m) => {
        const meta = MOVEMENT_BADGES[m.movementType] || { label: m.movementType, variant: 'neutral' as const };
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'quantityDelta',
      header: 'On-Hand Δ',
      align: 'center',
      render: (m) => (
        <span
          className={`font-bold ${
            m.quantityDelta > 0
              ? 'text-emerald-700'
              : m.quantityDelta < 0
                ? 'text-rose-600'
                : 'text-slate-400'
          }`}
        >
          {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
        </span>
      ),
    },
    {
      key: 'reservedDelta',
      header: 'Reserved Δ',
      align: 'center',
      render: (m) => (
        <span
          className={`font-semibold ${
            m.reservedDelta > 0
              ? 'text-amber-700'
              : m.reservedDelta < 0
                ? 'text-indigo-700'
                : 'text-slate-400'
          }`}
        >
          {m.reservedDelta > 0 ? `+${m.reservedDelta}` : m.reservedDelta}
        </span>
      ),
    },
    {
      key: 'snapshot',
      header: 'Available (Before → After)',
      render: (m) => (
        <span className="text-xs font-medium text-slate-700">
          {m.availableBefore} → <strong>{m.availableAfter}</strong>
          <span className="block text-[10px] text-slate-400">
            On-Hand: {m.quantityBefore} → {m.quantityAfter}
          </span>
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason / Reference',
      render: (m) => (
        <div className="max-w-[220px]">
          <p className="text-xs font-medium text-slate-700 truncate">{m.reason || '-'}</p>
          {m.referenceId && (
            <p className="text-[10px] text-slate-400 font-mono truncate">
              {m.referenceType}: {m.referenceId}
            </p>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={onlyAdjustments ? 'Stock Adjustment History' : 'Inventory Movement Ledger'}
        description="Immutable audit trail of every reservation, deduction, cancellation, refund, and manual adjustment"
        actions={
          <div className="flex items-center gap-2">
            <Link href={basePath}>
              <Button variant="outline" size="sm" icon={<ArrowLeft size={14} />} className="whitespace-nowrap">
                Back to Stock
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              icon={<RefreshCw size={13} />}
              className="whitespace-nowrap"
              onClick={() =>
                fetchMovements({
                  productId: productIdFilter || undefined,
                  movementType: movementType || undefined,
                  onlyAdjustments,
                  page,
                  limit: 25,
                })
              }
            >
              Refresh
            </Button>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={movements}
        loading={loadingMovements}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOnlyAdjustments(false);
                setPage(1);
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer ${
                !onlyAdjustments
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-700'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              All Movements
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyAdjustments(true);
                setMovementType('');
                setPage(1);
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer ${
                onlyAdjustments
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-700'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              Adjustments Only
            </button>
            {!onlyAdjustments && (
              <select
                value={movementType}
                onChange={(e) => {
                  setMovementType(e.target.value as MovementType | '');
                  setPage(1);
                }}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
              >
                <option value="">All Types</option>
                {Object.entries(MOVEMENT_BADGES).map(([val, meta]) => (
                  <option key={val} value={val}>
                    {meta.label}
                  </option>
                ))}
              </select>
            )}
            {productIdFilter && (
              <button
                type="button"
                onClick={() => setProductIdFilter('')}
                className="px-2 py-1 text-xs bg-slate-100 text-slate-700 rounded border border-slate-200 cursor-pointer"
              >
                Clear Product Filter ×
              </button>
            )}
          </div>
        }
        pagination={
          movementsPagination
            ? {
                currentPage: movementsPagination.page,
                totalPages: movementsPagination.totalPages,
                totalItems: movementsPagination.total,
                limit: movementsPagination.limit,
                onPageChange: setPage,
              }
            : undefined
        }
      />
    </div>
  );
};
