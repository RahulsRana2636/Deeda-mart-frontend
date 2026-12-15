'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Store,
  Users,
  UserCheck,
  IndianRupee,
  TrendingUp,
  Percent,
  AlertTriangle,
  RotateCcw,
  XCircle,
  CreditCard,
  ShieldCheck,
  PackageCheck,
  Landmark,
  ShieldAlert,
  Bell,
  ArrowRight,
  RefreshCw,
  Calendar,
  Award,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { StatsCardSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { useAdminStatsStore } from '@/features/admin/overview/store/useAdminStatsStore';
import { AdminSearchAnalyticsWidget } from '@/features/search';
import { formatPrice } from '@/features/orders/utils/order.utils';

type RangePreset = '7d' | '30d' | '90d' | 'all' | 'custom';

function computeDateBounds(preset: RangePreset, customFrom: string, customTo: string) {
  if (preset === 'all') return { dateFrom: undefined, dateTo: undefined };
  if (preset === 'custom') {
    return {
      dateFrom: customFrom ? `${customFrom}T00:00:00.000Z` : undefined,
      dateTo: customTo ? `${customTo}T23:59:59.999Z` : undefined,
    };
  }
  const days = preset === '7d' ? 7 : preset === '90d' ? 90 : 30;
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - days);
  return {
    dateFrom: from.toISOString(),
    dateTo: to.toISOString(),
  };
}

