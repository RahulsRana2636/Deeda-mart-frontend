'use client';

import React from 'react';

const STATUS_STYLES: Record<string, string> = {
  requested: 'bg-amber-50 text-amber-700 border-amber-200',
  under_review: 'bg-sky-50 text-sky-700 border-sky-200',
  approved: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  processing: 'bg-purple-50 text-purple-700 border-purple-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  succeeded: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  recorded: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const FinanceStatusBadge: React.FC<{ status?: string | null }> = ({ status }) => {
  const key = (status || 'pending').toLowerCase();
  const cls = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${cls}`}>
      {key.replace(/_/g, ' ')}
    </span>
  );
};

export const LedgerTypeBadge: React.FC<{ entryType: string }> = ({ entryType }) => {
  const key = entryType.toLowerCase();
  const isCredit =
    key === 'order_credit' ||
    key === 'commission_earned' ||
    key === 'commission_reversal_credit' ||
    key === 'settlement_release' ||
    key === 'dispute_release';
  const isDebit =
    key === 'refund_debit' ||
    key === 'payout_debit' ||
    key === 'commission_reversed' ||
    key === 'subsidy_expense' ||
    key === 'seller_payout_settled';
  const cls = isCredit
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : isDebit
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : 'bg-indigo-50 text-indigo-700 border-indigo-200';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border capitalize ${cls}`}>
      {key.replace(/_/g, ' ')}
    </span>
  );
};
