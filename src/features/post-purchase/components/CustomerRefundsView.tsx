'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Wallet, RefreshCw, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { formatPaise, formatOrderDate } from '@/features/orders/utils/order.utils';
import { postPurchaseApi } from '../services/postPurchaseApi';
import type { RefundRecord } from '../types/postPurchase.types';
import { PostPurchaseStatusBadge } from './PostPurchaseBadges';

export const CustomerRefundsView: React.FC = () => {
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRefunds = useCallback(async () => {
    setLoading(true);
    try {
      const res = await postPurchaseApi.getMyRefunds({ limit: 30 });
      setRefunds(res.refunds || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load refund history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRefunds();
  }, [loadRefunds]);

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={() => void loadRefunds()} icon={<RefreshCw size={14} />}>
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      ) : refunds.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No Refunds Yet"
          description="Refunds from cancelled orders, approved returns, or resolved disputes will appear here."
          actionLabel="View My Orders"
          onAction={() => { window.location.href = '/my-orders'; }}
        />
      ) : (
        <div className="space-y-3">
          {refunds.map((r) => (
            <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono font-bold text-sm text-slate-900">{r.refundNumber}</span>
                  <PostPurchaseStatusBadge status={r.status} />
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 capitalize">
                    {r.refundChannel.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{r.reason}</p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <Link href={`/orders/${r.orderId}`} className="text-indigo-600 font-semibold hover:underline inline-flex items-center gap-1">
                    Order #{r.orderNumber || r.orderId}
                    <ExternalLink size={11} />
                  </Link>
                  {r.returnNumber && <span>Return: {r.returnNumber}</span>}
                  {r.gatewayRefundId && <span className="font-mono">Gateway Ref: {r.gatewayRefundId}</span>}
                  {r.manualPayoutReference && <span className="font-mono">UTR: {r.manualPayoutReference}</span>}
                  <span>{formatOrderDate(r.createdAt)}</span>
                </div>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <p className="text-lg font-bold text-slate-900">{formatPaise(r.approvedAmount)}</p>
                <p className="text-[11px] text-slate-400 capitalize">{r.refundType.replace(/_/g, ' ')}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
