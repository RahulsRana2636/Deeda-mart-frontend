'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RotateCcw, RefreshCw, ShieldAlert, Gavel, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { postPurchaseApi } from '../services/postPurchaseApi';
import type { ReturnRequest } from '../types/postPurchase.types';
import { PostPurchaseStatusBadge } from './PostPurchaseBadges';
import { formatPrice, formatOrderDate } from '@/features/orders/utils/order.utils';

const RETURN_STATUS_FILTERS = [
  'all',
  'requested',
  'approved',
  'pickup_scheduled',
  'picked_up',
  'received',
  'inspected',
  'refund_initiated',
  'completed',
  'rejected',
  'disputed',
];

export const AdminReturnsView: React.FC = () => {
  const [returnsList, setReturnsList] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [overrideTarget, setOverrideTarget] = useState<ReturnRequest | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadReturns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await postPurchaseApi.getAdminReturns({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: search.trim() || undefined,
        limit: 50,
      });
      setReturnsList(res.returns || []);
    } catch {
      toast.error('Failed to load marketplace returns.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  const handleAdminOverrideApprove = async (e: React.FormEvent) => {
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
      toast.success(`Return ${overrideTarget.returnNumber} approved via admin override.`);
      setOverrideTarget(null);
      setOverrideReason('');
      await loadReturns();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to override return.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Return Requests Management"
        description="Monitor all customer return & replacement lifecycles across all marketplace shops and apply admin overrides."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Returns Management' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/disputes">
              <Button size="sm" variant="outline" icon={<ShieldAlert size={14} />}>
                Disputes Console
              </Button>
            </Link>
            <Button
              size="sm"
              variant="primary"
              onClick={() => void loadReturns()}
              icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            >
              Refresh
            </Button>
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by return #, order #, or reason..."
          className="h-8 px-3 text-xs border border-slate-200 rounded-md w-full sm:w-64"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8 px-2.5 text-xs border border-slate-200 rounded-md bg-slate-50 font-medium"
        >
          {RETURN_STATUS_FILTERS.map((st) => (
            <option key={st} value={st}>
              {st === 'all' ? 'All Return Statuses' : st.replace(/_/g, ' ').toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : returnsList.length === 0 ? (
        <EmptyState
          icon={RotateCcw}
          title="No return requests found"
          description="No return or exchange requests match the current filter."
        />
      ) : (
        <div className="space-y-3">
          {returnsList.map((ret) => (
            <div key={ret.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{ret.returnNumber}</span>
                    <PostPurchaseStatusBadge status={ret.status} />
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase font-medium">
                      {ret.resolutionType}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Order #{ret.orderNumber || ret.orderId.slice(0, 8)} · Shop: {ret.shopName || 'Store'} · Submitted {formatOrderDate(ret.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-slate-900">
                    {formatPrice(ret.approvedRefundAmount ?? ret.requestedRefundAmount)}
                  </span>
                  {['rejected', 'disputed', 'requested'].includes(ret.status) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setOverrideTarget(ret);
                        setOverrideReason('');
                      }}
                      icon={<Gavel size={13} />}
                    >
                      Override Approve
                    </Button>
                  )}
                </div>
              </div>

              <div className="text-xs text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-200">
                <p>
                  <span className="font-semibold">Reason ({ret.reasonCode}):</span>{' '}
                  {ret.reasonDetails || 'No extra notes provided'}
                </p>
                {ret.rejectionReason && (
                  <p className="text-rose-600 mt-1">
                    <span className="font-semibold">Seller Rejection:</span> {ret.rejectionReason}
                  </p>
                )}
                {ret.evidence && ret.evidence.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {ret.evidence.map((ev) => (
                      <a
                        key={ev.id}
                        href={ev.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-medium"
                      >
                        <ExternalLink size={12} /> Evidence
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {overrideTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAdminOverrideApprove} className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-slate-900">
              Admin Override Approval — {overrideTarget.returnNumber}
            </h3>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Override Justification *</label>
              <textarea
                rows={3}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Explain why platform admin is approving this return..."
                className="w-full p-2.5 border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOverrideTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                Approve Return
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminReturnsView;