export const AdminOverviewView: React.FC = () => {
  const { analytics, loading, error, fetchAnalytics } = useAdminStatsStore();
  const [preset, setPreset] = useState<RangePreset>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  useEffect(() => {
    const bounds = computeDateBounds(preset, customFrom, customTo);
    if (preset === 'custom' && !bounds.dateFrom && !bounds.dateTo) return;
    void fetchAnalytics({ force: true, ...bounds });
  }, [preset, customFrom, customTo, fetchAnalytics]);

  const handleRefresh = () => {
    const bounds = computeDateBounds(preset, customFrom, customTo);
    void fetchAnalytics({ force: true, ...bounds });
  };

  const summary = analytics?.summary;
  const queues = analytics?.operationalQueues;
  const topProducts = analytics?.topProducts || [];
  const topShops = analytics?.topShops || [];
  const dailySeries = useMemo(
    () => analytics?.dailySeries || [],
    [analytics?.dailySeries],
  );

  const maxSeriesGmv = useMemo(() => {
    return Math.max(1, ...dailySeries.map((d) => Number(d.gmv || 0)));
  }, [dailySeries]);

  if (loading && !analytics) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Marketplace Analytics & Command Center"
          description="Executive GMV, commission, order health, top performers, and governance queues."
          breadcrumbs={[{ label: 'Console', href: '/admin' }, { label: 'Analytics & Overview' }]}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <StatsCardSkeleton key={i} />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketplace Analytics & Command Center"
        description="Real-time GMV, net revenue, commission earnings, payment health, and operational governance queues."
        breadcrumbs={[{ label: 'Console', href: '/admin' }, { label: 'Analytics & Overview' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs shadow-xs">
              {(['7d', '30d', '90d', 'all', 'custom'] as RangePreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    preset === p
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {p === 'all' ? 'All Time' : p === 'custom' ? 'Custom' : p.toUpperCase()}
                </button>
              ))}
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefresh}
              icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {preset === 'custom' && (
        <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-600 font-medium">
            <Calendar size={14} />
            <span>Custom Range:</span>
          </div>
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="h-8 px-2.5 border border-slate-300 rounded-md"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="h-8 px-2.5 border border-slate-300 rounded-md"
          />
        </div>
      )}

      {error && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary Financial & Order KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Orders"
          value={(summary?.totalOrders ?? 0).toLocaleString('en-IN')}
          icon={ShoppingBag}
          badge={`${summary?.paidOrders ?? 0} paid`}
          description={`${summary?.deliveredOrders ?? 0} delivered · ${summary?.cancelledOrders ?? 0} cancelled`}
        />
        <StatsCard
          title="Gross Merchandise Value"
          value={formatPrice(summary?.grossMerchandiseValue ?? 0)}
          icon={IndianRupee}
          description={`Settled GMV: ${formatPrice(summary?.paidGmv ?? 0)}`}
        />
        <StatsCard
          title="Net Revenue"
          value={formatPrice(summary?.netRevenue ?? 0)}
          icon={TrendingUp}
          description={`Platform Net Earnings: ${formatPrice(summary?.netPlatformRevenue ?? 0)}`}
        />
        <StatsCard
          title="Platform Commission"
          value={formatPrice(summary?.platformCommission ?? 0)}
          icon={Percent}
          badge="Ledger"
          description="Net commission earned after reversals"
        />
      </div>

      {/* Ecosystem & Risk Rate KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Total Customers"
          value={(summary?.totalCustomers ?? 0).toLocaleString('en-IN')}
          icon={Users}
          badge={`+${summary?.newCustomers ?? 0} new`}
          description={`All platform users: ${summary?.totalUsers ?? 0}`}
        />
        <StatsCard
          title="Active Sellers"
          value={(summary?.activeSellers ?? 0).toLocaleString('en-IN')}
          icon={UserCheck}
          description={`${summary?.totalShops ?? 0} total shops · ${summary?.totalProducts ?? 0} products`}
        />
        <StatsCard
          title="Failed Payments"
          value={(summary?.failedPayments?.count ?? 0).toLocaleString('en-IN')}
          icon={CreditCard}
          badge={`${summary?.failedPayments?.failureRatePercent ?? 0}%`}
          description={`${formatPrice(summary?.failedPayments?.totalAmount ?? 0)} · ${summary?.failedPayments?.attemptsCount ?? 0} failed attempts`}
        />
        <StatsCard
          title="Refund Rate"
          value={`${summary?.refundMetrics?.refundRatePercent ?? 0}%`}
          icon={RotateCcw}
          badge={`${summary?.refundMetrics?.refundedCount ?? 0} txns`}
          description={`Refunded: ${formatPrice(summary?.refundMetrics?.totalRefundedAmount ?? 0)}`}
        />
        <StatsCard
          title="Cancellation Rate"
          value={`${summary?.cancellationMetrics?.cancellationRatePercent ?? 0}%`}
          icon={XCircle}
          badge={`${summary?.cancellationMetrics?.cancelledOrdersCount ?? 0} orders`}
          description={`Cancelled value: ${formatPrice(summary?.cancellationMetrics?.cancelledAmount ?? 0)}`}
        />
      </div>

      {/* Operational Governance Action Queues */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Governance & Action Queues</h2>
            <p className="text-xs text-slate-500">Live items awaiting administrative review or resolution</p>
          </div>
          <Link href="/admin/settings" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
            Platform Settings →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {[
            {
              label: 'Shop KYC',
              count: queues?.pendingShopVerifications ?? 0,
              href: '/admin/shops/verification',
              icon: ShieldCheck,
              tone: 'indigo',
            },
            {
              label: 'Product Review',
              count: queues?.pendingProductModerations ?? 0,
              href: '/admin/products/moderation',
              icon: PackageCheck,
              tone: 'amber',
            },
            {
              label: 'Settlements',
              count: queues?.pendingSettlements ?? 0,
              href: '/admin/finance?tab=settlements',
              icon: Landmark,
              tone: 'emerald',
            },
            {
              label: 'Open Disputes',
              count: queues?.openDisputes ?? 0,
              href: '/admin/disputes',
              icon: ShieldAlert,
              tone: 'rose',
            },
            {
              label: 'Refund Alerts',
              count: queues?.refundExceptions ?? 0,
              href: '/admin/refunds',
              icon: RotateCcw,
              tone: 'orange',
            },
            {
              label: 'Failed Webhooks',
              count: queues?.failedWebhooks ?? 0,
              href: '/admin/payments',
              icon: CreditCard,
              tone: 'rose',
            },
            {
              label: 'Dead Emails',
              count: queues?.deadLetterEmails ?? 0,
              href: '/admin/notifications?tab=email-logs',
              icon: Bell,
              tone: 'slate',
            },
            {
              label: 'Outbox Alerts',
              count: queues?.deadLetterOutbox ?? 0,
              href: '/admin/notifications?tab=outbox',
              icon: AlertTriangle,
              tone: 'amber',
            },
          ].map((q) => (
            <Link
              key={q.label}
              href={q.href}
              className="group p-3 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-slate-500">
                <q.icon size={15} className="group-hover:text-indigo-600" />
                <span
                  className={`text-sm font-bold ${
                    q.count > 0 ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  {q.count}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-700 mt-2 truncate">{q.label}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* GMV & Order Volume Trend Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">GMV & Order Velocity Trend</h2>
            <p className="text-xs text-slate-500">Daily Gross Merchandise Value across selected window</p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" /> GMV (INR)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" /> Orders
            </span>
          </div>
        </div>

        {dailySeries.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-xs text-slate-400">
            No time-series data available for this period.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <div className="min-w-[600px] h-48 flex items-end gap-1.5 pt-6 pb-2 border-b border-slate-200">
              {dailySeries.map((point) => {
                const heightPct = Math.max(4, Math.round((Number(point.gmv || 0) / maxSeriesGmv) * 100));
                return (
                  <div
                    key={point.date}
                    className="flex-1 flex flex-col items-center justify-end h-full group relative"
                  >
                    <div className="hidden group-hover:flex flex-col items-center absolute -top-2 z-10 bg-slate-900 text-white text-[10px] px-2 py-1 rounded shadow-md whitespace-nowrap pointer-events-none">
                      <span className="font-semibold">{point.date}</span>
                      <span>GMV: {formatPrice(point.gmv)}</span>
                      <span>Orders: {point.orders} · Cancels: {point.cancellations}</span>
                    </div>
                    <div
                      className="w-full max-w-[26px] rounded-t bg-indigo-600/85 hover:bg-indigo-600 transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 mt-1.5">
              <span>{dailySeries[0]?.date}</span>
              <span>{dailySeries[Math.floor(dailySeries.length / 2)]?.date}</span>
              <span>{dailySeries[dailySeries.length - 1]?.date}</span>
            </div>
          </div>
        )}
      </div>

      {/* Top Products & Top Shops Leaderboards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Top Products</h2>
              <p className="text-xs text-slate-500">Best performing SKUs by revenue & units sold</p>
            </div>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              <span>Catalog</span>
              <ArrowRight size={13} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase">
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-4 py-2.5 text-right">Units</th>
                  <th className="px-4 py-2.5 text-right">Orders</th>
                  <th className="px-4 py-2.5 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      No product sales recorded in this period.
                    </td>
                  </tr>
                ) : (
                  topProducts.map((tp, idx) => (
                    <tr key={`${tp.productId || tp.productName}-${idx}`} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="text-[11px] font-bold text-slate-400 w-4">{idx + 1}</span>
                          <div className="w-8 h-8 rounded bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {tp.imageUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={tp.imageUrl} alt={tp.productName} className="w-full h-full object-cover" />
                            ) : (
                              <ShoppingBag size={14} className="text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate max-w-[190px]">{tp.productName}</p>
                            <p className="text-[10px] text-slate-500 truncate">
                              {tp.shopName || 'Marketplace'} {tp.category ? `· ${tp.category}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium text-slate-700">{tp.unitsSold}</td>
                      <td className="px-4 py-2.5 text-right text-slate-600">{tp.ordersCount}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                        {formatPrice(tp.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Shops */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Top Shops</h2>
              <p className="text-xs text-slate-500">Leading storefronts by GMV and commission</p>
            </div>
            <Link
              href="/admin/shops"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              <span>All Shops</span>
              <ArrowRight size={13} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase">
                  <th className="px-4 py-2.5">Storefront</th>
                  <th className="px-4 py-2.5 text-right">Orders</th>
                  <th className="px-4 py-2.5 text-right">GMV</th>
                  <th className="px-4 py-2.5 text-right">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topShops.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      No shop orders recorded in this period.
                    </td>
                  </tr>
                ) : (
                  topShops.map((ts, idx) => (
                    <tr key={ts.shopId} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="text-[11px] font-bold text-slate-400 w-4">{idx + 1}</span>
                          <div className="w-8 h-8 rounded bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                            <Store size={14} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-slate-900 truncate max-w-[160px]">{ts.shopName}</p>
                              <Badge
                                variant={ts.verificationStatus === 'verified' ? 'success' : 'warning'}
                                size="sm"
                              >
                                {ts.verificationStatus}
                              </Badge>
                            </div>
                            <p className="text-[10px] text-slate-500 flex items-center gap-1">
                              <span>{ts.category || 'Retail'}</span>
                              {ts.averageRating > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-amber-600">
                                  · <Award size={10} /> {Number(ts.averageRating).toFixed(1)}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-600">{ts.ordersCount}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                        {formatPrice(ts.gmv)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                        {formatPrice(ts.commissionEarned)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Phase 14: Search & Discovery Insights */}
      <AdminSearchAnalyticsWidget days={preset === '7d' ? 7 : preset === '90d' ? 90 : 30} />
    </div>
  );
};

export default AdminOverviewView;
