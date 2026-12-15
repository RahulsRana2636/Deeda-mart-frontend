'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  Clock,
  Lock,
  CheckCircle2,
  TrendingUp,
  RefreshCw,
  Download,
  Plus,
  Building2,
  Smartphone,
  Trash2,
  Star,
  AlertTriangle,
  ArrowUpRight,
  XCircle,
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
  CommissionReportRow,
  CommissionReportTotals,
  PayoutAccountType,
  SellerBalance,
  SellerLedgerEntry,
  SellerPayoutAccount,
  SettlementRequest,
} from '../types/finance.types';
import { FinanceStatusBadge, LedgerTypeBadge } from './FinanceBadges';

type SellerTab = 'ledger' | 'settlements' | 'accounts' | 'reports';

export const ShopkeeperFinanceView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SellerTab>('ledger');
  const [selectedShopId, setSelectedShopId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [balances, setBalances] = useState<SellerBalance[]>([]);
  const [ledger, setLedger] = useState<SellerLedgerEntry[]>([]);
  const [ledgerTotal, setLedgerTotal] = useState(0);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerTotalPages, setLedgerTotalPages] = useState(1);
  const [ledgerEntryFilter, setLedgerEntryFilter] = useState('all');
  const [ledgerSearch, setLedgerSearch] = useState('');

  const [payoutAccounts, setPayoutAccounts] = useState<SellerPayoutAccount[]>([]);
  const [settlements, setSettlements] = useState<SettlementRequest[]>([]);
  const [minSettlement, setMinSettlement] = useState(500);
  const [maxSettlement, setMaxSettlement] = useState(500000);

  const [reportRows, setReportRows] = useState<CommissionReportRow[]>([]);
  const [reportTotals, setReportTotals] = useState<CommissionReportTotals | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modals
  const [showSettlementModal, setShowSettlementModal] = useState(false);
  const [stlShopId, setStlShopId] = useState('');
  const [stlAccountId, setStlAccountId] = useState('');
  const [stlAmount, setStlAmount] = useState('');
  const [stlNotes, setStlNotes] = useState('');
  const [submittingStl, setSubmittingStl] = useState(false);

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [acctShopId, setAcctShopId] = useState('');
  const [acctType, setAcctType] = useState<PayoutAccountType>('bank_account');
  const [acctHolder, setAcctHolder] = useState('');
  const [acctBankName, setAcctBankName] = useState('');
  const [acctNumber, setAcctNumber] = useState('');
  const [acctIfsc, setAcctIfsc] = useState('');
  const [acctUpi, setAcctUpi] = useState('');
  const [submittingAcct, setSubmittingAcct] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await financeApi.getSellerOverview({
        shopId: selectedShopId || undefined,
        page: 1,
        limit: 20,
      });
      setBalances(data.balances || []);
      setLedger(data.ledger || []);
      setLedgerTotal(data.ledgerPagination?.total || 0);
      setLedgerTotalPages(data.ledgerPagination?.totalPages || 1);
      setLedgerPage(1);
      setPayoutAccounts(data.payoutAccounts || []);
      setSettlements(data.recentSettlements || []);
      setMinSettlement(data.settings?.minSettlementAmount ?? 500);
      setMaxSettlement(data.settings?.maxSettlementAmount ?? 500000);

      if (!stlShopId && data.balances?.length) {
        setStlShopId(data.balances[0].shopId);
        setAcctShopId(data.balances[0].shopId);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load seller finances.');
    } finally {
      setLoading(false);
    }
  }, [selectedShopId, stlShopId]);

  const loadFilteredLedger = useCallback(
    async (pageNum = 1) => {
      try {
        const res = await financeApi.getSellerLedger({
          shopId: selectedShopId || undefined,
          entryType: ledgerEntryFilter !== 'all' ? ledgerEntryFilter : undefined,
          search: ledgerSearch.trim() || undefined,
          dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
          dateTo: dateTo ? new Date(`${dateTo}T23:59:59`).toISOString() : undefined,
          page: pageNum,
          limit: 20,
        });
        setLedger(res.items || []);
        setLedgerTotal(res.total || 0);
        setLedgerPage(res.page || 1);
        setLedgerTotalPages(res.totalPages || 1);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to filter ledger.');
      }
    },
    [selectedShopId, ledgerEntryFilter, ledgerSearch, dateFrom, dateTo],
  );

  const loadCommissionReport = useCallback(async () => {
    try {
      const res = await financeApi.getSellerCommissionReport({
        shopId: selectedShopId || undefined,
        dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
        dateTo: dateTo ? new Date(`${dateTo}T23:59:59`).toISOString() : undefined,
      });
      setReportRows(res.rows || []);
      setReportTotals(res.totals || null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load commission breakdown.');
    }
  }, [selectedShopId, dateFrom, dateTo]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === 'reports') {
      void loadCommissionReport();
    }
  }, [activeTab, loadCommissionReport]);

  const totals = useMemo(
    () =>
      balances.reduce(
        (acc, b) => ({
          available: acc.available + b.availableBalance,
          pending: acc.pending + b.pendingBalance,
          locked: acc.locked + b.lockedSettlementBalance,
          settled: acc.settled + b.totalSettled,
          gross: acc.gross + b.totalGrossSales,
          commission: acc.commission + b.totalCommissionCharged,
          refunded: acc.refunded + b.totalRefunded,
          commReversed: acc.commReversed + b.totalCommissionReversed,
        }),
        {
          available: 0,
          pending: 0,
          locked: 0,
          settled: 0,
          gross: 0,
          commission: 0,
          refunded: 0,
          commReversed: 0,
        },
      ),
    [balances],
  );

  const selectedShopBalance = balances.find((b) => b.shopId === stlShopId) || balances[0];
  const shopAccountsForModal = payoutAccounts.filter((a) => !stlShopId || a.shopId === stlShopId);

  const handleOpenSettlementModal = () => {
    const defaultShop = selectedShopId || balances[0]?.shopId || '';
    setStlShopId(defaultShop);
    const bal = balances.find((b) => b.shopId === defaultShop);
    setStlAmount(bal && bal.availableBalance > 0 ? String(bal.availableBalance) : '');
    const primaryAcct = payoutAccounts.find(
      (a) => a.shopId === defaultShop && a.isPrimary && a.verificationStatus !== 'rejected',
    ) || payoutAccounts.find((a) => a.shopId === defaultShop && a.verificationStatus !== 'rejected');
    setStlAccountId(primaryAcct?.id || '');
    setStlNotes('');
    setShowSettlementModal(true);
  };

  const handleRequestSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stlShopId) {
      toast.error('Please select a shop.');
      return;
    }
    const amt = Number(stlAmount);
    if (!amt || amt <= 0) {
      toast.error('Please enter a valid settlement amount.');
      return;
    }
    setSubmittingStl(true);
    try {
      await financeApi.requestSettlement(
        {
          shopId: stlShopId,
          payoutAccountId: stlAccountId || undefined,
          requestedAmount: amt,
          sellerNotes: stlNotes.trim() || undefined,
        },
        generateIdempotencyKey(),
      );
      toast.success('Settlement request submitted for admin approval.');
      setShowSettlementModal(false);
      await loadOverview();
      setActiveTab('settlements');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Settlement request failed.');
    } finally {
      setSubmittingStl(false);
    }
  };

  const handleCancelSettlement = async (settlementId: string) => {
    setBusyId(settlementId);
    try {
      await financeApi.cancelSettlement(settlementId, 'Cancelled by seller');
      toast.success('Settlement request cancelled and funds released back to available balance.');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel settlement.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetShop = acctShopId || balances[0]?.shopId || '';
    if (!targetShop) {
      toast.error('No shop found for this account.');
      return;
    }
    setSubmittingAcct(true);
    try {
      await financeApi.addPayoutAccount({
        shopId: targetShop,
        accountType: acctType,
        accountHolderName: acctHolder.trim(),
        bankName: acctType === 'bank_account' ? acctBankName.trim() : undefined,
        accountNumber: acctType === 'bank_account' ? acctNumber.trim() : undefined,
        ifscCode: acctType === 'bank_account' ? acctIfsc.trim().toUpperCase() : undefined,
        upiId: acctType === 'upi' ? acctUpi.trim().toLowerCase() : undefined,
      });
      toast.success('Payout destination added.');
      setShowAccountModal(false);
      setAcctHolder('');
      setAcctBankName('');
      setAcctNumber('');
      setAcctIfsc('');
      setAcctUpi('');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save payout account.');
    } finally {
      setSubmittingAcct(false);
    }
  };

  const handleSetPrimary = async (accountId: string) => {
    setBusyId(accountId);
    try {
      await financeApi.setPrimaryPayoutAccount(accountId);
      toast.success('Primary payout account updated.');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to set primary account.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    setBusyId(accountId);
    try {
      await financeApi.deletePayoutAccount(accountId);
      toast.success('Payout account removed.');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove payout account.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportLedgerCsv = () => {
    if (ledger.length === 0) return;
    downloadCsvFile(
      `seller-ledger-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Shop', 'EntryType', 'Gross', 'Commission', 'NetImpact', 'BalanceAfter', 'Currency', 'Notes'],
      ledger.map((e) => [
        e.createdAt,
        e.shopName || e.shopId,
        e.entryType,
        e.grossAmount,
        e.commissionAmount,
        e.netAmount,
        e.balanceAfter,
        e.currency,
        e.notes || '',
      ]),
    );
  };

  const handleExportReportCsv = () => {
    if (reportRows.length === 0) return;
    downloadCsvFile(
      `seller-commission-report-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Shop', 'CommissionRateBps', 'Orders', 'GrossSales', 'PlatformSubsidies', 'GrossCommission', 'Refunded', 'CommissionReversed', 'NetCommission', 'NetSellerEarnings'],
      reportRows.map((r) => [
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
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Seller Earnings, Ledger & Settlements"
          description="Monitor pending and available balances, immutable ledger entries, commission deductions, and payout settlements."
        />
        <div className="flex flex-wrap items-center gap-2">
          {balances.length > 1 && (
            <select
              value={selectedShopId}
              onChange={(e) => setSelectedShopId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="">All My Shops</option>
              {balances.map((b) => (
                <option key={b.shopId} value={b.shopId}>
                  {b.shopName || b.shopId}
                </option>
              ))}
            </select>
          )}
          <Button size="sm" variant="outline" onClick={() => void loadOverview()} icon={<RefreshCw size={14} />}>
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={handleOpenSettlementModal}
            disabled={totals.available <= 0}
            icon={<ArrowUpRight size={14} />}
          >
            Request Settlement
          </Button>
        </div>
      </div>

      {totals.available < 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-start gap-3 text-xs text-rose-800">
          <AlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Negative Balance / Refund Clawback Active ({formatPrice(totals.available)})</p>
            <p className="mt-0.5 text-rose-700">
              Post-delivery refunds exceeded your available payout balance. New settlement requests are paused until upcoming order deliveries offset this deficit.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border border-emerald-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Available for Payout</span>
                <Wallet size={15} className="text-emerald-600" />
              </div>
              <p className={`text-2xl font-bold mt-1 ${totals.available < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                {formatPrice(totals.available)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Min payout: {formatPrice(minSettlement)}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Pending Balance</span>
                <Clock size={15} className="text-amber-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(totals.pending)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Unlocks upon order delivery</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Locked in Settlements</span>
                <Lock size={15} className="text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(totals.locked)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Reserved for pending payouts</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Completed Settlements</span>
                <CheckCircle2 size={15} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(totals.settled)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Cumulative bank/UPI payouts</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Gross Sales & Commission</span>
                <TrendingUp size={15} className="text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(totals.gross)}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Net Comm: {formatPrice(Math.max(0, totals.commission - totals.commReversed))} • Refunded: {formatPrice(totals.refunded)}
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
            {(
              [
                { id: 'ledger', label: `Seller Ledger (${ledgerTotal})` },
                { id: 'settlements', label: `Settlement Requests (${settlements.length})` },
                { id: 'accounts', label: `Payout Accounts (${payoutAccounts.length})` },
                { id: 'reports', label: 'Commission & Refund Breakdown' },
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

          {/* TAB 1: IMMUTABLE LEDGER */}
          {activeTab === 'ledger' && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Immutable Seller Ledger</h3>
                  <p className="text-[11px] text-slate-500">Append-only financial history of credits, commissions, refunds, holds, and payouts.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={ledgerSearch}
                    onChange={(e) => setLedgerSearch(e.target.value)}
                    placeholder="Search notes..."
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={ledgerEntryFilter}
                    onChange={(e) => setLedgerEntryFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">All Entry Types</option>
                    <option value="order_credit">Order Credit</option>
                    <option value="dispute_release">Delivery Release</option>
                    <option value="refund_debit">Refund Debit</option>
                    <option value="commission_reversal_credit">Commission Reversal</option>
                    <option value="settlement_hold">Settlement Hold</option>
                    <option value="settlement_release">Settlement Release</option>
                    <option value="payout_debit">Payout Debit</option>
                    <option value="manual_adjustment">Manual Adjustment</option>
                    <option value="refund_adjustment">Refund Adjustment</option>
                  </select>
                  <Button size="sm" variant="outline" onClick={() => void loadFilteredLedger(1)}>
                    Apply
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleExportLedgerCsv} icon={<Download size={13} />}>
                    CSV
                  </Button>
                </div>
              </div>

              {ledger.length === 0 ? (
                <p className="text-xs text-slate-400 italic text-center py-10">No ledger entries match your filter.</p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Date</th>
                          <th className="px-4 py-2.5 font-semibold">Shop</th>
                          <th className="px-4 py-2.5 font-semibold">Entry Type</th>
                          <th className="px-4 py-2.5 font-semibold">Gross</th>
                          <th className="px-4 py-2.5 font-semibold">Commission</th>
                          <th className="px-4 py-2.5 font-semibold">Net Impact</th>
                          <th className="px-4 py-2.5 font-semibold">Equity After</th>
                          <th className="px-4 py-2.5 font-semibold">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ledger.map((e) => (
                          <tr key={e.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{formatOrderDate(e.createdAt)}</td>
                            <td className="px-4 py-2.5 font-medium text-slate-700">{e.shopName || '—'}</td>
                            <td className="px-4 py-2.5">
                              <LedgerTypeBadge entryType={e.entryType} />
                            </td>
                            <td className="px-4 py-2.5">{formatPrice(e.grossAmount)}</td>
                            <td className="px-4 py-2.5">{formatPrice(e.commissionAmount)}</td>
                            <td className={`px-4 py-2.5 font-bold ${e.netAmount > 0 ? 'text-emerald-700' : e.netAmount < 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                              {e.netAmount > 0 ? '+' : ''}
                              {formatPrice(e.netAmount)}
                            </td>
                            <td className="px-4 py-2.5 font-medium text-slate-800">{formatPrice(e.balanceAfter)}</td>
                            <td className="px-4 py-2.5 text-slate-600 max-w-xs truncate" title={e.notes || ''}>
                              {e.notes || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {ledgerTotalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50 text-xs">
                      <span className="text-slate-500">
                        Page {ledgerPage} of {ledgerTotalPages} ({ledgerTotal} entries)
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={ledgerPage <= 1}
                          onClick={() => void loadFilteredLedger(ledgerPage - 1)}
                        >
                          Previous
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={ledgerPage >= ledgerTotalPages}
                          onClick={() => void loadFilteredLedger(ledgerPage + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 2: SETTLEMENT REQUESTS & COMPLETED SETTLEMENTS */}
          {activeTab === 'settlements' && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Settlement Requests & Payout History</h3>
                  <p className="text-[11px] text-slate-500">Track requested, approved, and completed bank/UPI payouts.</p>
                </div>
                <Button size="sm" onClick={handleOpenSettlementModal} disabled={totals.available <= 0} icon={<Plus size={14} />}>
                  New Settlement Request
                </Button>
              </div>
              {settlements.length === 0 ? (
                <p className="text-xs text-slate-400 italic text-center py-10">No settlement requests submitted yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Settlement #</th>
                        <th className="px-4 py-2.5 font-semibold">Shop</th>
                        <th className="px-4 py-2.5 font-semibold">Destination</th>
                        <th className="px-4 py-2.5 font-semibold">Requested</th>
                        <th className="px-4 py-2.5 font-semibold">Approved / Paid</th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                        <th className="px-4 py-2.5 font-semibold">UTR / Reference</th>
                        <th className="px-4 py-2.5 font-semibold">Date</th>
                        <th className="px-4 py-2.5 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {settlements.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-bold text-slate-900">{s.settlementNumber}</td>
                          <td className="px-4 py-2.5">{s.shopName || '—'}</td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {s.payoutDestinationSnapshot?.upiId
                              ? `UPI: ${s.payoutDestinationSnapshot.upiId}`
                              : s.payoutDestinationSnapshot?.accountNumberMasked
                                ? `${s.payoutDestinationSnapshot.bankName || 'Bank'} (${s.payoutDestinationSnapshot.accountNumberMasked})`
                                : s.payoutMethod}
                          </td>
                          <td className="px-4 py-2.5 font-semibold">{formatPrice(s.requestedAmount)}</td>
                          <td className="px-4 py-2.5 font-semibold text-emerald-700">
                            {s.approvedAmount !== null ? formatPrice(s.netPayoutAmount || s.approvedAmount) : '—'}
                          </td>
                          <td className="px-4 py-2.5">
                            <FinanceStatusBadge status={s.status} />
                            {s.rejectionReason && (
                              <p className="text-[10px] text-rose-600 mt-0.5">{s.rejectionReason}</p>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700">
                            {s.payoutReference || '—'}
                          </td>
                          <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                            {formatOrderDate(s.settledAt || s.createdAt)}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            {s.status === 'requested' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === s.id}
                                onClick={() => void handleCancelSettlement(s.id)}
                                icon={<XCircle size={13} />}
                              >
                                Cancel
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PAYOUT ACCOUNTS */}
          {activeTab === 'accounts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Payout Destinations (Bank / UPI)</h3>
                  <p className="text-xs text-slate-500">Manage where Deeda-Mart transfers your approved settlement payouts.</p>
                </div>
                <Button size="sm" onClick={() => setShowAccountModal(true)} icon={<Plus size={14} />}>
                  Add Payout Account
                </Button>
              </div>

              {payoutAccounts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                  No payout Bank or UPI accounts added yet. Add one before requesting a settlement.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {payoutAccounts.map((a) => (
                    <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            {a.accountType === 'upi' ? <Smartphone size={18} /> : <Building2 size={18} />}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{a.accountHolderName}</p>
                            <p className="text-[11px] text-slate-500">{a.shopName || 'Shop'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {a.isPrimary && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Primary
                            </span>
                          )}
                          <FinanceStatusBadge status={a.verificationStatus} />
                        </div>
                      </div>

                      <div className="text-xs text-slate-700 space-y-1 bg-slate-50 rounded-lg p-3">
                        {a.accountType === 'bank_account' ? (
                          <>
                            <p><span className="text-slate-500">Bank:</span> {a.bankName}</p>
                            <p><span className="text-slate-500">Account:</span> <span className="font-mono">{a.accountNumberMasked}</span></p>
                            <p><span className="text-slate-500">IFSC:</span> <span className="font-mono">{a.ifscCode}</span></p>
                          </>
                        ) : (
                          <p><span className="text-slate-500">UPI ID:</span> <span className="font-mono">{a.upiId}</span></p>
                        )}
                        {a.rejectionReason && (
                          <p className="text-rose-600 text-[11px]">Rejection: {a.rejectionReason}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        {!a.isPrimary && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === a.id}
                            onClick={() => void handleSetPrimary(a.id)}
                            icon={<Star size={13} />}
                          >
                            Set Primary
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === a.id}
                          onClick={() => void handleDeleteAccount(a.id)}
                          icon={<Trash2 size={13} />}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: COMMISSION & REFUND BREAKDOWN */}
          {activeTab === 'reports' && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Shop Commission & Refund Adjustments Report</h3>
                  <p className="text-[11px] text-slate-500">Reconciled directly from immutable ledger credits, commissions, and refund debits.</p>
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
                  <Button size="sm" variant="outline" onClick={() => void loadCommissionReport()}>
                    Filter
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleExportReportCsv} icon={<Download size={13} />}>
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
                      <th className="px-4 py-2.5 font-semibold">Platform Subsidies</th>
                      <th className="px-4 py-2.5 font-semibold">Gross Comm.</th>
                      <th className="px-4 py-2.5 font-semibold">Refunds</th>
                      <th className="px-4 py-2.5 font-semibold">Comm. Reversed</th>
                      <th className="px-4 py-2.5 font-semibold">Net Commission</th>
                      <th className="px-4 py-2.5 font-semibold">Net Seller Earnings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportRows.map((r) => (
                      <tr key={r.shopId}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{r.shopName}</td>
                        <td className="px-4 py-2.5">{(r.currentRateBps / 100).toFixed(2)}%</td>
                        <td className="px-4 py-2.5">{r.ordersCount}</td>
                        <td className="px-4 py-2.5">{formatPrice(r.grossSales)}</td>
                        <td className="px-4 py-2.5 text-indigo-700">{formatPrice(r.platformSubsidies)}</td>
                        <td className="px-4 py-2.5">{formatPrice(r.grossCommission)}</td>
                        <td className="px-4 py-2.5 text-rose-600">{formatPrice(r.refundedAmount)}</td>
                        <td className="px-4 py-2.5 text-emerald-700">{formatPrice(r.commissionReversed)}</td>
                        <td className="px-4 py-2.5 font-semibold">{formatPrice(r.netCommissionEarned)}</td>
                        <td className="px-4 py-2.5 font-bold text-emerald-700">{formatPrice(r.netSellerEarnings)}</td>
                      </tr>
                    ))}
                    {reportTotals && (
                      <tr className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                        <td className="px-4 py-2.5">TOTAL</td>
                        <td className="px-4 py-2.5">—</td>
                        <td className="px-4 py-2.5">{reportTotals.ordersCount}</td>
                        <td className="px-4 py-2.5">{formatPrice(reportTotals.grossSales)}</td>
                        <td className="px-4 py-2.5">{formatPrice(reportTotals.platformSubsidies)}</td>
                        <td className="px-4 py-2.5">{formatPrice(reportTotals.grossCommission)}</td>
                        <td className="px-4 py-2.5">{formatPrice(reportTotals.refundedAmount)}</td>
                        <td className="px-4 py-2.5">{formatPrice(reportTotals.commissionReversed)}</td>
                        <td className="px-4 py-2.5">{formatPrice(reportTotals.netCommissionEarned)}</td>
                        <td className="px-4 py-2.5 text-emerald-700">{formatPrice(reportTotals.netSellerEarnings)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* REQUEST SETTLEMENT MODAL */}
      {showSettlementModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Request Settlement Payout</h3>
            <form onSubmit={handleRequestSettlement} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Shop</label>
                <select
                  value={stlShopId}
                  onChange={(e) => {
                    setStlShopId(e.target.value);
                    const b = balances.find((x) => x.shopId === e.target.value);
                    setStlAmount(b && b.availableBalance > 0 ? String(b.availableBalance) : '');
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {balances.map((b) => (
                    <option key={b.shopId} value={b.shopId}>
                      {b.shopName || b.shopId} (Avail: {formatPrice(b.availableBalance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payout Destination</label>
                {shopAccountsForModal.length === 0 ? (
                  <p className="text-rose-600 text-[11px]">
                    No active payout account for this shop. Add a Bank or UPI account first.
                  </p>
                ) : (
                  <select
                    value={stlAccountId}
                    onChange={(e) => setStlAccountId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {shopAccountsForModal.map((a) => (
                      <option key={a.id} value={a.id} disabled={a.verificationStatus === 'rejected'}>
                        {a.accountType === 'upi'
                          ? `UPI: ${a.upiId}`
                          : `${a.bankName} (${a.accountNumberMasked})`}
                        {a.isPrimary ? ' [Primary]' : ''} ({a.verificationStatus})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Amount (INR) — Max {formatPrice(selectedShopBalance?.availableBalance || 0)}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={minSettlement}
                  max={Math.min(maxSettlement, Math.max(0, selectedShopBalance?.availableBalance || 0))}
                  value={stlAmount}
                  onChange={(e) => setStlAmount(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Range: {formatPrice(minSettlement)} to {formatPrice(maxSettlement)}. Funds move to locked settlement balance until processed.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={stlNotes}
                  onChange={(e) => setStlNotes(e.target.value)}
                  placeholder="Invoice or settlement cycle notes..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowSettlementModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={submittingStl || shopAccountsForModal.length === 0}>
                  {submittingStl ? 'Submitting...' : 'Submit Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD PAYOUT ACCOUNT MODAL */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add Payout Account</h3>
            <form onSubmit={handleSaveAccount} className="space-y-3 text-xs">
              {balances.length > 0 && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shop</label>
                  <select
                    value={acctShopId || balances[0]?.shopId}
                    onChange={(e) => setAcctShopId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {balances.map((b) => (
                      <option key={b.shopId} value={b.shopId}>
                        {b.shopName || b.shopId}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAcctType('bank_account')}
                    className={`py-2 rounded-lg border font-semibold cursor-pointer ${
                      acctType === 'bank_account'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Bank Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setAcctType('upi')}
                    className={`py-2 rounded-lg border font-semibold cursor-pointer ${
                      acctType === 'upi'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    UPI ID
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Holder Name</label>
                <input
                  type="text"
                  required
                  value={acctHolder}
                  onChange={(e) => setAcctHolder(e.target.value)}
                  placeholder="Legal business or proprietor name"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              {acctType === 'bank_account' ? (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Bank Name</label>
                    <input
                      type="text"
                      required
                      value={acctBankName}
                      onChange={(e) => setAcctBankName(e.target.value)}
                      placeholder="e.g. HDFC Bank"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Account Number</label>
                    <input
                      type="text"
                      required
                      value={acctNumber}
                      onChange={(e) => setAcctNumber(e.target.value)}
                      placeholder="9-18 digit account number"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      required
                      value={acctIfsc}
                      onChange={(e) => setAcctIfsc(e.target.value.toUpperCase())}
                      placeholder="e.g. HDFC0001234"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono uppercase"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">UPI ID</label>
                  <input
                    type="text"
                    required
                    value={acctUpi}
                    onChange={(e) => setAcctUpi(e.target.value)}
                    placeholder="e.g. store@okhdfcbank"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAccountModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={submittingAcct}>
                  {submittingAcct ? 'Saving...' : 'Save Account'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
