'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Package,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Store,
  Search,
  Calendar,
  Eye,
  CheckCircle2,
  XCircle,
  Bell,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useShopkeeperOrderStore } from '../store/useShopkeeperOrderStore';
import type { SellerOrderWithItems } from '../types/shopkeeperOrder.types';
import ShopkeeperOrderStatusModal, { getValidNextStatuses } from './ShopkeeperOrderStatusModal';
import ShopkeeperOrderRejectModal from './ShopkeeperOrderRejectModal';
import ShopkeeperOrderDetailsModal from './ShopkeeperOrderDetailsModal';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  PaymentMethodBadge,
} from '@/features/orders/components/OrderStatusBadge';
import { formatPaise, formatOrderDate } from '@/features/orders/utils/order.utils';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';

const STATUS_TABS: { label: string; value: string }[] = [
  { label: 'All Orders', value: 'all' },
  { label: 'Incoming', value: 'placed' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'Processing', value: 'processing' },
  { label: 'Packed', value: 'packed' },
  { label: 'Ready for Pickup', value: 'ready_for_pickup' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Returned', value: 'returned,partially_returned' },
  { label: 'Rejected / Cancelled', value: 'rejected,cancelled' },
];

type DatePreset = 'all' | 'today' | '7d' | '30d' | 'custom';

function toISODateInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function playNotificationChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore autoplay browser restrictions
  }
}

function getQuickForwardAction(status: string): { status: string; label: string } | null {
  switch (status) {
    case 'pending':
    case 'placed':
      return { status: 'accepted', label: 'Accept' };
    case 'accepted':
      return { status: 'processing', label: 'Process' };
    case 'processing':
      return { status: 'packed', label: 'Mark Packed' };
    case 'packed':
      return { status: 'ready_for_pickup', label: 'Ready' };
    case 'ready_for_pickup':
      return { status: 'shipped', label: 'Ship' };
    case 'shipped':
      return { status: 'delivered', label: 'Deliver' };
    default:
      return null;
  }
}

