'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  Webhook,
  Eye,
  RotateCw,
  RefreshCw,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type {
  AdminPaymentDetailPayload,
  AdminPaymentItem,
  AdminPaymentMetrics,
  AdminWebhookEvent,
} from '@/features/admin/types/adminMarketplace.types';
import { formatPrice, formatOrderDate } from '@/features/orders/utils/order.utils';

export const AdminPaymentsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'payments' | 'webhooks'>('payments');
  const [metrics, setMetrics] = useState<AdminPaymentMetrics | null>(null);

  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [payStatus, setPayStatus] = useState('all');
  const [paySearch, setPaySearch] = useState('');
  const [payPage, setPayPage] = useState(1);
  const [payTotal, setPayTotal] = useState(0);
  const [payTotalPages, setPayTotalPages] = useState(1);

  const [webhooks, setWebhooks] = useState<AdminWebhookEvent[]>([]);
  const [whStatus, setWhStatus] = useState('all');
  const [whPage, setWhPage] = useState(1);
  const [whTotal, setWhTotal] = useState(0);
  const [whTotalPages, setWhTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [retryingWhId, setRetryingWhId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminPaymentDetailPayload | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const mRes = await adminMarketplaceApi.getPaymentMetrics();
      setMetrics(mRes);

      if (activeTab === 'payments') {
        const pRes = await adminMarketplaceApi.listPayments({
          page: payPage,
          limit: 20,
          status: payStatus !== 'all' ? payStatus : undefined,
          search: paySearch.trim() || undefined,
        });
        setPayments(pRes.items || []);
        setPayTotal(pRes.total || 0);
        setPayTotalPages(pRes.totalPages || 1);
      } else {
        const wRes = await adminMarketplaceApi.listPaymentWebhooks({
          page: whPage,
          limit: 20,
          status: whStatus !== 'all' ? whStatus : undefined,
        });
        setWebhooks(wRes.items || []);
        setWhTotal(wRes.total || 0);
        setWhTotalPages(wRes.totalPages || 1);
      }
    } catch {
      toast.error('Failed to load payment monitoring data.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, payPage, payStatus, paySearch, whPage, whStatus]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleInspectPayment = async (paymentId: string) => {
    try {
      const res = await adminMarketplaceApi.getPaymentDetail(paymentId);
      setDetail(res);
    } catch {
      toast.error('Failed to load payment diagnostics.');
    }
  };

  const handleRetryWebhook = async (eventId: string) => {
    setRetryingWhId(eventId);
    try {
      await adminMarketplaceApi.retryPaymentWebhook(eventId);
      toast.success('Webhook event queued for retry.');
      await loadData();
    } catch {
      toast.error('Failed to retry webhook event.');
    } finally {
      setRetryingWhId(null);
    }
  };

  const statusBadgeVariant = (st: string): 'success' | 'danger' | 'warning' | 'info' | 'default' => {
    if (['paid', 'processed', 'succeeded'].includes(st)) return 'success';
    if (['failed', 'cancelled'].includes(st)) return 'danger';
    if (['pending', 'processing', 'authorized', 'received'].includes(st)) return 'warning';
    return 'info';
  };

  const paymentColumns: Column<AdminPaymentItem>[] = [
    {
      key: 'orderNumber',
      header: 'Order / Customer',
      render: (item) => (
        <div>
          <p className="font-bold text-slate-900 font-mono">
            {item.orderNumber ? `#${item.orderNumber}` : item.orderId.slice(0, 8)}
          </p>
          <p className="text-[11px] text-slate-500">{item.customerName || 'Customer'}</p>
        </div>
      ),
    },
    {
      key: 'gateway',
      header: 'Gateway & Method',
      render: (item) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-800 uppercase">
            {item.gateway} · {item.paymentMethod}
          </p>
          <p className="text-[10px] font-mono text-slate-400">
            {item.gatewayPaymentId || item.gatewayOrderId || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (item) => <span className="font-bold text-slate-900">{formatPrice(item.amount)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => (
        <div>
          <Badge variant={statusBadgeVariant(item.status)} size="sm" dot>
            {item.status.toUpperCase()}
          </Badge>
          {item.failureReason && item.status === 'failed' && (
            <p className="text-[10px] text-rose-600 mt-0.5 truncate max-w-[180px]" title={item.failureReason}>
              {item.failureReason}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (item) => <span className="text-[11px] text-slate-500">{formatOrderDate(item.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Inspect',
      align: 'right',
      render: (item) => (
        <button
          onClick={() => void handleInspectPayment(item.id)}
          className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer"
          title="View attempts, transactions & webhooks"
        >
          <Eye size={14} />
        </button>
      ),
    },
  ];

  const webhookColumns: Column<AdminWebhookEvent>[] = [
    {
      key: 'eventType',
      header: 'Webhook Event',
      render: (item) => (
        <div>
          <p className="font-semibold text-slate-900">{item.eventType}</p>
          <p className="text-[10px] font-mono text-slate-400">{item.gatewayEventId}</p>
        </div>
      ),
    },
    {
      key: 'signatureVerified',
      header: 'HMAC Verified',
      render: (item) => (
        <Badge variant={item.signatureVerified ? 'success' : 'danger'} size="sm">
          {item.signatureVerified ? 'Verified' : 'Unverified'}
        </Badge>
      ),
    },
    {
      key: 'processingStatus',
      header: 'Processing Status',
      render: (item) => (
        <div>
          <Badge variant={statusBadgeVariant(item.processingStatus)} size="sm" dot>
            {item.processingStatus.toUpperCase()}
          </Badge>
          {item.errorMessage && (
            <p className="text-[10px] text-rose-600 mt-0.5 truncate max-w-[200px]" title={item.errorMessage}>
              {item.errorMessage}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'receivedAt',
      header: 'Received',
      render: (item) => <span className="text-[11px] text-slate-500">{formatOrderDate(item.receivedAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Retry',
      align: 'right',
      render: (item) =>
        item.processingStatus === 'failed' ? (
          <Button
            size="sm"
            variant="outline"
            loading={retryingWhId === item.id}
            onClick={() => void handleRetryWebhook(item.id)}
            icon={<RotateCw size={12} />}
          >
            Retry
          </Button>
        ) : (
          <span className="text-[11px] text-slate-400">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Monitoring & Gateway Health"
        description="Track captured payments, failed attempts, gateway errors, and idempotent webhook ingestion."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Payment Monitoring' },
        ]}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadData()}
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Paid Volume"
          value={formatPrice(metrics?.paidAmount ?? 0)}
          icon={CheckCircle2}
          badge={`${metrics?.paidCount ?? 0} txns`}
        />
        <StatsCard
          title="Failed Payments"
          value={metrics?.failedCount ?? 0}
          icon={XCircle}
          badge={`${metrics?.failureRatePercent ?? 0}%`}
          description={`Failed value: ${formatPrice(metrics?.failedAmount ?? 0)}`}
        />
        <StatsCard
          title="Pending / Processing"
          value={metrics?.pendingCount ?? 0}
          icon={Clock}
          description="Awaiting settlement or capture"
        />
        <StatsCard
          title="Prepaid vs COD"
          value={`${metrics?.onlineCount ?? 0} / ${metrics?.codCount ?? 0}`}
          icon={CreditCard}
          description="Online vs Cash on Delivery"
        />
        <StatsCard
          title="Failed Webhooks"
          value={metrics?.failedWebhooksCount ?? 0}
          icon={Webhook}
          description="Gateway events requiring review"
        />
      </div>

      {metrics && metrics.topFailureReasons.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2.5">
            Top Payment Failure Codes / Reasons
          </h3>
          <div className="flex flex-wrap gap-2">
            {metrics.topFailureReasons.map((fr) => (
              <div
                key={fr.reason}
                className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2"
              >
                <span className="font-mono font-semibold">{fr.reason}</span>
                <Badge variant="danger" size="sm">{fr.count}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            activeTab === 'payments' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Payments & Attempts
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('webhooks')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            activeTab === 'webhooks' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Gateway Webhooks ({metrics?.failedWebhooksCount ?? 0} failed)
        </button>
      </div>

      {activeTab === 'payments' ? (
        <DataTable<AdminPaymentItem>
          columns={paymentColumns}
          data={payments}
          loading={loading}
          searchPlaceholder="Search by Razorpay order ID or payment ID..."
          searchValue={paySearch}
          onSearchChange={(v) => {
            setPaySearch(v);
            setPayPage(1);
          }}
          filters={
            <select
              value={payStatus}
              onChange={(e) => {
                setPayStatus(e.target.value);
                setPayPage(1);
              }}
              className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="failed">Failed Only</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="refunded">Refunded</option>
            </select>
          }
          pagination={{
            currentPage: payPage,
            totalPages: payTotalPages,
            totalItems: payTotal,
            limit: 20,
            onPageChange: setPayPage,
          }}
        />
      ) : (
        <DataTable<AdminWebhookEvent>
          columns={webhookColumns}
          data={webhooks}
          loading={loading}
          filters={
            <select
              value={whStatus}
              onChange={(e) => {
                setWhStatus(e.target.value);
                setWhPage(1);
              }}
              className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 font-medium"
            >
              <option value="all">All Webhook Statuses</option>
              <option value="failed">Failed</option>
              <option value="processed">Processed</option>
              <option value="ignored">Ignored</option>
              <option value="received">Received</option>
            </select>
          }
          pagination={{
            currentPage: whPage,
            totalPages: whTotalPages,
            totalItems: whTotal,
            limit: 20,
            onPageChange: setWhPage,
          }}
        />
      )}

      {detail && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Payment Diagnostics — {detail.payment?.order?.order_number ? `#${detail.payment.order.order_number}` : detail.payment?.id?.slice(0, 8)}
                </h3>
                <p className="text-xs text-slate-500">
                  Amount: {formatPrice(detail.payment?.amount)} · Status: {detail.payment?.status}
                </p>
              </div>
              <button onClick={() => setDetail(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              <div>
                <h4 className="font-bold text-slate-900 mb-2">Gateway Attempts ({detail.attempts.length})</h4>
                {detail.attempts.length === 0 ? (
                  <p className="text-slate-500">No gateway attempts recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {detail.attempts.map((a) => (
                      <div key={a.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
                        <div>
                          <p className="font-semibold text-slate-800">
                            Attempt #{a.attempt_number} — {a.status}
                          </p>
                          {(a.failure_code || a.failure_message) && (
                            <p className="text-rose-600 mt-0.5">{a.failure_code}: {a.failure_message}</p>
                          )}
                        </div>
                        <span className="text-slate-400">{formatOrderDate(a.created_at)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-2">Immutable Ledger Transactions ({detail.transactions.length})</h4>
                {detail.transactions.length === 0 ? (
                  <p className="text-slate-500">No ledger transactions recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {detail.transactions.map((t) => (
                      <div key={t.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
                        <div>
                          <p className="font-semibold text-slate-800 uppercase">{t.type} — {t.status}</p>
                          <p className="text-slate-500 font-mono text-[11px]">{t.gateway_transaction_id || '—'}</p>
                        </div>
                        <span className="font-bold text-slate-900">{formatPrice(t.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPaymentsView;
