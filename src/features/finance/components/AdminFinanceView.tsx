'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Landmark,
  Percent,
  Wallet,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Download,
  SlidersHorizontal,
  Receipt,
  AlertTriangle,
  ShieldCheck,
  Search,
  Send,
  Eye,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import {
  formatPrice,
  formatOrderDate,
  generateIdempotencyKey,
} from '@/features/orders/utils/order.utils';
import { financeApi, downloadCsvFile } from '../services/financeApi';
import type {
  AdminFinanceOverviewResponse,
  CommissionRateAuditLog,
  CommissionReportRow,
  CommissionReportTotals,
  FinancialTransactionRow,
  PayoutMethod,
  PlatformLedgerEntry,
  SellerBalance,
  SettlementRequest,
} from '../types/finance.types';
import { FinanceStatusBadge, LedgerTypeBadge } from './FinanceBadges';

type AdminTab = 'settlements' | 'balances' | 'platform_ledger' | 'commissions' | 'transactions';

export const AdminFinanceView: React.FC = () => {
  const searchParams = useSearchParams();
  const rawTab = searchParams.get('tab');
  const validTabs: AdminTab[] = ['settlements', 'balances', 'platform_ledger', 'commissions', 'transactions'];
  const initialTab: AdminTab = validTabs.includes(rawTab as AdminTab) ? (rawTab as AdminTab) : 'settlements';
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  useEffect(() => {
    if (rawTab && validTabs.includes(rawTab as AdminTab)) {
      setActiveTab(rawTab as AdminTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawTab]);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<AdminFinanceOverviewResponse | null>(null);

  // Settlements
  const [settlements, setSettlements] = useState<SettlementRequest[]>([]);
  const [stlStatusFilter, setStlStatusFilter] = useState<string>('all');
  const [stlSearch, setStlSearch] = useState('');
  const [selectedSettlement, setSelectedSettlement] = useState<SettlementRequest | null>(null);

  // Balances
  const [balances, setBalances] = useState<SellerBalance[]>([]);
  const [balSearch, setBalSearch] = useState('');
  const [onlyNegative, setOnlyNegative] = useState(false);

  // Platform Ledger
  const [platformLedger, setPlatformLedger] = useState<PlatformLedgerEntry[]>([]);
  const [platEntryType, setPlatEntryType] = useState('all');

  // Commission Settings & Report
  const [commissionReport, setCommissionReport] = useState<CommissionReportRow[]>([]);
  const [commissionTotals, setCommissionTotals] = useState<CommissionReportTotals | null>(null);
  const [commissionLogs, setCommissionLogs] = useState<CommissionRateAuditLog[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [globalCommPercent, setGlobalCommPercent] = useState('10');
  const [minPayoutInput, setMinPayoutInput] = useState('500');
  const [maxPayoutInput, setMaxPayoutInput] = useState('500000');
  const [settingsReason, setSettingsReason] = useState('');

  // Unified Transaction History
  const [txRows, setTxRows] = useState<FinancialTransactionRow[]>([]);
  const [txSource, setTxSource] = useState<'all' | 'payment' | 'refund' | 'settlement' | 'platform_ledger' | 'seller_ledger'>('all');
  const [txSearch, setTxSearch] = useState('');
  const [txPage, setTxPage] = useState(1);
  const [txTotalPages, setTxTotalPages] = useState(1);

  // Action Modals
  const [approveTarget, setApproveTarget] = useState<SettlementRequest | null>(null);
  const [approveAmount, setApproveAmount] = useState('');
  const [approveNotes, setApproveNotes] = useState('');

  const [rejectTarget, setRejectTarget] = useState<SettlementRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [payoutTarget, setPayoutTarget] = useState<SettlementRequest | null>(null);
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>('bank_transfer');
  const [payoutRef, setPayoutRef] = useState('');
  const [payoutFee, setPayoutFee] = useState('0');
  const [payoutNotes, setPayoutNotes] = useState('');

  const [adjustTarget, setAdjustTarget] = useState<SellerBalance | null>(null);
  const [adjustType, setAdjustType] = useState<'manual_adjustment' | 'refund_adjustment'>('refund_adjustment');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustBucket, setAdjustBucket] = useState<'available' | 'pending'>('available');
  const [adjustAffectsPlatform, setAdjustAffectsPlatform] = useState(true);
  const [adjustReason, setAdjustReason] = useState('');

  const [shopRateTarget, setShopRateTarget] = useState<SellerBalance | null>(null);
  const [shopRatePercent, setShopRatePercent] = useState('10');
  const [shopRateReason, setShopRateReason] = useState('');

  const [busy, setBusy] = useState(false);

  const loadOverviewAndSettlements = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, stlRes] = await Promise.all([
        financeApi.getAdminOverview(),
        financeApi.listAdminSettlements({
          status: stlStatusFilter !== 'all' ? stlStatusFilter : undefined,
          search: stlSearch.trim() || undefined,
          limit: 50,
        }),
      ]);
      setOverview(ov);
      setSettlements(stlRes.items || []);
      setGlobalCommPercent(((ov.settings.defaultCommissionRateBps ?? 1000) / 100).toFixed(2));
      setMinPayoutInput(String(ov.settings.minSettlementAmount ?? 500));
      setMaxPayoutInput(String(ov.settings.maxSettlementAmount ?? 500000));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load admin financial console.');
    } finally {
      setLoading(false);
    }
  }, [stlStatusFilter, stlSearch]);

  const loadBalances = useCallback(async () => {
    try {
      const res = await financeApi.getAdminSellerBalances({
        search: balSearch.trim() || undefined,
        onlyNegative,
        limit: 50,
      });
      setBalances(res.items || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load seller balances.');
    }
  }, [balSearch, onlyNegative]);

  const loadPlatformLedger = useCallback(async () => {
    try {
      const res = await financeApi.getPlatformLedger({
        entryType: platEntryType !== 'all' ? platEntryType : undefined,
        dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
        dateTo: dateTo ? new Date(`${dateTo}T23:59:59`).toISOString() : undefined,
        limit: 50,
      });
      setPlatformLedger(res.items || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load platform ledger.');
    }
  }, [platEntryType, dateFrom, dateTo]);

  const loadCommissions = useCallback(async () => {
    try {
      const [rep, logs] = await Promise.all([
        financeApi.getAdminCommissionReport({
          dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
          dateTo: dateTo ? new Date(`${dateTo}T23:59:59`).toISOString() : undefined,
        }),
        financeApi.listCommissionAuditLogs({ limit: 30 }),
      ]);
      setCommissionReport(rep.rows || []);
      setCommissionTotals(rep.totals || null);
      setCommissionLogs(logs.items || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load commission reports.');
    }
  }, [dateFrom, dateTo]);

  const loadTransactions = useCallback(
    async (pageNum = 1) => {
      try {
        const res = await financeApi.getFinancialTransactionHistory({
          source: txSource,
          search: txSearch.trim() || undefined,
          dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
          dateTo: dateTo ? new Date(`${dateTo}T23:59:59`).toISOString() : undefined,
          page: pageNum,
          limit: 30,
        });
        setTxRows(res.items || []);
        setTxPage(res.page || 1);
        setTxTotalPages(res.totalPages || 1);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load financial transaction history.');
      }
    },
    [txSource, txSearch, dateFrom, dateTo],
  );

  useEffect(() => {
    void loadOverviewAndSettlements();
  }, [loadOverviewAndSettlements]);

  useEffect(() => {
    if (activeTab === 'balances') void loadBalances();
    else if (activeTab === 'platform_ledger') void loadPlatformLedger();
    else if (activeTab === 'commissions') void loadCommissions();
    else if (activeTab === 'transactions') void loadTransactions(1);
  }, [activeTab, loadBalances, loadPlatformLedger, loadCommissions, loadTransactions]);

  const handleInspectSettlement = async (stl: SettlementRequest) => {
    try {
      const full = await financeApi.getAdminSettlementById(stl.id);
      setSelectedSettlement(full);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load settlement details.');
    }
  };

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveTarget) return;
    setBusy(true);
    try {
      await financeApi.reviewSettlement(approveTarget.id, {
        decision: 'approved',
        approvedAmount: approveAmount ? Number(approveAmount) : undefined,
        adminNotes: approveNotes.trim() || undefined,
      });
      toast.success(`Settlement ${approveTarget.settlementNumber} approved.`);
      setApproveTarget(null);
      await loadOverviewAndSettlements();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) {
      toast.error('Rejection reason is mandatory.');
      return;
    }
    setBusy(true);
    try {
      await financeApi.reviewSettlement(rejectTarget.id, {
        decision: 'rejected',
        reason: rejectReason.trim(),
      });
      toast.success(`Settlement ${rejectTarget.settlementNumber} rejected and funds released to seller.`);
      setRejectTarget(null);
      setRejectReason('');
      await loadOverviewAndSettlements();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Rejection failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompletePayoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutTarget || !payoutRef.trim()) {
      toast.error('UTR / bank transaction reference is required.');
      return;
    }
    setBusy(true);
    try {
      await financeApi.completeSettlementPayout(payoutTarget.id, {
        payoutMethod,
        payoutReference: payoutRef.trim(),
        payoutFeeAmount: Number(payoutFee || 0),
        adminNotes: payoutNotes.trim() || undefined,
      });
      toast.success(`Payout completed for ${payoutTarget.settlementNumber}. Seller notified.`);
      setPayoutTarget(null);
      setPayoutRef('');
      setPayoutNotes('');
      await loadOverviewAndSettlements();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to complete payout.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyPayoutAccount = async (accountId: string, status: 'verified' | 'rejected') => {
    setBusy(true);
    try {
      await financeApi.verifyPayoutAccount(accountId, {
        status,
        rejectionReason: status === 'rejected' ? 'Bank/UPI details failed admin check' : undefined,
      });
      toast.success(`Payout account marked ${status}.`);
      if (selectedSettlement) {
        const refreshed = await financeApi.getAdminSettlementById(selectedSettlement.id);
        setSelectedSettlement(refreshed);
      }
      await loadOverviewAndSettlements();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdjustBalanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget || !adjustAmount || Number(adjustAmount) === 0 || !adjustReason.trim()) {
      toast.error('Non-zero amount and reason are required.');
      return;
    }
    setBusy(true);
    try {
      await financeApi.adjustSellerBalance(
        adjustTarget.shopId,
        {
          entryType: adjustType,
          amount: Number(adjustAmount),
          bucket: adjustBucket,
          reason: adjustReason.trim(),
          affectsPlatformEarnings: adjustAffectsPlatform,
        },
        generateIdempotencyKey(),
      );
      toast.success(`Ledger adjustment recorded for ${adjustTarget.shopName}.`);
      setAdjustTarget(null);
      setAdjustAmount('');
      setAdjustReason('');
      await Promise.all([loadBalances(), loadOverviewAndSettlements()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record adjustment.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveGlobalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const bps = Math.round(Number(globalCommPercent) * 100);
    setBusy(true);
    try {
      await financeApi.updateFinanceSettings({
        defaultCommissionRateBps: bps,
        commissionReason: settingsReason.trim() || 'Updated from Admin Finance Settings',
        minSettlementAmount: Number(minPayoutInput),
        maxSettlementAmount: Number(maxPayoutInput),
      });
      toast.success('Platform finance & commission settings saved.');
      setSettingsReason('');
      await Promise.all([loadOverviewAndSettlements(), loadCommissions()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveShopRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopRateTarget || !shopRateReason.trim()) {
      toast.error('Reason is required to change a shop commission rate.');
      return;
    }
    const bps = Math.round(Number(shopRatePercent) * 100);
    setBusy(true);
    try {
      await financeApi.updateShopCommission(shopRateTarget.shopId, {
        newRateBps: bps,
        reason: shopRateReason.trim(),
      });
      toast.success(`Commission rate updated to ${shopRatePercent}% for ${shopRateTarget.shopName}.`);
      setShopRateTarget(null);
      setShopRateReason('');
      await Promise.all([loadBalances(), loadCommissions()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update shop commission rate.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Deeda-Mart Financial Management"
          description="Monitor platform earnings, commission reports, seller pending & available liabilities, settlement approvals, payouts, and unified transaction history."
        />
        <Button size="sm" variant="outline" onClick={() => void loadOverviewAndSettlements()} icon={<RefreshCw size={14} />}>
          Refresh
        </Button>
      </div>

      {loading && !overview ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : overview ? (
        <div className="space-y-4">
          {/* Row 1: Deeda-Mart / Admin Earnings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-indigo-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Net Deeda-Mart Earnings</span>
                <Landmark size={15} className="text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(overview.earnings.netPlatformEarnings)}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Net Commission - Subsidies + Adjustments
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Net Platform Commission</span>
                <Percent size={15} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(overview.earnings.netCommissionEarned)}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Gross: {formatPrice(overview.earnings.grossCommissionEarned)} • Reversed: {formatPrice(overview.earnings.commissionReversed)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Platform Subsidies Borne</span>
                <Receipt size={15} className="text-amber-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(overview.earnings.platformSubsidiesBorne)}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Coupons, promos & loyalty funded by Deeda-Mart</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Credited GMV</span>
                <Wallet size={15} className="text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(overview.earnings.grossGmv)}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Default Rate: {(overview.settings.defaultCommissionRateBps / 100).toFixed(2)}%
              </p>
            </div>
          </div>

          {/* Row 2: Seller Liabilities & Settlement Queue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Seller Pending Liability</span>
                <Clock size={15} className="text-amber-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(overview.liabilities.totalPendingSellerLiability)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Undelivered paid seller orders</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Seller Available Liability</span>
                <Wallet size={15} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(overview.liabilities.totalAvailableSellerLiability)}</p>
              <p className="text-[11px] text-rose-600 mt-0.5">
                {overview.liabilities.totalNegativeClawbackBalance > 0
                  ? `Clawback deficit owed: ${formatPrice(overview.liabilities.totalNegativeClawbackBalance)}`
                  : 'Withdrawable seller balances'}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Settlement Approvals Queue</span>
                <AlertTriangle size={15} className="text-amber-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {formatPrice(overview.liabilities.pendingSettlementRequestsAmount + overview.liabilities.approvedSettlementRequestsAmount)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {overview.liabilities.pendingSettlementRequestsCount} pending review • {overview.liabilities.approvedSettlementRequestsCount} ready to pay
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Completed Seller Payouts</span>
                <CheckCircle2 size={15} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(overview.liabilities.totalSellerSettled)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Locked now: {formatPrice(overview.liabilities.totalLockedSettlementLiability)}</p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        {(
          [
            { id: 'settlements', label: 'Settlement Approvals & Payouts' },
            { id: 'balances', label: 'Seller Balances & Adjustments' },
            { id: 'platform_ledger', label: 'Deeda-Mart Earnings Ledger' },
            { id: 'commissions', label: 'Commission Settings & Reports' },
            { id: 'transactions', label: 'Financial Transaction History' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SETTLEMENT APPROVALS & PAYOUT MANAGEMENT */}
      {activeTab === 'settlements' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'all', label: 'All' },
                { key: 'requested,under_review', label: 'Pending Approval' },
                { key: 'approved,processing', label: 'Approved / Ready to Pay' },
                { key: 'completed', label: 'Completed' },
                { key: 'rejected,failed,cancelled', label: 'Rejected / Failed' },
              ].map((st) => (
                <button
                  key={st.key}
                  onClick={() => setStlStatusFilter(st.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    stlStatusFilter === st.key
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-2 text-slate-400" />
                <input
                  type="text"
                  value={stlSearch}
                  onChange={(e) => setStlSearch(e.target.value)}
                  placeholder="STL # or UTR..."
                  className="pl-7 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
              </div>
              <Button size="sm" variant="outline" onClick={() => void loadOverviewAndSettlements()}>
                Filter
              </Button>
            </div>
          </div>

          {settlements.length === 0 ? (
            <p className="text-xs text-slate-400 italic text-center py-10">No settlement requests in this queue.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Settlement #</th>
                    <th className="px-4 py-2.5 font-semibold">Shop / Seller</th>
                    <th className="px-4 py-2.5 font-semibold">Destination</th>
                    <th className="px-4 py-2.5 font-semibold">Requested</th>
                    <th className="px-4 py-2.5 font-semibold">Approved</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">UTR / Ref</th>
                    <th className="px-4 py-2.5 font-semibold">Created</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {settlements.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-bold text-slate-900">{s.settlementNumber}</td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-slate-800">{s.shopName || '—'}</p>
                        <p className="text-[11px] text-slate-500">{s.sellerName || s.sellerEmail || s.sellerId.slice(0, 8)}</p>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {s.payoutDestinationSnapshot?.upiId
                          ? `UPI: ${s.payoutDestinationSnapshot.upiId}`
                          : s.payoutDestinationSnapshot?.accountNumberMasked
                            ? `${s.payoutDestinationSnapshot.bankName || 'Bank'} (${s.payoutDestinationSnapshot.accountNumberMasked})`
                            : s.payoutMethod}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">{formatPrice(s.requestedAmount)}</td>
                      <td className="px-4 py-2.5 font-semibold text-indigo-700">
                        {s.approvedAmount !== null ? formatPrice(s.approvedAmount) : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <FinanceStatusBadge status={s.status} />
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{s.payoutReference || '—'}</td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{formatOrderDate(s.createdAt)}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => void handleInspectSettlement(s)} icon={<Eye size={12} />}>
                            Audit
                          </Button>
                          {(s.status === 'requested' || s.status === 'under_review') && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => {
                                  setApproveTarget(s);
                                  setApproveAmount(String(s.requestedAmount));
                                  setApproveNotes('');
                                }}
                                icon={<CheckCircle2 size={12} />}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setRejectTarget(s);
                                  setRejectReason('');
                                }}
                                icon={<XCircle size={12} />}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {(s.status === 'approved' || s.status === 'processing' || s.status === 'failed') && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setPayoutTarget(s);
                                setPayoutMethod(s.payoutMethod || 'bank_transfer');
                                setPayoutRef('');
                                setPayoutFee('0');
                                setPayoutNotes('');
                              }}
                              icon={<Send size={12} />}
                            >
                              Record Payout
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SELLER BALANCES & MANUAL / REFUND ADJUSTMENTS */}
      {activeTab === 'balances' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Seller Balances & Clawbacks</h3>
              <p className="text-[11px] text-slate-500">All balances reconcile to immutable seller_ledger_entries. Use Adjustment for auditable corrections.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyNegative}
                  onChange={(e) => setOnlyNegative(e.target.checked)}
                />
                Negative Clawbacks Only
              </label>
              <input
                type="text"
                value={balSearch}
                onChange={(e) => setBalSearch(e.target.value)}
                placeholder="Shop or seller..."
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <Button size="sm" variant="outline" onClick={() => void loadBalances()}>
                Search
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Shop / Seller</th>
                  <th className="px-4 py-2.5 font-semibold">Comm. Rate</th>
                  <th className="px-4 py-2.5 font-semibold">Pending</th>
                  <th className="px-4 py-2.5 font-semibold">Available</th>
                  <th className="px-4 py-2.5 font-semibold">Locked Payout</th>
                  <th className="px-4 py-2.5 font-semibold">Gross Sales</th>
                  <th className="px-4 py-2.5 font-semibold">Refunded</th>
                  <th className="px-4 py-2.5 font-semibold">Total Settled</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {balances.map((b) => (
                  <tr key={b.shopId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-900">{b.shopName || b.shopId}</p>
                      <p className="text-[11px] text-slate-500">{b.sellerName || b.sellerEmail || b.sellerId.slice(0, 8)}</p>
                    </td>
                    <td className="px-4 py-2.5 font-semibold">{((b.commissionRateBps ?? 1000) / 100).toFixed(2)}%</td>
                    <td className="px-4 py-2.5">{formatPrice(b.pendingBalance)}</td>
                    <td className={`px-4 py-2.5 font-bold ${b.availableBalance < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {formatPrice(b.availableBalance)}
                    </td>
                    <td className="px-4 py-2.5 text-indigo-700">{formatPrice(b.lockedSettlementBalance)}</td>
                    <td className="px-4 py-2.5">{formatPrice(b.totalGrossSales)}</td>
                    <td className="px-4 py-2.5 text-rose-600">{formatPrice(b.totalRefunded)}</td>
                    <td className="px-4 py-2.5">{formatPrice(b.totalSettled)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setShopRateTarget(b);
                            setShopRatePercent(((b.commissionRateBps ?? 1000) / 100).toFixed(2));
                            setShopRateReason('');
                          }}
                          icon={<Percent size={12} />}
                        >
                          Rate
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setAdjustTarget(b);
                            setAdjustType('refund_adjustment');
                            setAdjustAmount('');
                            setAdjustReason('');
                          }}
                          icon={<SlidersHorizontal size={12} />}
                        >
                          Adjust
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PLATFORM / DEEDA-MART EARNINGS LEDGER */}
      {activeTab === 'platform_ledger' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Immutable Deeda-Mart Platform Ledger</h3>
              <p className="text-[11px] text-slate-500">Auditable entries for commissions earned, refund reversals, platform subsidies, and settled payouts.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={platEntryType}
                onChange={(e) => setPlatEntryType(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="all">All Entry Types</option>
                <option value="commission_earned">Commission Earned</option>
                <option value="commission_reversed">Commission Reversed</option>
                <option value="subsidy_expense">Subsidy Expense</option>
                <option value="seller_payout_settled">Seller Payout Settled</option>
                <option value="manual_adjustment">Manual Adjustment</option>
                <option value="refund_adjustment">Refund Adjustment</option>
              </select>
              <Button size="sm" variant="outline" onClick={() => void loadPlatformLedger()}>
                Apply
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadCsvFile(
                    `platform-ledger-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['Date', 'EntryType', 'Direction', 'Shop', 'GrossOrder', 'Amount', 'EarningsImpact', 'NetEarningsAfter', 'Notes'],
                    platformLedger.map((e) => [
                      e.createdAt,
                      e.entryType,
                      e.direction,
                      e.shopName || '',
                      e.grossOrderAmount,
                      e.amount,
                      e.earningsImpact,
                      e.netEarningsAfter,
                      e.notes || '',
                    ]),
                  )
                }
                icon={<Download size={13} />}
              >
                CSV
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Date</th>
                  <th className="px-4 py-2.5 font-semibold">Entry Type</th>
                  <th className="px-4 py-2.5 font-semibold">Shop</th>
                  <th className="px-4 py-2.5 font-semibold">Gross Order</th>
                  <th className="px-4 py-2.5 font-semibold">Rate</th>
                  <th className="px-4 py-2.5 font-semibold">Amount</th>
                  <th className="px-4 py-2.5 font-semibold">Earnings Impact</th>
                  <th className="px-4 py-2.5 font-semibold">Net Earnings After</th>
                  <th className="px-4 py-2.5 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {platformLedger.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{formatOrderDate(e.createdAt)}</td>
                    <td className="px-4 py-2.5">
                      <LedgerTypeBadge entryType={e.entryType} />
                    </td>
                    <td className="px-4 py-2.5">{e.shopName || 'Platform'}</td>
                    <td className="px-4 py-2.5">{formatPrice(e.grossOrderAmount)}</td>
                    <td className="px-4 py-2.5">{e.commissionRateBps !== null ? `${(e.commissionRateBps / 100).toFixed(2)}%` : '—'}</td>
                    <td className="px-4 py-2.5 font-semibold">{formatPrice(e.amount)}</td>
                    <td className={`px-4 py-2.5 font-bold ${e.earningsImpact > 0 ? 'text-emerald-700' : e.earningsImpact < 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                      {e.earningsImpact > 0 ? '+' : ''}
                      {formatPrice(e.earningsImpact)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{formatPrice(e.netEarningsAfter)}</td>
                    <td className="px-4 py-2.5 text-slate-600 max-w-xs truncate" title={e.notes || ''}>
                      {e.notes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: COMMISSION SETTINGS & REPORTS */}
      {activeTab === 'commissions' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveGlobalSettings} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Global Platform Commission & Settlement Thresholds</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Default Commission (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={globalCommPercent}
                  onChange={(e) => setGlobalCommPercent(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Min Settlement (INR)</label>
                <input
                  type="number"
                  min="1"
                  value={minPayoutInput}
                  onChange={(e) => setMinPayoutInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Max Settlement (INR)</label>
                <input
                  type="number"
                  min="1"
                  value={maxPayoutInput}
                  onChange={(e) => setMaxPayoutInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Audit Reason</label>
                <input
                  type="text"
                  value={settingsReason}
                  onChange={(e) => setSettingsReason(e.target.value)}
                  placeholder="Reason for rate/threshold change"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={busy}>
                Save Global Finance Settings
              </Button>
            </div>
          </form>

          {/* Commission Report */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Marketplace Commission Report by Shop</h3>
                <p className="text-[11px] text-slate-500">Gross sales, platform subsidies, gross commission, refund reversals, and net commission earned.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <Button size="sm" variant="outline" onClick={() => void loadCommissions()}>
                  Filter
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadCsvFile(
                      `commission-report-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Shop', 'RateBps', 'Orders', 'GrossSales', 'Subsidies', 'GrossCommission', 'Refunded', 'CommReversed', 'NetCommission', 'NetSellerEarnings'],
                      commissionReport.map((r) => [
                        r.shopName,
                        r.currentRateBps,
                        r.ordersCount,
                        r.grossSales,
                        r.platformSubsidies,
                        r.grossCommission,
                        r.refundedAmount,
                        r.commissionReversed,
                        r.netCommissionEarned,
                        r.netSellerEarnings,
                      ]),
                    )
                  }
                  icon={<Download size={13} />}
                >
                  Export CSV
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Shop</th>
                    <th className="px-4 py-2.5 font-semibold">Rate</th>
                    <th className="px-4 py-2.5 font-semibold">Orders</th>
                    <th className="px-4 py-2.5 font-semibold">Gross Sales</th>
                    <th className="px-4 py-2.5 font-semibold">Subsidies</th>
                    <th className="px-4 py-2.5 font-semibold">Gross Comm.</th>
                    <th className="px-4 py-2.5 font-semibold">Refunded</th>
                    <th className="px-4 py-2.5 font-semibold">Comm. Reversed</th>
                    <th className="px-4 py-2.5 font-semibold">Net Comm. Earned</th>
                    <th className="px-4 py-2.5 font-semibold">Net Seller</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {commissionReport.map((r) => (
                    <tr key={r.shopId}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{r.shopName}</td>
                      <td className="px-4 py-2.5">{(r.currentRateBps / 100).toFixed(2)}%</td>
                      <td className="px-4 py-2.5">{r.ordersCount}</td>
                      <td className="px-4 py-2.5">{formatPrice(r.grossSales)}</td>
                      <td className="px-4 py-2.5 text-amber-700">{formatPrice(r.platformSubsidies)}</td>
                      <td className="px-4 py-2.5">{formatPrice(r.grossCommission)}</td>
                      <td className="px-4 py-2.5 text-rose-600">{formatPrice(r.refundedAmount)}</td>
                      <td className="px-4 py-2.5 text-rose-600">{formatPrice(r.commissionReversed)}</td>
                      <td className="px-4 py-2.5 font-bold text-indigo-700">{formatPrice(r.netCommissionEarned)}</td>
                      <td className="px-4 py-2.5 font-semibold text-emerald-700">{formatPrice(r.netSellerEarnings)}</td>
                    </tr>
                  ))}
                  {commissionTotals && (
                    <tr className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                      <td className="px-4 py-2.5">TOTAL</td>
                      <td className="px-4 py-2.5">—</td>
                      <td className="px-4 py-2.5">{commissionTotals.ordersCount}</td>
                      <td className="px-4 py-2.5">{formatPrice(commissionTotals.grossSales)}</td>
                      <td className="px-4 py-2.5">{formatPrice(commissionTotals.platformSubsidies)}</td>
                      <td className="px-4 py-2.5">{formatPrice(commissionTotals.grossCommission)}</td>
                      <td className="px-4 py-2.5">{formatPrice(commissionTotals.refundedAmount)}</td>
                      <td className="px-4 py-2.5">{formatPrice(commissionTotals.commissionReversed)}</td>
                      <td className="px-4 py-2.5 text-indigo-700">{formatPrice(commissionTotals.netCommissionEarned)}</td>
                      <td className="px-4 py-2.5 text-emerald-700">{formatPrice(commissionTotals.netSellerEarnings)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Commission Audit Logs */}
          {commissionLogs.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="px-5 py-3 border-b border-slate-200 bg-slate-50">
                <h3 className="text-sm font-bold text-slate-900">Commission Rate Change Audit Trail</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2 font-semibold">Date</th>
                      <th className="px-4 py-2 font-semibold">Scope / Shop</th>
                      <th className="px-4 py-2 font-semibold">Old Rate</th>
                      <th className="px-4 py-2 font-semibold">New Rate</th>
                      <th className="px-4 py-2 font-semibold">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {commissionLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-2 text-slate-500 whitespace-nowrap">{formatOrderDate(l.createdAt)}</td>
                        <td className="px-4 py-2 font-semibold">{l.scope === 'global_default' ? 'Global Default' : l.shopName || l.shopId}</td>
                        <td className="px-4 py-2">{(l.previousRateBps / 100).toFixed(2)}%</td>
                        <td className="px-4 py-2 font-bold text-indigo-700">{(l.newRateBps / 100).toFixed(2)}%</td>
                        <td className="px-4 py-2 text-slate-600">{l.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: UNIFIED FINANCIAL TRANSACTION HISTORY */}
      {activeTab === 'transactions' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Unified Financial Transaction History</h3>
              <p className="text-[11px] text-slate-500">Cross-system audit view across payments, refunds, settlements, platform ledger, and seller ledger.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={txSource}
                onChange={(e) => setTxSource(e.target.value as typeof txSource)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="all">All Sources</option>
                <option value="payment">Gateway Payments</option>
                <option value="refund">Customer Refunds</option>
                <option value="settlement">Seller Settlements</option>
                <option value="platform_ledger">Platform Ledger</option>
                <option value="seller_ledger">Seller Ledger</option>
              </select>
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Ref #, shop, or notes..."
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <Button size="sm" variant="outline" onClick={() => void loadTransactions(1)}>
                Filter
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadCsvFile(
                    `financial-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['Date', 'Source', 'Reference', 'EventType', 'Direction', 'Amount', 'Status', 'Shop', 'Notes'],
                    txRows.map((r) => [
                      r.createdAt,
                      r.source,
                      r.referenceNumber,
                      r.eventType,
                      r.direction,
                      r.amount,
                      r.status,
                      r.shopName || '',
                      r.notes || '',
                    ]),
                  )
                }
                icon={<Download size={13} />}
              >
                Export CSV
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Date</th>
                  <th className="px-4 py-2.5 font-semibold">Source</th>
                  <th className="px-4 py-2.5 font-semibold">Reference #</th>
                  <th className="px-4 py-2.5 font-semibold">Event</th>
                  <th className="px-4 py-2.5 font-semibold">Shop</th>
                  <th className="px-4 py-2.5 font-semibold">Amount</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {txRows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{formatOrderDate(r.createdAt)}</td>
                    <td className="px-4 py-2.5 font-semibold capitalize">{r.source.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{r.referenceNumber}</td>
                    <td className="px-4 py-2.5 capitalize">{r.eventType.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-2.5">{r.shopName || '—'}</td>
                    <td className={`px-4 py-2.5 font-bold ${r.direction === 'inflow' ? 'text-emerald-700' : r.direction === 'outflow' ? 'text-rose-600' : 'text-slate-700'}`}>
                      {r.direction === 'inflow' ? '+' : r.direction === 'outflow' ? '-' : ''}
                      {formatPrice(r.amount)}
                    </td>
                    <td className="px-4 py-2.5">
                      <FinanceStatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 max-w-xs truncate" title={r.notes || ''}>
                      {r.notes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {txTotalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50 text-xs">
              <span>Page {txPage} of {txTotalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={txPage <= 1} onClick={() => void loadTransactions(txPage - 1)}>
                  Previous
                </Button>
                <Button size="sm" variant="outline" disabled={txPage >= txTotalPages} onClick={() => void loadTransactions(txPage + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SETTLEMENT AUDIT DETAIL MODAL */}
      {selectedSettlement && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {selectedSettlement.settlementNumber} • {selectedSettlement.shopName}
                </h3>
                <p className="text-xs text-slate-500">Created {formatOrderDate(selectedSettlement.createdAt)}</p>
              </div>
              <FinanceStatusBadge status={selectedSettlement.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-lg p-3.5 text-xs">
              <div>
                <p className="text-slate-500">Requested Amount</p>
                <p className="font-bold text-slate-900">{formatPrice(selectedSettlement.requestedAmount)}</p>
              </div>
              <div>
                <p className="text-slate-500">Approved / Net Payout</p>
                <p className="font-bold text-emerald-700">
                  {selectedSettlement.approvedAmount !== null ? formatPrice(selectedSettlement.netPayoutAmount) : 'Pending'}
                </p>
              </div>
              <div className="col-span-2 border-t border-slate-200 pt-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-700">Payout Destination Snapshot</p>
                  {selectedSettlement.payoutAccountId && (
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void handleVerifyPayoutAccount(selectedSettlement.payoutAccountId!, 'verified')}
                        icon={<ShieldCheck size={12} />}
                      >
                        Verify Account
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void handleVerifyPayoutAccount(selectedSettlement.payoutAccountId!, 'rejected')}
                      >
                        Reject Account
                      </Button>
                    </div>
                  )}
                </div>
                <pre className="mt-1.5 text-[11px] text-slate-600 bg-white rounded border border-slate-200 p-2 overflow-x-auto">
                  {JSON.stringify(selectedSettlement.payoutDestinationSnapshot, null, 2)}
                </pre>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-2">Immutable Audit Logs</h4>
              <div className="space-y-2">
                {(selectedSettlement.auditLogs || []).map((log) => (
                  <div key={log.id} className="rounded-lg border border-slate-200 p-2.5 text-xs flex justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-800 capitalize">
                        {log.action.replace(/_/g, ' ')} ({log.actorRole})
                      </p>
                      <p className="text-slate-600 mt-0.5">{log.notes || '—'}</p>
                    </div>
                    <div className="text-right text-slate-500 whitespace-nowrap">
                      <p className="font-semibold text-slate-800">{formatPrice(log.amount)}</p>
                      <p className="text-[11px]">{formatOrderDate(log.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <Button size="sm" variant="outline" onClick={() => setSelectedSettlement(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* APPROVE SETTLEMENT MODAL */}
      {approveTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Approve {approveTarget.settlementNumber}</h3>
            <form onSubmit={handleApproveSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Approved Amount (Requested: {formatPrice(approveTarget.requestedAmount)})
                </label>
                <input
                  type="number"
                  step="0.01"
                  max={approveTarget.requestedAmount}
                  value={approveAmount}
                  onChange={(e) => setApproveAmount(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
                <p className="text-[11px] text-slate-400 mt-1">If approving less than requested, the difference automatically unlocks back to seller available balance.</p>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Admin Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={approveNotes}
                  onChange={(e) => setApproveNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setApproveTarget(null)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={busy}>Approve Settlement</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REJECT SETTLEMENT MODAL */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Reject {rejectTarget.settlementNumber}</h3>
            <form onSubmit={handleRejectSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Rejection Reason (Mandatory)</label>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Explain why settlement is rejected (funds will unlock back to seller available balance)..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={busy}>Reject & Unlock Funds</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD PAYOUT MODAL */}
      {payoutTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Complete Payout • {payoutTarget.settlementNumber}
            </h3>
            <p className="text-xs text-slate-600">
              Amount to disburse: <span className="font-bold text-slate-900">{formatPrice(payoutTarget.approvedAmount ?? payoutTarget.requestedAmount)}</span>
            </p>
            <form onSubmit={handleCompletePayoutSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payout Method</label>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value as PayoutMethod)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="bank_transfer">Bank Transfer (NEFT / IMPS / RTGS)</option>
                  <option value="upi">UPI Transfer</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">UTR / Bank Transaction Reference</label>
                <input
                  type="text"
                  required
                  value={payoutRef}
                  onChange={(e) => setPayoutRef(e.target.value)}
                  placeholder="e.g. UTR334455667788"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payout Fee (INR, Optional)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={payoutFee}
                  onChange={(e) => setPayoutFee(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={payoutNotes}
                  onChange={(e) => setPayoutNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setPayoutTarget(null)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={busy}>Confirm Payout Settled</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADJUST SELLER BALANCE MODAL */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Auditable Ledger Adjustment • {adjustTarget.shopName}
            </h3>
            <form onSubmit={handleAdjustBalanceSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Adjustment Type</label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value as 'manual_adjustment' | 'refund_adjustment')}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="refund_adjustment">Refund Adjustment / Clawback</option>
                  <option value="manual_adjustment">Manual Balance Adjustment</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Signed Amount (INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    placeholder="-250 or +500"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Bucket</label>
                  <select
                    value={adjustBucket}
                    onChange={(e) => setAdjustBucket(e.target.value as 'available' | 'pending')}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="available">Available Balance</option>
                    <option value="pending">Pending Balance</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adjustAffectsPlatform}
                  onChange={(e) => setAdjustAffectsPlatform(e.target.checked)}
                />
                Record counter-entry in Deeda-Mart Platform Ledger
              </label>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mandatory Audit Reason</label>
                <textarea
                  rows={2}
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Reference order #, refund #, or dispute resolution..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setAdjustTarget(null)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={busy}>Record Ledger Entry</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SHOP COMMISSION RATE MODAL */}
      {shopRateTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Shop Commission Rate • {shopRateTarget.shopName}
            </h3>
            <form onSubmit={handleSaveShopRate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">New Commission Rate (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  required
                  value={shopRatePercent}
                  onChange={(e) => setShopRatePercent(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Audit Reason</label>
                <textarea
                  rows={2}
                  required
                  value={shopRateReason}
                  onChange={(e) => setShopRateReason(e.target.value)}
                  placeholder="Contract tier update or promotional fee rate..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setShopRateTarget(null)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={busy}>Update Shop Rate</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
