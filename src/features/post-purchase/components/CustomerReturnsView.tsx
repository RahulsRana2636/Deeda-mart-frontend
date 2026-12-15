'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { RotateCcw, RefreshCw, ShieldAlert, XCircle, ExternalLink, Clock } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { formatPaise, formatOrderDate } from '@/features/orders/utils/order.utils';
import { postPurchaseApi } from '../services/postPurchaseApi';
import type { ReturnRequest } from '../types/postPurchase.types';
import { PostPurchaseStatusBadge } from './PostPurchaseBadges';
import { RaiseDisputeModal } from './CustomerPostPurchaseModals';

export const CustomerReturnsView: React.FC = () => {
  const [returnsList, setReturnsList] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [disputeTarget, setDisputeTarget] = useState<ReturnRequest | null>(null);

  const loadReturns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await postPurchaseApi.getMyReturns({ status: statusFilter, limit: 25 });
      setReturnsList(res.returns || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load return requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  const handleWithdraw = async (ret: ReturnRequest) => {
    setWithdrawingId(ret.id);
    try {
      await postPurchaseApi.processReturnStep(ret.id, {
        action: 'cancel_by_customer',
        notes: 'Withdrawn by customer',
      });
      toast.success(`Return ${ret.returnNumber} withdrawn.`);
      await loadReturns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to withdraw return.');
    } finally {
      setWithdrawingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'All', value: 'all' },
            { label: 'Requested', value: 'requested,under_review' },
            { label: 'Approved / Active', value: 'approved,overridden_approved,pickup_scheduled,in_transit,received_by_seller,inspected,replacement_dispatched' },
            { label: 'Rejected', value: 'rejected' },
            { label: 'Completed', value: 'completed' },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                statusFilter === tab.value
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={() => void loadReturns()} icon={<RefreshCw size={14} />}>
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
      ) : returnsList.length === 0 ? (
        <EmptyState
          icon={RotateCcw}
          title="No Return Requests"
          description="Delivered orders eligible for return or exchange will appear here once submitted."
          actionLabel="View My Orders"
          onAction={() => { window.location.href = '/my-orders'; }}
        />
      ) : (
        <div className="space-y-4">
          {returnsList.map((ret) => (
            <div key={ret.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono font-bold text-sm text-slate-900">{ret.returnNumber}</span>
                    <PostPurchaseStatusBadge status={ret.status} />
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium capitalize">
                      {ret.resolutionType}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Order #{ret.orderNumber || ret.orderId} • {ret.shopName} • Requested {formatOrderDate(ret.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href={`/orders/${ret.orderId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    <span>Order Details</span>
                    <ExternalLink size={12} />
                  </Link>
                  {(ret.status === 'requested' || ret.status === 'under_review') && (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={withdrawingId === ret.id}
                      onClick={() => void handleWithdraw(ret)}
                      icon={<XCircle size={13} />}
                    >
                      Withdraw
                    </Button>
                  )}
                  {ret.status === 'rejected' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-rose-600 border-rose-200 hover:bg-rose-50"
                      onClick={() => setDisputeTarget(ret)}
                      icon={<ShieldAlert size={13} />}
                    >
                      Dispute Rejection
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="md:col-span-2 space-y-2">
                  <p className="font-semibold text-slate-800">
                    Reason: <span className="font-normal capitalize">{ret.reasonCode.replace(/_/g, ' ')}</span>
                  </p>
                  {ret.reasonDetails && <p className="text-slate-600">{ret.reasonDetails}</p>}
                  {ret.rejectionReason && (
                    <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-rose-800">
                      <span className="font-semibold">Seller Rejection Reason: </span>
                      {ret.rejectionReason}
                    </div>
                  )}
                  {ret.adminOverrideReason && (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-emerald-800">
                      <span className="font-semibold">Admin Override: </span>
                      {ret.adminOverrideReason}
                    </div>
                  )}

                  <div className="pt-1 space-y-1">
                    {ret.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-slate-700 bg-slate-50 rounded-lg px-3 py-1.5">
                        <span className="font-medium truncate">{item.productName} × {item.quantity}</span>
                        <span className="font-semibold">{formatPaise(item.refundableLineAmount)}</span>
                      </div>
                    ))}
                  </div>

                  {ret.evidence.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {ret.evidence.map((ev) => (
                        <a key={ev.id} href={ev.imageUrl} target="_blank" rel="noreferrer" className="block w-14 h-14 rounded-lg overflow-hidden border border-slate-200">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={ev.imageUrl} alt="Return evidence" className="w-full h-full object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Clock size={13} className="text-indigo-600" />
                    <span>Return Timeline</span>
                  </p>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {ret.events.map((ev) => (
                      <div key={ev.id} className="border-l-2 border-indigo-200 pl-2.5 py-0.5">
                        <p className="font-semibold text-slate-800 capitalize">{ev.newStatus.replace(/_/g, ' ')}</p>
                        {ev.notes && <p className="text-[11px] text-slate-600">{ev.notes}</p>}
                        <p className="text-[10px] text-slate-400">{formatOrderDate(ev.createdAt)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {disputeTarget && (
        <RaiseDisputeModal
          isOpen={Boolean(disputeTarget)}
          orderId={disputeTarget.orderId}
          orderNumber={disputeTarget.orderNumber}
          sellerOrderId={disputeTarget.sellerOrderId}
          returnRequestId={disputeTarget.id}
          defaultAmount={disputeTarget.requestedRefundAmount}
          defaultCategory="return_rejected"
          onClose={() => setDisputeTarget(null)}
          onSuccess={() => void loadReturns()}
        />
      )}
    </div>
  );
};
