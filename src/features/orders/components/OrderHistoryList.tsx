'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useOrderStore } from '../store/useOrderStore';
import { useCartStore } from '@/features/cart/store/useCartStore';
import { orderApi } from '../services/orderApi';
import type { OrderStatus, ReorderOrderResult } from '../types/order.types';
import OrderCard from './OrderCard';
import OrderEmptyState from './OrderEmptyState';
import OrderCancelDialog from './OrderCancelDialog';
import ReorderResultModal from './ReorderResultModal';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';

const DEFAULT_PAGE_LIMIT = 10;

const STATUS_TABS: { label: string; value: string }[] = [
  { label: 'All Orders', value: 'all' },
  { label: 'Placed', value: 'placed' },
  { label: 'Awaiting Payment', value: 'pending_payment' },
  { label: 'Failed', value: 'payment_failed' },
  { label: 'Processing', value: 'processing' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Returned', value: 'returned,partially_returned' },
  { label: 'Cancelled', value: 'cancelled' },
];

type DateRangePreset = 'all' | '30d' | '90d' | 'year';

function getStartDateFromPreset(preset: DateRangePreset): string | undefined {
  if (preset === 'all') return undefined;
  const now = new Date();
  if (preset === '30d') {
    return new Date(now.getTime() - 30 * 86400000).toISOString().slice(0, 10);
  }
  if (preset === '90d') {
    return new Date(now.getTime() - 90 * 86400000).toISOString().slice(0, 10);
  }
  return `${now.getUTCFullYear()}-01-01`;
}

export const OrderHistoryList: React.FC = () => {
  const router = useRouter();
  const {
    orders,
    pagination,
    loading,
    cancellingOrderId,
    reorderingOrderId,
    error,
    fetchMyOrders,
    cancelOrder,
    reorderOrder,
  } = useOrderStore();

  const [activeStatusTab, setActiveStatusTab] = useState<string>('all');
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [dateRangePreset, setDateRangePreset] = useState<DateRangePreset>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [reorderResultModal, setReorderResultModal] = useState<ReorderOrderResult | null>(null);
  const [cancelModalTarget, setCancelModalTarget] = useState<{
    orderId: string;
    orderNumber: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadOrders = useCallback(
    (page = 1) => {
      const statusParam = activeStatusTab === 'all' ? undefined : (activeStatusTab as OrderStatus);
      const paymentStatusParam = paymentFilter === 'all' ? undefined : paymentFilter;
      const startDate = getStartDateFromPreset(dateRangePreset);

      void fetchMyOrders({
        page,
        limit: DEFAULT_PAGE_LIMIT,
        status: statusParam,
        paymentStatus: paymentStatusParam,
        search: debouncedSearch || undefined,
        startDate,
        sort: sortOrder,
      });
    },
    [activeStatusTab, paymentFilter, debouncedSearch, dateRangePreset, sortOrder, fetchMyOrders],
  );

  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  const hasActiveFilters =
    activeStatusTab !== 'all' ||
    debouncedSearch !== '' ||
    paymentFilter !== 'all' ||
    dateRangePreset !== 'all' ||
    sortOrder !== 'desc';

  const handleClearFilters = () => {
    setActiveStatusTab('all');
    setSearchInput('');
    setDebouncedSearch('');
    setPaymentFilter('all');
    setDateRangePreset('all');
    setSortOrder('desc');
  };

  const handleOpenCancelDialog = (orderId: string, orderNumber: string) => {
    setCancelModalTarget({ orderId, orderNumber });
  };

  const handleConfirmCancel = async (orderId: string, reason?: string) => {
    try {
      await cancelOrder(orderId, reason);
      toast.success('Order cancelled successfully. Reserved items have been released.');
      setCancelModalTarget(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to cancel order.';
      toast.error(message);
    }
  };

  const handleReorder = async (orderId: string) => {
    try {
      const result = await reorderOrder(orderId);
      void useCartStore.getState().fetchCart();

      if (result.skippedItems.length > 0 || result.adjustedItems.length > 0 || result.totalAddedQuantity === 0) {
        setReorderResultModal(result);
      } else {
        toast.success(`Added ${result.totalAddedQuantity} item(s) to your cart!`);
        router.push('/cart');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reorder items.';
      toast.error(message);
    }
  };

  const handleDownloadInvoice = async (orderId: string, orderNumber: string) => {
    setDownloadingInvoiceId(orderId);
    try {
      await orderApi.downloadInvoice(orderId, orderNumber);
      toast.success(`Downloaded invoice for #${orderNumber}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to download invoice.';
      toast.error(message);
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    loadOrders(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pageNumbers = useMemo(() => {
    const totalPages = Math.max(1, pagination.totalPages);
    const current = Math.min(Math.max(1, pagination.page), totalPages);
    const maxButtons = 5;
    let start = Math.max(1, current - Math.floor(maxButtons / 2));
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    const pages: number[] = [];
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [pagination.page, pagination.totalPages]);

  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(pagination.total, pagination.page * pagination.limit);

  return (
    <div className="space-y-6">
      {/* Search & Filter Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by Order #, product name, or shop..."
              className="w-full pl-10 pr-9 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex items-center gap-1.5 text-slate-500 font-medium mr-1">
              <SlidersHorizontal size={14} />
              <span className="hidden sm:inline">Filters:</span>
            </div>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              aria-label="Filter by payment status"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Payments</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Pay on Delivery / Unpaid</option>
              <option value="refunded">Refunded</option>
              <option value="failed">Payment Failed</option>
            </select>

            <select
              value={dateRangePreset}
              onChange={(e) => setDateRangePreset(e.target.value as DateRangePreset)}
              aria-label="Filter by date range"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="year">This Year</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
              aria-label="Sort orders"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 px-2 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="border-t border-slate-100 pt-2">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-px scrollbar-none">
            {STATUS_TABS.map((tab) => {
              const isActive = activeStatusTab === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setActiveStatusTab(tab.value)}
                  className={`px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'border-indigo-600 text-indigo-600 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && !loading && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-rose-800 flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => loadOrders(pagination.page)}
            icon={<RefreshCw size={14} />}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && orders.length === 0 ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex justify-between items-center">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
              <div className="flex gap-3">
                <Skeleton className="h-20 w-20 rounded-xl" />
                <Skeleton className="h-20 w-20 rounded-xl" />
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-8 w-24 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        /* Empty State */
        <OrderEmptyState
          filterActive={hasActiveFilters}
          onClearFilter={handleClearFilters}
          title={hasActiveFilters ? 'No Matching Orders Found' : 'No Orders Yet'}
          description={
            hasActiveFilters
              ? 'No orders matched your current search or filter selection. Try adjusting or resetting your filters.'
              : "You haven't placed any orders yet. Discover our latest products and start shopping today!"
          }
        />
      ) : (
        /* Orders List */
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard
              key={order.orderId}
              order={order}
              onCancelClick={handleOpenCancelDialog}
              onReorderClick={handleReorder}
              isReordering={reorderingOrderId === order.orderId}
              onDownloadInvoice={handleDownloadInvoice}
              isDownloadingInvoice={downloadingInvoiceId === order.orderId}
            />
          ))}

          {/* Pagination Controls (10 items/page default) */}
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 pt-5 text-sm text-slate-600">
            <span className="text-xs text-slate-500">
              Showing <strong className="text-slate-800">{rangeStart}</strong>–
              <strong className="text-slate-800">{rangeEnd}</strong> of{' '}
              <strong className="text-slate-800">{pagination.total}</strong> orders ({pagination.limit} per page)
            </span>

            {pagination.totalPages > 1 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => handlePageChange(pagination.page - 1)}
                  icon={<ChevronLeft size={16} />}
                >
                  Previous
                </Button>

                {pageNumbers.map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    disabled={loading}
                    onClick={() => handlePageChange(pageNum)}
                    className={`h-8 min-w-8 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      pageNum === pagination.page
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}

                <Button
                  size="sm"
                  variant="outline"
                  disabled={pagination.page >= pagination.totalPages || loading}
                  onClick={() => handlePageChange(pagination.page + 1)}
                  icon={<ChevronRight size={16} />}
                  iconPosition="right"
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Order Cancellation Modal */}
      <OrderCancelDialog
        isOpen={Boolean(cancelModalTarget)}
        orderId={cancelModalTarget?.orderId || null}
        orderNumber={cancelModalTarget?.orderNumber || null}
        onClose={() => setCancelModalTarget(null)}
        onConfirm={handleConfirmCancel}
        isCancelling={Boolean(cancellingOrderId)}
      />

      {/* Partial/Skipped Reorder Result Dialog */}
      <ReorderResultModal
        result={reorderResultModal}
        onClose={() => setReorderResultModal(null)}
      />
    </div>
  );
};

export default OrderHistoryList;
