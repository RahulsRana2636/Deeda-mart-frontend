'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Receipt, AlertTriangle, History, RefreshCw, Download, RotateCw, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import { formatPaise, formatOrderDate } from '@/features/orders/utils/order.utils';
import { postPurchaseApi } from '../services/postPurchaseApi';
import type { RefundAuditLog, RefundRecord } from '../types/postPurchase.types';
import { PostPurchaseStatusBadge } from './PostPurchaseBadges';

export const AdminRefundsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'transactions' | 'exceptions' | 'audit'>('transactions');
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<RefundAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [manualTarget, setManualTarget] = useState<RefundRecord | null>(null);
  const [manualUtr, setManualUtr] = useState('');
  const [manualNotes, setManualNotes] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, aRes] = await Promise.all([
        postPurchaseApi.getAdminRefunds({
          status: activeTab === 'exceptions' ? 'exception,failed,processing,pending' : 'all',
          limit: 50,
        }),
        postPurchaseApi.getRefundAuditLogs({ limit: 50 }),
      ]);
      setRefunds(rRes.refunds || []);
      setAuditLogs(aRes.logs || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load refund records.');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRetry = async (refund: RefundRecord) => {
    setBusyId(refund.id);
    try {
      await postPurchaseApi.retryRefundException(refund.id, 'Retried from Admin Exception Console');
      toast.success(`Refund ${refund.refundNumber} synced/retried.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gateway retry failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncGateway = async (refund: RefundRecord) => {
    setBusyId(refund.id);
    try {
      const updated = await postPurchaseApi.syncGatewayRefundStatus(
        refund.id,
        'Gateway status synced from Admin Refund Console',
      );
      if (updated.status === 'succeeded') {
        toast.success(`Refund ${refund.refundNumber} confirmed settled; order status updated.`);
      } else {
        toast.info(`Gateway status for ${refund.refundNumber}: ${updated.status}.`);
      }
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gateway sync failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTarget || !manualUtr.trim()) {
      toast.error('Payout UTR / reference is required.');
      return;
    }
    setBusyId(manualTarget.id);
    try {
      await postPurchaseApi.resolveManualRefund(manualTarget.id, {
        manualPayoutReference: manualUtr.trim(),
        notes: manualNotes.trim() || undefined,
      });
      toast.success(`Manual payout recorded for ${manualTarget.refundNumber}.`);
      setManualTarget(null);
      setManualUtr('');
      setManualNotes('');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record manual settlement.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    if (refunds.length === 0) return;
    const header = [
      'RefundNumber',
      'OrderNumber',
      'Status',
      'Type',
      'Channel',
      'ApprovedAmount',
      'CommissionReversed',
      'SellerDebit',
      'GatewayRefundId',
      'ManualUTR',
      'CreatedAt',
    ].join(',');
    const rows = refunds.map((r) =>
      [
        r.refundNumber,
        r.orderNumber || r.orderId,
        r.status,
        r.refundType,
        r.refundChannel,
        r.approvedAmount,
        r.commissionReversedAmount,
        r.sellerDebitAmount,
        r.gatewayRefundId || '',
        r.manualPayoutReference || '',
        r.createdAt,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deedamart-refund-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Refund Ledger, Exceptions & Audit"
          description="Track all refund transactions, reconcile gateway/COD exceptions, and audit immutable history."
        />
        <div className="flex gap-2">
          {activeTab !== 'audit' && !loading && refunds.length > 0 && (
            <Button size="sm" variant="outline" onClick={handleExportCsv} icon={<Download size={14} />}>
              Export CSV
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => void loadData()} icon={<RefreshCw size={14} />}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'transactions', label: 'Refund Transactions', icon: Receipt },
          { key: 'exceptions', label: 'Exceptions & Pending Payouts', icon: AlertTriangle },
          { key: 'audit', label: 'Audit History', icon: History },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as 'transactions' | 'exceptions' | 'audit')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              activeTab === tab.key
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <tab.icon size={13} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : activeTab === 'audit' ? (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                  <th className="px-4 py-2.5 font-semibold">Refund</th>
                  <th className="px-4 py-2.5 font-semibold">Order</th>
                  <th className="px-4 py-2.5 font-semibold">Action</th>
                  <th className="px-4 py-2.5 font-semibold">Transition</th>
                  <th className="px-4 py-2.5 font-semibold">Amount</th>
                  <th className="px-4 py-2.5 font-semibold">Actor</th>
                  <th className="px-4 py-2.5 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-xs text-slate-500">
                      No refund audit history found.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{formatOrderDate(log.createdAt)}</td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">{log.refundNumber || log.refundId}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">{log.orderNumber || log.orderId}</td>
                      <td className="px-4 py-2.5 capitalize font-medium">{log.action.replace(/_/g, ' ')}</td>
                      <td className="px-4 py-2.5">
                        {log.previousStatus ? `${log.previousStatus} → ` : ''}
                        <span className="font-semibold">{log.newStatus}</span>
                      </td>
                      <td className="px-4 py-2.5 font-bold">{formatPaise(log.amount)}</td>
                      <td className="px-4 py-2.5 capitalize">{log.actorRole}</td>
                      <td className="px-4 py-2.5 text-slate-600">{log.notes || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Refund #</th>
                  <th className="px-4 py-2.5 font-semibold">Order #</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Channel</th>
                  <th className="px-4 py-2.5 font-semibold">Amount</th>
                  <th className="px-4 py-2.5 font-semibold">Comm. Reversed</th>
                  <th className="px-4 py-2.5 font-semibold">Gateway / UTR Ref</th>
                  <th className="px-4 py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {refunds.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-xs text-slate-500">
                      {activeTab === 'exceptions'
                        ? 'No refund exceptions or pending manual payouts.'
                        : 'No refund transactions found.'}
                    </td>
                  </tr>
                ) : (
                  refunds.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-900">{r.refundNumber}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">{r.orderNumber || r.orderId}</td>
                      <td className="px-4 py-2.5">
                        <PostPurchaseStatusBadge status={r.status} />
                        {r.failureMessage && <p className="text-[10px] text-rose-600 mt-0.5">{r.failureMessage}</p>}
                      </td>
                      <td className="px-4 py-2.5 capitalize">{r.refundChannel.replace(/_/g, ' ')}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-900">{formatPaise(r.approvedAmount)}</td>
                      <td className="px-4 py-2.5 text-emerald-700">{formatPaise(r.commissionReversedAmount)}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{r.gatewayRefundId || r.manualPayoutReference || '—'}</td>
                      <td className="px-4 py-2.5">
                        {r.status !== 'succeeded' && (
                          <div className="flex flex-wrap gap-1.5">
                            {r.refundChannel === 'razorpay_original' && r.status === 'pending' && r.gatewayRefundId && (
                              <Button
                                size="sm"
                                variant="outline"
                                loading={busyId === r.id}
                                onClick={() => void handleSyncGateway(r)}
                                icon={<RefreshCw size={12} />}
                              >
                                Sync Gateway
                              </Button>
                            )}
                            {r.refundChannel === 'razorpay_original' && r.status !== 'pending' && (
                              <Button
                                size="sm"
                                variant="outline"
                                loading={busyId === r.id}
                                onClick={() => void handleRetry(r)}
                                icon={<RotateCw size={12} />}
                              >
                                Retry
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setManualTarget(r);
                                setManualUtr('');
                                setManualNotes('');
                              }}
                              icon={<CheckCircle2 size={12} />}
                            >
                              Manual UTR
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual UTR Settlement Modal */}
      {manualTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setManualTarget(null)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
          <form onSubmit={handleManualSubmit} className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Manual Settlement • {manualTarget.refundNumber}</h3>
            <p className="text-xs text-slate-600">Amount: {formatPaise(manualTarget.approvedAmount)}</p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">UTR / Bank Reference *</label>
              <input
                type="text"
                required
                value={manualUtr}
                onChange={(e) => setManualUtr(e.target.value)}
                placeholder="e.g. UTR423901283912"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Audit Notes</label>
              <textarea
                rows={2}
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder="Payout verification notes..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setManualTarget(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={busyId === manualTarget.id}>Mark Settled</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
