'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { ShieldAlert, RefreshCw, Send, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { formatPaise, formatOrderDate } from '@/features/orders/utils/order.utils';
import { postPurchaseApi } from '../services/postPurchaseApi';
import type { DisputeRecord } from '../types/postPurchase.types';
import { PostPurchaseStatusBadge } from './PostPurchaseBadges';

export const CustomerDisputesView: React.FC = () => {
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);

  const loadDisputes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await postPurchaseApi.getMyDisputes({ limit: 25 });
      setDisputes(res.disputes || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load disputes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDisputes();
  }, [loadDisputes]);

  const handleReply = async (disputeId: string) => {
    const msg = (replyDrafts[disputeId] || '').trim();
    if (!msg) return;
    setSendingId(disputeId);
    try {
      await postPurchaseApi.addDisputeMessage(disputeId, { message: msg });
      setReplyDrafts((prev) => ({ ...prev, [disputeId]: '' }));
      await loadDisputes();
      toast.success('Reply added.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send reply.');
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={() => void loadDisputes()} icon={<RefreshCw size={14} />}>
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-36 rounded-xl" />
        </div>
      ) : disputes.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No Disputes Raised"
          description="If a return is wrongly rejected or a refund is missing, you can raise a dispute from your order details page."
          actionLabel="View My Orders"
          onAction={() => { window.location.href = '/my-orders'; }}
        />
      ) : (
        <div className="space-y-4">
          {disputes.map((dsp) => (
            <div key={dsp.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono font-bold text-sm text-slate-900">{dsp.disputeNumber}</span>
                    <PostPurchaseStatusBadge status={dsp.status} />
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 capitalize">
                      {dsp.category.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">{dsp.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <Link href={`/orders/${dsp.orderId}`} className="text-indigo-600 font-semibold hover:underline inline-flex items-center gap-1">
                      Order #{dsp.orderNumber || dsp.orderId}
                      <ExternalLink size={11} />
                    </Link>
                    {dsp.claimedAmount > 0 && ` • Claimed: ${formatPaise(dsp.claimedAmount)}`}
                    {` • Opened ${formatOrderDate(dsp.createdAt)}`}
                  </p>
                </div>
              </div>

              {dsp.resolutionNotes && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                  <p className="font-bold">Admin Resolution:</p>
                  <p>{dsp.resolutionNotes}</p>
                  {dsp.resolvedAmount !== null && dsp.resolvedAmount !== undefined && (
                    <p className="font-semibold mt-1">Resolved Amount: {formatPaise(dsp.resolvedAmount)}</p>
                  )}
                </div>
              )}

              {dsp.evidence.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {dsp.evidence.map((ev) => (
                    <a key={ev.id} href={ev.imageUrl} target="_blank" rel="noreferrer" className="block w-14 h-14 rounded-lg overflow-hidden border border-slate-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ev.imageUrl} alt="Dispute evidence" className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              )}

              <div className="space-y-2 bg-slate-50 rounded-xl p-3 border border-slate-200">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Conversation</p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {dsp.messages.map((m) => (
                    <div key={m.id} className="rounded-lg bg-white p-2.5 border border-slate-200 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                        <span className="font-semibold capitalize text-slate-700">{m.senderRole}</span>
                        <span>{formatOrderDate(m.createdAt)}</span>
                      </div>
                      <p className="text-slate-800">{m.message}</p>
                    </div>
                  ))}
                </div>

                {!dsp.status.startsWith('resolved') && dsp.status !== 'closed' && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[dsp.id] || ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [dsp.id]: e.target.value }))}
                      placeholder="Add a reply or update for Admin review..."
                      className="flex-1 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                    />
                    <Button
                      size="sm"
                      loading={sendingId === dsp.id}
                      onClick={() => void handleReply(dsp.id)}
                      icon={<Send size={13} />}
                    >
                      Send
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
