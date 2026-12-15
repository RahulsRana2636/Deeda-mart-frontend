'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Package,
  Eye,
  RefreshCw,
  Download,
  ShieldAlert,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  PaymentMethodBadge,
} from '@/features/orders/components/OrderStatusBadge';
import ShopkeeperOrdersView from '@/features/shopkeeper/orders/components/ShopkeeperOrdersView';
import { getApiErrorMessage } from '@/lib/api-client';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type { AdminOrderHistoryItem } from '@/features/admin/types/adminMarketplace.types';
import type { Order } from '@/features/orders/types/order.types';
import { formatPrice, formatOrderDate } from '@/features/orders/utils/order.utils';
import { downloadCsvFile } from '@/features/finance/services/financeApi';

const ORDER_STATUSES = [
  'all',
  'pending_payment',
  'placed',
  'processing',
  'partially_shipped',
  'shipped',
  'partially_delivered',
  'delivered',
  'cancelled',
  'partially_cancelled',
];

export const AdminOrdersView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'marketplace' | 'packages'>('marketplace');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [detailHistory, setDetailHistory] = useState<AdminOrderHistoryItem[]>([]);
  const [overrideTarget, setOverrideTarget] = useState<Order | null>(null);
  const [overrideStatus, setOverrideStatus] = useState('cancelled');
  const [overrideReason, setOverrideReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = useCallback(async () => {
    if (activeTab !== 'marketplace') return;
    setLoading(true);
    try {
      const res = await adminMarketplaceApi.listParentOrders({
        page,
        limit,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        paymentStatus: paymentStatusFilter !== 'all' ? paymentStatusFilter : undefined,
        search: search.trim() || undefined,
      });
      setOrders(res.orders || []);
      setTotal(res.pagination?.total || 0);
      setTotalPages(res.pagination?.totalPages || 1);
    } catch {
      toast.error('Failed to load marketplace orders.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, limit, statusFilter, paymentStatusFilter, search]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleInspect = async (order: Order) => {
    try {
      const res = await adminMarketplaceApi.getOrderDetail(order.orderId);
      setDetailOrder(res.order);
      setDetailHistory(res.history || []);
    } catch {
      setDetailOrder(order);
      setDetailHistory([]);
    }
  };

  const handleOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTarget || !overrideReason.trim()) {
      toast.error('Reason is mandatory for admin order overrides.');
      return;
    }
    setSubmitting(true);
    try {
      await adminMarketplaceApi.overrideOrderStatus(
        overrideTarget.orderId,
        overrideStatus,
        overrideReason.trim(),
      );
      toast.success(`Order #${overrideTarget.orderNumber} updated to ${overrideStatus}.`);
      setOverrideTarget(null);
      setOverrideReason('');
      await loadOrders();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to override order status.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    if (orders.length === 0) {
      toast.info('No orders to export.');
      return;
    }
    const headers = [
      'Order Number',
      'Customer',
      'Status',
      'Payment Status',
      'Payment Method',
      'Subtotal',
      'Discount',
      'Shipping',
      'Tax',
      'Grand Total',
      'Created At',
    ];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.customerName,
      o.status,
      o.paymentStatus,
      o.paymentMethod || 'online',
      o.subtotal,
      o.discountTotal,
      o.shippingTotal,
      o.taxTotal,
      o.grandTotal,
      o.createdAt,
    ]);
    downloadCsvFile(`deeda-mart-orders-p${page}.csv`, headers, rows);
  };

  const columns: Column<Order>[] = [
    {
      key: 'orderNumber',
      header: 'Order',
      render: (item) => (
        <div>
          <p className="font-bold text-slate-900 font-mono">#{item.orderNumber}</p>
          <p className="text-[11px] text-slate-500">{formatOrderDate(item.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (item) => (
        <div>
          <p className="font-medium text-slate-800">{item.customerName}</p>
          {item.customerPhone && <p className="text-[11px] text-slate-500">{item.customerPhone}</p>}
        </div>
      ),
    },
    {
      key: 'packages',
      header: 'Vendor Packages',
      render: (item) => (
        <span className="text-xs text-slate-700 font-medium">
          {(item.sellerOrders || []).length} package(s)
        </span>
      ),
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (item) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <PaymentStatusBadge status={item.paymentStatus} />
          <PaymentMethodBadge method={item.paymentMethod} />
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Order Status',
      render: (item) => <OrderStatusBadge status={item.status} />,
    },
    {
      key: 'grandTotal',
      header: 'Grand Total',
      render: (item) => (
        <div>
          <p className="font-bold text-slate-900">{formatPrice(item.grandTotal)}</p>
          {item.discountTotal > 0 && (
            <p className="text-[10px] text-emerald-600">-{formatPrice(item.discountTotal)} disc</p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => void handleInspect(item)}
            className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer"
            title="Inspect full order"
          >
            <Eye size={14} />
          </button>
          <button
            onClick={() => {
              setOverrideTarget(item);
              setOverrideStatus(item.status === 'cancelled' ? 'placed' : 'cancelled');
              setOverrideReason('');
            }}
            className="p-1.5 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
            title="Admin status override / force cancel"
          >
            <ShieldAlert size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {activeTab === 'marketplace' && (
        <PageHeader
          title="Marketplace Order Management"
          description="Monitor parent customer checkout orders, multi-vendor fulfillment splits, and administrative overrides."
          breadcrumbs={[
            { label: 'Console', href: '/admin' },
            { label: 'Orders' },
          ]}
          actions={
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleExportCsv} icon={<Download size={14} />}>
                Export CSV
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => void loadOrders()}
                icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
              >
                Refresh
              </Button>
            </div>
          }
        />
      )}

      <div className="flex gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('marketplace')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            activeTab === 'marketplace'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Parent Checkout Orders
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('packages')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            activeTab === 'packages'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Seller Fulfillment Packages
        </button>
      </div>

      {activeTab === 'packages' ? (
        <ShopkeeperOrdersView isAdmin />
      ) : (
        <DataTable<Order>
          columns={columns}
          data={orders}
          loading={loading}
          searchPlaceholder="Search by order number, customer name, or phone..."
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          filters={
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 font-medium"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === 'all' ? 'All Order Statuses' : s.replace(/_/g, ' ').toUpperCase()}
                  </option>
                ))}
              </select>
              <select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 font-medium"
              >
                <option value="all">All Payment Statuses</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
                <option value="partially_refunded">Partially Refunded</option>
              </select>
            </div>
          }
          pagination={{
            currentPage: page,
            totalPages,
            totalItems: total,
            limit,
            onPageChange: setPage,
            onLimitChange: (l) => {
              setLimit(l);
              setPage(1);
            },
          }}
        />
      )}

      {/* Order Detail Modal */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Package size={18} className="text-indigo-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Order #{detailOrder.orderNumber}</h3>
                  <p className="text-xs text-slate-500">
                    {detailOrder.customerName} · {formatOrderDate(detailOrder.createdAt)}
                  </p>
                </div>
              </div>
              <button onClick={() => setDetailOrder(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[10px] text-slate-500 uppercase">Subtotal</p>
                  <p className="font-bold text-slate-900">{formatPrice(detailOrder.subtotal)}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[10px] text-slate-500 uppercase">Discounts</p>
                  <p className="font-bold text-emerald-700">-{formatPrice(detailOrder.discountTotal)}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[10px] text-slate-500 uppercase">Shipping & Tax</p>
                  <p className="font-bold text-slate-900">{formatPrice(detailOrder.shippingTotal + detailOrder.taxTotal)}</p>
                </div>
                <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200">
                  <p className="text-[10px] text-indigo-700 uppercase font-semibold">Grand Total</p>
                  <p className="font-bold text-indigo-900">{formatPrice(detailOrder.grandTotal)}</p>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-2">
                  Seller Sub-Orders ({(detailOrder.sellerOrders || []).length})
                </h4>
                <div className="space-y-2.5">
                  {(detailOrder.sellerOrders || []).map((so) => (
                    <div key={so.id} className="p-3 rounded-lg border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-900">{so.shopNameSnapshot}</span>
                          <span className="text-slate-400 ml-2 font-mono">#{so.sellerOrderNumber}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <OrderStatusBadge status={so.status} />
                          <span className="font-bold text-slate-900">{formatPrice(so.totalAmount)}</span>
                        </div>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {(so.items || []).map((it) => (
                          <div key={it.id} className="py-1.5 flex justify-between text-slate-600">
                            <span>{it.productName} × {it.quantity}</span>
                            <span className="font-medium text-slate-800">{formatPrice(it.lineTotal)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {detailHistory.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-2">Status Audit Trail</h4>
                  <div className="space-y-1.5">
                    {detailHistory.map((h) => (
                      <div key={h.id} className="p-2 rounded bg-slate-50 border border-slate-200 flex justify-between">
                        <span>
                          <strong>{h.previousStatus || 'init'} → {h.newStatus}</strong>
                          {h.reason ? ` — ${h.reason}` : ''}
                        </span>
                        <span className="text-slate-400">{formatOrderDate(h.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Override Modal */}
      {overrideTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleOverrideSubmit} className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-slate-900">
              Admin Override — Order #{overrideTarget.orderNumber}
            </h3>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Target Status</label>
              <select
                value={overrideStatus}
                onChange={(e) => setOverrideStatus(e.target.value)}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white"
              >
                {ORDER_STATUSES.filter((s) => s !== 'all').map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ').toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Mandatory Audit Reason *</label>
              <textarea
                rows={3}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Explain why admin intervention is required..."
                className="w-full p-2.5 border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOverrideTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                Apply Override
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersView;