export const ShopkeeperOrdersView: React.FC<{ isAdmin?: boolean }> = ({
  isAdmin = false,
}) => {
  const {
    sellerOrders,
    pagination,
    pendingCount,
    hasNewIncomingAlert,
    loading,
    updatingOrderId,
    error,
    fetchSellerOrders,
    pollPendingCount,
    clearNewIncomingAlert,
    updateStatus,
  } = useShopkeeperOrderStore();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState<SellerOrderWithItems | null>(null);
  const [selectedOrderForReject, setSelectedOrderForReject] = useState<SellerOrderWithItems | null>(null);
  const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<SellerOrderWithItems | null>(null);

  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce order number search
  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 350);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchInput]);

  const handleDatePreset = (preset: DatePreset) => {
    setDatePreset(preset);
    const today = new Date();
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      const str = toISODateInput(today);
      setStartDate(str);
      setEndDate(str);
    } else if (preset === '7d') {
      const from = new Date(today);
      from.setDate(from.getDate() - 6);
      setStartDate(toISODateInput(from));
      setEndDate(toISODateInput(today));
    } else if (preset === '30d') {
      const from = new Date(today);
      from.setDate(from.getDate() - 29);
      setStartDate(toISODateInput(from));
      setEndDate(toISODateInput(today));
    }
  };

  const loadOrders = useCallback(
    (page = 1) => {
      const statusParam = activeTab === 'all' ? undefined : activeTab;
      void fetchSellerOrders({
        page,
        limit: 10,
        status: statusParam,
        search: debouncedSearch || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        force: true,
      });
    },
    [activeTab, debouncedSearch, startDate, endDate, fetchSellerOrders],
  );

  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  // Milestone 3.4: Live incoming order polling every 20 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      const { newlyArrived } = await pollPendingCount();
      if (newlyArrived > 0) {
        playNotificationChime();
        toast.info(
          `${newlyArrived} new incoming ${newlyArrived === 1 ? 'order' : 'orders'} received!`,
        );
        if (activeTab === 'all' || activeTab === 'placed') {
          loadOrders(1);
        }
      }
    }, 20000);

    return () => clearInterval(interval);
  }, [pollPendingCount, activeTab, loadOrders]);

  // Derive open details modal directly from latest store snapshot
  const activeSelectedOrderForDetails = selectedOrderForDetails
    ? sellerOrders.find((o) => o.id === selectedOrderForDetails.id) || selectedOrderForDetails
    : null;

  const handleConfirmStatusUpdate = async (
    sellerOrderId: string,
    newStatus: string,
    reason?: string,
  ) => {
    try {
      await updateStatus(sellerOrderId, newStatus, reason);
      toast.success(`Order updated to ${newStatus.replace(/_/g, ' ')}`);
      setSelectedOrderForStatus(null);
      setSelectedOrderForReject(null);
      loadOrders(pagination.page);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update status';
      toast.error(message);
    }
  };

  const handleQuickTransition = async (order: SellerOrderWithItems, nextStatus: string) => {
    await handleConfirmStatusUpdate(order.id, nextStatus);
  };

  const handleConfirmReject = async (sellerOrderId: string, reason: string) => {
    await handleConfirmStatusUpdate(sellerOrderId, 'rejected', reason);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    loadOrders(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters = Boolean(
    activeTab !== 'all' || debouncedSearch || startDate || endDate,
  );

  const handleClearFilters = () => {
    setActiveTab('all');
    setSearchInput('');
    setDebouncedSearch('');
    handleDatePreset('all');
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <PageHeader
        title={isAdmin ? 'Platform Customer Orders' : 'Shopkeeper Order Management'}
        description={
          isAdmin
            ? 'Monitor and manage all seller order packages, fulfillment statuses, shipments, and invoices across the marketplace.'
            : 'Accept incoming orders, pack items, mark ready for pickup, and manage independent shop shipments.'
        }
        breadcrumbs={
          isAdmin
            ? [{ label: 'Admin', href: '/admin' }, { label: 'Customer Orders' }]
            : [{ label: 'Merchant Hub', href: '/shopkeeper' }, { label: 'Orders' }]
        }
        actions={
          <div className="flex items-center gap-2">
            {pendingCount > 0 && (
              <button
                onClick={() => {
                  setActiveTab('placed');
                  clearNewIncomingAlert();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <Bell size={14} className={hasNewIncomingAlert ? 'animate-bounce text-amber-600' : 'text-amber-600'} />
                <span>{pendingCount} Incoming</span>
              </button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                clearNewIncomingAlert();
                loadOrders(pagination.page);
              }}
              loading={loading}
              icon={<RefreshCw size={14} />}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {/* New Incoming Order Notification Banner */}
      {hasNewIncomingAlert && (
        <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-3 flex items-center justify-between gap-3 text-xs text-indigo-900">
          <div className="flex items-center gap-2">
            <Bell size={16} className="text-indigo-600 shrink-0" />
            <span>
              <strong>New incoming order alert!</strong> You have {pendingCount} pending{' '}
              {pendingCount === 1 ? 'order' : 'orders'} waiting for acceptance.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setActiveTab('placed');
                clearNewIncomingAlert();
              }}
            >
              View Incoming
            </Button>
            <button
              onClick={clearNewIncomingAlert}
              className="p-1 text-indigo-500 hover:text-indigo-800 cursor-pointer"
              aria-label="Dismiss alert"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Search & Date Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Search by Order Number */}
        <div className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by order number (e.g. ORD-2026...)"
            className="w-full h-9 pl-9 pr-8 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
          {searchInput && (
            <button
              onClick={() => setSearchInput('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Date Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1 mr-1">
            <Calendar size={13} /> Date:
          </span>

          {(
            [
              { id: 'all', label: 'All' },
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'custom', label: 'Custom' },
            ] as const
          ).map((preset) => (
            <button
              key={preset.id}
              onClick={() => handleDatePreset(preset.id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                datePreset === preset.id
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {preset.label}
            </button>
          ))}

          {datePreset === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-8 px-2 rounded-md border border-slate-200 text-xs text-slate-800"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-8 px-2 rounded-md border border-slate-200 text-xs text-slate-800"
              />
            </div>
          )}

          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="ml-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-px scrollbar-none">
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.value;
            const showPendingBadge = tab.value === 'placed' && pendingCount > 0;
            return (
              <button
                key={tab.value}
                onClick={() => {
                  setActiveTab(tab.value);
                  if (tab.value === 'placed') clearNewIncomingAlert();
                }}
                className={`px-3 sm:px-3.5 py-2.5 text-xs font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <span>{tab.label}</span>
                {showPendingBadge && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Main Orders Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {loading && sellerOrders.length === 0 ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-8 w-24 rounded-lg" />
              </div>
            ))}
          </div>
        ) : sellerOrders.length === 0 ? (
          <div className="p-12 text-center">
            <Package size={32} className="mx-auto text-slate-400 mb-2" />
            <h3 className="text-sm font-bold text-slate-900 mb-1">No Orders Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {hasActiveFilters
                ? 'No seller orders match your current search or filter criteria.'
                : 'No customer orders have been placed for your shops yet.'}
            </p>
            {hasActiveFilters && (
              <Button size="sm" variant="outline" className="mt-4" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="px-4 py-3">Order Ref</th>
                  <th className="px-4 py-3">Customer / Outlet</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {sellerOrders.map((so) => {
                  const items = so.items || [];
                  const isPayableReady =
                    so.paymentMethod === 'cod' || so.paymentStatus === 'paid';
                  const isBlockedOnline = !isPayableReady || so.status === 'pending' || so.status === 'payment_failed';
                  const validTransitions = isBlockedOnline ? [] : getValidNextStatuses(so.status);
                  const canAdvance = validTransitions.length > 0;
                  const forwardAction = isBlockedOnline ? null : getQuickForwardAction(so.status);
                  const canReject = !isBlockedOnline && ['pending', 'placed', 'accepted'].includes(so.status);
                  const isRowUpdating = updatingOrderId === so.id;

                  return (
                    <tr key={so.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3.5 align-top">
                        <button
                          onClick={() => setSelectedOrderForDetails(so)}
                          className="font-mono font-bold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer text-left block"
                        >
                          #{so.sellerOrderNumber || so.id.slice(0, 8)}
                        </button>
                        {so.parentOrderNumber && (
                          <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                            Checkout #{so.parentOrderNumber}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-semibold text-slate-800">
                          {so.customerName || 'Customer'}
                          {so.shippingAddressSnapshot?.city && (
                            <span className="font-normal text-slate-400 ml-1">
                              ({so.shippingAddressSnapshot.city})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                          <Store size={11} className="text-slate-400 shrink-0" />
                          <span>{so.shopNameSnapshot || 'Shop'}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap align-top">
                        {formatOrderDate(so.createdAt)}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="max-w-[200px]">
                          <span className="font-semibold text-slate-800 block">
                            {items.length} {items.length === 1 ? 'item' : 'items'}
                          </span>
                          {items.length > 0 && (
                            <span className="text-[11px] text-slate-400 truncate block">
                              {items.map((it) => `${it.productName} (×${it.quantity})`).join(', ')}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-bold text-slate-900 whitespace-nowrap align-top">
                        {formatPaise(so.totalAmount)}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap align-top">
                        <div className="flex flex-col items-start gap-1">
                          <PaymentMethodBadge method={so.paymentMethod} size="sm" />
                          <PaymentStatusBadge
                            status={so.paymentStatus || 'unpaid'}
                            paymentMethod={so.paymentMethod}
                            size="sm"
                          />
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap align-top">
                        <OrderStatusBadge status={so.status} size="sm" />
                        {so.status === 'rejected' && so.rejectionReason && (
                          <span
                            className="text-[10px] text-rose-600 block mt-1 max-w-[160px] truncate"
                            title={so.rejectionReason}
                          >
                            {so.rejectionReason}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap align-top">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedOrderForDetails(so)}
                            icon={<Eye size={13} />}
                            title="View shipping details, items & history"
                          >
                            View
                          </Button>

                          {forwardAction && (
                            <Button
                              size="sm"
                              variant="primary"
                              className={
                                forwardAction.status === 'accepted'
                                  ? '!bg-emerald-600 hover:!bg-emerald-700 active:!bg-emerald-800 !text-white !border-transparent'
                                  : ''
                              }
                              loading={isRowUpdating}
                              disabled={Boolean(updatingOrderId)}
                              onClick={() => void handleQuickTransition(so, forwardAction.status)}
                              icon={<CheckCircle2 size={13} />}
                            >
                              {forwardAction.label}
                            </Button>
                          )}

                          {canReject && (
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={Boolean(updatingOrderId)}
                              onClick={() => setSelectedOrderForReject(so)}
                              icon={<XCircle size={13} />}
                            >
                              Reject
                            </Button>
                          )}

                          {canAdvance && (
                            <button
                              onClick={() => setSelectedOrderForStatus(so)}
                              disabled={Boolean(updatingOrderId)}
                              className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                              title="More status options"
                              aria-label="More status options"
                            >
                              <SlidersHorizontal size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 bg-slate-50/50">
            <span>
              Page <strong className="text-slate-900">{pagination.page}</strong> of{' '}
              <strong className="text-slate-900">{pagination.totalPages}</strong> ({pagination.total}{' '}
              orders)
            </span>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page <= 1 || loading}
                onClick={() => handlePageChange(pagination.page - 1)}
                icon={<ChevronLeft size={14} />}
              >
                Previous
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page >= pagination.totalPages || loading}
                onClick={() => handlePageChange(pagination.page + 1)}
                icon={<ChevronRight size={14} />}
                iconPosition="right"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Detailed Order Inspection Modal (Items Checklist, Customer Shipping Info, History) */}
      <ShopkeeperOrderDetailsModal
        isOpen={Boolean(activeSelectedOrderForDetails)}
        order={activeSelectedOrderForDetails}
        onClose={() => setSelectedOrderForDetails(null)}
        onQuickTransition={handleQuickTransition}
        onOpenRejectModal={(order) => {
          setSelectedOrderForReject(order);
        }}
        isUpdating={Boolean(updatingOrderId)}
      />

      {/* Rejection Reason Modal */}
      <ShopkeeperOrderRejectModal
        isOpen={Boolean(selectedOrderForReject)}
        order={selectedOrderForReject}
        onClose={() => setSelectedOrderForReject(null)}
        onConfirmReject={handleConfirmReject}
        isUpdating={Boolean(updatingOrderId)}
      />

      {/* Manual Status Transition Modal */}
      <ShopkeeperOrderStatusModal
        isOpen={Boolean(selectedOrderForStatus)}
        order={selectedOrderForStatus}
        onClose={() => setSelectedOrderForStatus(null)}
        onConfirm={handleConfirmStatusUpdate}
        isUpdating={Boolean(updatingOrderId)}
      />
    </div>
  );
};

export default ShopkeeperOrdersView;
