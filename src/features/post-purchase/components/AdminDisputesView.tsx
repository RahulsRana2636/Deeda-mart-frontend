'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, RefreshCw, Send, Gavel } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { formatPaise, formatOrderDate } from '@/features/orders/utils/order.utils';
import { postPurchaseApi } from '../services/postPurchaseApi';
import type { DisputeRecord, ReturnRequest } from '../types/postPurchase.types';
import { PostPurchaseStatusBadge } from './PostPurchaseBadges';

export const AdminDisputesView: React.FC = () => {
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [returnsQueue, setReturnsQueue] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'disputes' | 'overrides'>('disputes');
  const [statusFilter, setStatusFilter] = useState('all');

  const [msgDrafts, setMsgDrafts] = useState<Record<string, string>>({});
  const [internalFlags, setInternalFlags] = useState<Record<string, boolean>>({});

  const [resolveTarget, setResolveTarget] = useState<DisputeRecord | null>(null);
  const [outcome, setOutcome] = useState<
    'resolved_customer_favor' | 'resolved_seller_favor' | 'resolved_partial_refund' | 'resolved_replacement' | 'closed'
  >('resolved_customer_favor');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolvedAmount, setResolvedAmount] = useState('');
  const [overrideReturn, setOverrideReturn] = useState(true);
  const [issueRefund, setIssueRefund] = useState(true);
  const [restock, setRestock] = useState(false);

  const [overrideTarget, setOverrideTarget] = useState<ReturnRequest | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dspRes, retRes] = await Promise.all([
        postPurchaseApi.getAdminDisputes({ status: statusFilter, limit: 30 }),
        postPurchaseApi.getAdminReturns({ status: 'rejected,disputed', limit: 30 }),
      ]);
      setDisputes(dspRes.disputes || []);
      setReturnsQueue(retRes.returns || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load admin disputes.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handlePostMessage = async (disputeId: string) => {
    const text = (msgDrafts[disputeId] || '').trim();
    if (!text) return;
    try {
      await postPurchaseApi.addDisputeMessage(disputeId, {
        message: text,
        isInternalAdminNote: Boolean(internalFlags[disputeId]),
      });
      setMsgDrafts((prev) => ({ ...prev, [disputeId]: '' }));
      await loadAll();
      toast.success('Message recorded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add message.');
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveTarget) return;
    if (!resolutionNotes.trim()) {
      toast.error('Resolution notes are mandatory.');
      return;
    }
    setSubmitting(true);
    try {
      await postPurchaseApi.resolveDispute(
        resolveTarget.id,
        {
          outcome,
          resolutionNotes: resolutionNotes.trim(),
          resolvedAmount: resolvedAmount ? Number(resolvedAmount) : undefined,
          overrideReturnDecision: overrideReturn && Boolean(resolveTarget.returnRequestId),
          issueRefund,
          restock,
        },
        `admin-resolve-${resolveTarget.id}-${Date.now()}`,
      );
      toast.success(`Dispute ${resolveTarget.disputeNumber} resolved.`);
      setResolveTarget(null);
      setResolutionNotes('');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to resolve dispute.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOverrideReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTarget || !overrideReason.trim()) {
      toast.error('Override reason is required.');
      return;
    }
    setSubmitting(true);
    try {
      await postPurchaseApi.reviewReturn(overrideTarget.id, {
        decision: 'overridden_approved',
        overrideReason: overrideReason.trim(),
      });
      toast.success(`Overrode return ${overrideTarget.returnNumber} in customer favor.`);
      setOverrideTarget(null);
      setOverrideReason('');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to override return.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Disputes & Decision Overrides"
          description="Review escalated disputes, inspect evidence, override shopkeeper return rejections, and issue dispute refunds."
        />
        <Button size="sm" variant="outline" onClick={() => void loadAll()} icon={<RefreshCw size={14} />}>
          Refresh
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('disputes')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              activeTab === 'disputes'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            Disputes Queue ({disputes.length})
          </button>
          <button
            onClick={() => setActiveTab('overrides')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              activeTab === 'overrides'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            Rejected Returns Eligible for Override ({returnsQueue.length})
          </button>
        </div>

        {activeTab === 'disputes' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="open,under_review,escalated">Active / Open</option>
            <option value="resolved_customer_favor,resolved_partial_refund,resolved_seller_favor,resolved_replacement,closed">
              Resolved / Closed
            </option>
          </select>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
      ) : activeTab === 'overrides' ? (
        returnsQueue.length === 0 ? (
          <EmptyState
            icon={Gavel}
            title="No Rejected Returns Pending Override"
            description="Rejected or disputed return requests eligible for admin override will appear here."
          />
        ) : (
          <div className="space-y-3">
            {returnsQueue.map((ret) => (
              <div key={ret.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-slate-900">{ret.returnNumber}</span>
                    <PostPurchaseStatusBadge status={ret.status} />
                  </div>
                  <p className="text-slate-600">
                    Order #{ret.orderNumber} • {ret.shopName} • Requested: {formatPaise(ret.requestedRefundAmount)}
                  </p>
                  {ret.rejectionReason && (
                    <p className="text-rose-700">
                      <span className="font-semibold">Seller Rejection:</span> {ret.rejectionReason}
                    </p>
                  )}
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    setOverrideTarget(ret);
                    setOverrideReason('');
                  }}
                  icon={<Gavel size={13} />}
                >
                  Override &amp; Approve
                </Button>
              </div>
            ))}
          </div>
        )
      ) : disputes.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No Disputes Found"
          description="Customer disputes requiring admin intervention will appear here."
        />
      ) : (
        <div className="space-y-4">
          {disputes.map((dsp) => (
            <div key={dsp.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-sm text-slate-900">{dsp.disputeNumber}</span>
                    <PostPurchaseStatusBadge status={dsp.status} />
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] capitalize">
                      {dsp.category.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">{dsp.title}</h3>
                  <p className="text-xs text-slate-500">
                    Order #{dsp.orderNumber} • Customer: {dsp.customerName || dsp.customerId} • Claimed:{' '}
                    {formatPaise(dsp.claimedAmount)} • {formatOrderDate(dsp.createdAt)}
                  </p>
                </div>

                {!dsp.status.startsWith('resolved') && dsp.status !== 'closed' && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setResolveTarget(dsp);
                      setResolvedAmount(dsp.claimedAmount > 0 ? String(dsp.claimedAmount) : '');
                      setOverrideReturn(Boolean(dsp.returnRequestId));
                      setIssueRefund(dsp.claimedAmount > 0);
                      setOutcome('resolved_customer_favor');
                      setResolutionNotes('');
                    }}
                    icon={<Gavel size={13} />}
                  >
                    Review &amp; Resolve
                  </Button>
                )}
              </div>

              {dsp.evidence.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {dsp.evidence.map((ev) => (
                    <a key={ev.id} href={ev.imageUrl} target="_blank" rel="noreferrer" className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ev.imageUrl} alt="Evidence" className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              )}

              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-2">
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {dsp.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg p-2.5 border text-xs ${
                        m.isInternalAdminNote
                          ? 'bg-amber-50 border-amber-200'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-0.5">
                        <span className="font-semibold capitalize">
                          {m.senderRole} {m.isInternalAdminNote ? '(Internal Note)' : ''}
                        </span>
                        <span>{formatOrderDate(m.createdAt)}</span>
                      </div>
                      <p className="text-slate-800">{m.message}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={msgDrafts[dsp.id] || ''}
                    onChange={(e) => setMsgDrafts((prev) => ({ ...prev, [dsp.id]: e.target.value }))}
                    placeholder="Reply to customer/seller or add internal audit note..."
                    className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(internalFlags[dsp.id])}
                      onChange={(e) => setInternalFlags((prev) => ({ ...prev, [dsp.id]: e.target.checked }))}
                    />
                    <span>Internal note</span>
                  </label>
                  <Button size="sm" onClick={() => void handlePostMessage(dsp.id)} icon={<Send size={13} />}>
                    Post
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resolve Dispute Modal */}
      {resolveTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setResolveTarget(null)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
          <form onSubmit={handleResolveSubmit} className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Resolve {resolveTarget.disputeNumber}</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Outcome</label>
              <select
                value={outcome}
                onChange={(e) =>
                  setOutcome(
                    e.target.value as
                      | 'resolved_customer_favor'
                      | 'resolved_seller_favor'
                      | 'resolved_partial_refund'
                      | 'resolved_replacement'
                      | 'closed',
                  )
                }
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs bg-white text-slate-900"
              >
                <option value="resolved_customer_favor">Resolved in Customer Favor</option>
                <option value="resolved_partial_refund">Resolved with Partial Refund</option>
                <option value="resolved_replacement">Resolved with Replacement</option>
                <option value="resolved_seller_favor">Resolved in Seller Favor (Uphold)</option>
                <option value="closed">Close Dispute</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Refund / Resolution Amount (INR)</label>
              <input
                type="number"
                min={0}
                step="1"
                value={resolvedAmount}
                onChange={(e) => setResolvedAmount(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div className="space-y-1.5 text-xs text-slate-700">
              {resolveTarget.returnRequestId && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={overrideReturn} onChange={(e) => setOverrideReturn(e.target.checked)} />
                  <span>Override seller return rejection</span>
                </label>
              )}
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={issueRefund} onChange={(e) => setIssueRefund(e.target.checked)} />
                <span>Issue refund automatically within captured limit</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} />
                <span>Restore inventory stock</span>
              </label>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Resolution Notes *</label>
              <textarea
                rows={3}
                required
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Document final decision and evidence rationale..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setResolveTarget(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={submitting}>Confirm Resolution</Button>
            </div>
          </form>
        </div>
      )}

      {/* Standalone Return Override Modal */}
      {overrideTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setOverrideTarget(null)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
          <form onSubmit={handleOverrideReturn} className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Override Return {overrideTarget.returnNumber}</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Override Reason *</label>
              <textarea
                rows={3}
                required
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Explain why seller rejection is being overridden..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOverrideTarget(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={submitting}>Approve Override</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
