'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Wallet, RefreshCw, TrendingUp, Percent, RotateCcw } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import { formatPaise, formatOrderDate } from '@/features/orders/utils/order.utils';
import { postPurchaseApi } from '../services/postPurchaseApi';
import type { SellerBalance, SellerLedgerEntry } from '../types/postPurchase.types';

export const ShopkeeperEarningsView: React.FC = () => {
  const [balances, setBalances] = useState<SellerBalance[]>([]);
  const [ledger, setLedger] = useState<SellerLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    try {
      const res = await postPurchaseApi.getSellerLedger({ limit: 30 });
      setBalances(res.balances || []);
      setLedger(res.ledger || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load earnings ledger.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLedger();
  }, [loadLedger]);

  const totals = balances.reduce(
    (acc, b) => ({
      available: acc.available + b.availableBalance,
      pending: acc.pending + b.pendingBalance,
      gross: acc.gross + b.totalGrossSales,
      commission: acc.commission + b.totalCommissionCharged,
      refunded: acc.refunded + b.totalRefunded,
      commReversed: acc.commReversed + b.totalCommissionReversed,
    }),
    { available: 0, pending: 0, gross: 0, commission: 0, refunded: 0, commReversed: 0 },
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Seller Balance & Commission Ledger"
          description="Track gross sales, platform commissions, refund deductions, and commission reversals."
        />
        <Button size="sm" variant="outline" onClick={() => void loadLedger()} icon={<RefreshCw size={14} />}>
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Available Balance</span>
                <Wallet size={15} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPaise(totals.available)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Pending: {formatPaise(totals.pending)}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Gross Sales</span>
                <TrendingUp size={15} className="text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPaise(totals.gross)}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Net Platform Commission</span>
                <Percent size={15} className="text-amber-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {formatPaise(Math.max(0, totals.commission - totals.commReversed))}
              </p>
              <p className="text-[11px] text-emerald-600 mt-0.5">
                Reversed on refunds: {formatPaise(totals.commReversed)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Refunded</span>
                <RotateCcw size={15} className="text-rose-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPaise(totals.refunded)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">Immutable Ledger Entries</h3>
            </div>
            {ledger.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-8">No ledger entries recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Date</th>
                      <th className="px-4 py-2.5 font-semibold">Entry Type</th>
                      <th className="px-4 py-2.5 font-semibold">Gross</th>
                      <th className="px-4 py-2.5 font-semibold">Commission</th>
                      <th className="px-4 py-2.5 font-semibold">Net Impact</th>
                      <th className="px-4 py-2.5 font-semibold">Balance After</th>
                      <th className="px-4 py-2.5 font-semibold">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledger.map((e) => (
                      <tr key={e.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{formatOrderDate(e.createdAt)}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800 capitalize">{e.entryType.replace(/_/g, ' ')}</td>
                        <td className="px-4 py-2.5">{formatPaise(e.grossAmount)}</td>
                        <td className="px-4 py-2.5">{formatPaise(e.commissionAmount)}</td>
                        <td className={`px-4 py-2.5 font-bold ${e.netAmount >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {e.netAmount >= 0 ? '+' : ''}
                          {formatPaise(e.netAmount)}
                        </td>
                        <td className="px-4 py-2.5 font-medium">{formatPaise(e.balanceAfter)}</td>
                        <td className="px-4 py-2.5 text-slate-600">{e.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
