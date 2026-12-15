'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  TicketPercent,
  CheckCircle2,
  Clock,
  Sparkles,
  Store,
  UserCheck,
  Copy,
  Check,
  ArrowRight,
  Search,
  History,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import StatsCard from '@/components/ui/StatsCard';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { couponApi } from '../services/couponApi';
import { useCouponStore } from '../store/useCouponStore';
import type {
  CustomerCouponHistoryItem,
  CustomerExpiredCoupon,
  EligibleCoupon,
  MyCouponsOverview,
} from '../types/coupon.types';

type TabKey = 'available' | 'used' | 'expired';

function formatDiscountBadge(
  discountType: 'fixed' | 'percentage',
  discountValue: number,
  maxDiscountAmount: number | null,
): string {
  if (discountType === 'fixed') {
    return `FLAT ₹${Number(discountValue).toLocaleString('en-IN')} OFF`;
  }
  const cap = maxDiscountAmount
    ? ` up to ₹${Number(maxDiscountAmount).toLocaleString('en-IN')}`
    : '';
  return `${Number(discountValue)}% OFF${cap}`;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return 'No expiry';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const CustomerMyCouponsView: React.FC = () => {
  const router = useRouter();
  const { user, isInitialized, openAuthModal } = useAuthStore();
  const { appliedCouponCode, applyCoupon } = useCouponStore();

  const [overview, setOverview] = useState<MyCouponsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('available');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [applyingCode, setApplyingCode] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await couponApi.getMyCoupons();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your coupons.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isInitialized && user) {
      void loadOverview();
    } else if (isInitialized && !user) {
      setLoading(false);
    }
  }, [isInitialized, user, loadOverview]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Copied ${code} to clipboard`);
      setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 2000);
    } catch {
      toast.info(`Coupon code: ${code}`);
    }
  };

  const handleApplyToCart = async (coupon: EligibleCoupon) => {
    setApplyingCode(coupon.code);
    try {
      const applied = await applyCoupon(coupon.code);
      toast.success(
        `Coupon ${applied.code} applied! Saving ₹${applied.discountAmount.toLocaleString('en-IN')}.`,
      );
      router.push('/cart');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to apply coupon.';
      toast.error(msg);
    } finally {
      setApplyingCode(null);
    }
  };

  const query = searchQuery.trim().toLowerCase();

  const filteredAvailable = useMemo(() => {
    const list = overview?.available || [];
    if (!query) return list;
    return list.filter(
      (c) =>
        c.code.toLowerCase().includes(query) ||
        c.title.toLowerCase().includes(query) ||
        (c.shopName || '').toLowerCase().includes(query),
    );
  }, [overview?.available, query]);

  const filteredUsed = useMemo(() => {
    const list = overview?.used || [];
    if (!query) return list;
    return list.filter(
      (r) =>
        r.code.toLowerCase().includes(query) ||
        (r.title || '').toLowerCase().includes(query) ||
        (r.orderNumber || '').toLowerCase().includes(query) ||
        (r.shopName || '').toLowerCase().includes(query),
    );
  }, [overview?.used, query]);

  const filteredExpired = useMemo(() => {
    const list = overview?.expired || [];
    if (!query) return list;
    return list.filter(
      (c) =>
        c.code.toLowerCase().includes(query) ||
        c.title.toLowerCase().includes(query) ||
        (c.shopName || '').toLowerCase().includes(query),
    );
  }, [overview?.expired, query]);

  if (isInitialized && !user) {
    return (
      <div className="max-w-lg mx-auto my-10">
        <EmptyState
          icon={Lock}
          title="Sign in to view your coupons"
          description="Log in to see personalized offers, shop promotions, used coupon savings, and expired rewards."
          actionLabel="Sign In"
          onAction={openAuthModal}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-lg mx-auto my-10">
        <EmptyState
          icon={AlertCircle}
          title="Unable to load coupons"
          description={error}
          actionLabel="Try Again"
          onAction={() => void loadOverview()}
        />
      </div>
    );
  }

  const summary = overview?.summary || {
    availableCount: 0,
    usedCount: 0,
    expiredCount: 0,
    totalSaved: 0,
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Available Coupons"
          value={summary.availableCount}
          icon={TicketPercent}
          description="Active offers you can apply"
        />
        <StatsCard
          title="Coupons Used"
          value={summary.usedCount}
          icon={CheckCircle2}
          description="Orders placed with promo codes"
        />
        <StatsCard
          title="Total Coupon Savings"
          value={`₹${summary.totalSaved.toLocaleString('en-IN')}`}
          icon={Sparkles}
          description="Lifetime discount saved"
        />
        <StatsCard
          title="Expired Coupons"
          value={summary.expiredCount}
          icon={Clock}
          description="Past promotional offers"
        />
      </div>

      {/* Tabs + Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg w-fit">
            {(
              [
                { key: 'available', label: 'Available', count: overview?.available.length ?? 0 },
                { key: 'used', label: 'Used & History', count: overview?.used.length ?? 0 },
                { key: 'expired', label: 'Expired', count: overview?.expired.length ?? 0 },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'bg-slate-200/80 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, shop, or order #..."
              className="w-full h-9 pl-8 pr-3 text-xs rounded-lg border border-slate-200 focus:border-indigo-500 outline-none"
            />
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-4 sm:p-6">
          {activeTab === 'available' && (
            filteredAvailable.length === 0 ? (
              <EmptyState
                icon={TicketPercent}
                title="No available coupons found"
                description={
                  query
                    ? 'Try clearing your search filter to see all active coupons.'
                    : 'Check back soon for new platform-wide and shop offers.'
                }
                actionLabel="Explore Marketplace"
                actionHref="/"
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredAvailable.map((coupon: EligibleCoupon) => {
                  const isCopied = copiedCode === coupon.code;
                  const isApplied = appliedCouponCode === coupon.code;

                  return (
                    <div
                      key={coupon.couponId}
                      className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-4 hover:border-indigo-300 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 border-dashed">
                              {coupon.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyCode(coupon.code)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-indigo-600 cursor-pointer"
                              title="Copy coupon code"
                            >
                              {isCopied ? (
                                <>
                                  <Check size={12} className="text-emerald-600" />
                                  <span className="text-emerald-600">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={12} />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>

                          <Badge variant="success" size="sm">
                            {formatDiscountBadge(
                              coupon.discountType,
                              coupon.discountValue,
                              coupon.maxDiscountAmount,
                            )}
                          </Badge>
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-slate-900">{coupon.title}</h3>
                          {coupon.description && (
                            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                              {coupon.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                          {coupon.scope === 'shop' ? (
                            <Badge variant="warning" size="sm">
                              <Store size={10} className="mr-1" />
                              {coupon.shopName || 'Shop Offer'}
                            </Badge>
                          ) : (
                            <Badge variant="info" size="sm">
                              <Sparkles size={10} className="mr-1" />
                              Platform-Wide
                            </Badge>
                          )}

                          {coupon.firstOrderOnly && (
                            <Badge variant="neutral" size="sm">First Order Only</Badge>
                          )}

                          {coupon.isUserSpecific && (
                            <Badge variant="neutral" size="sm">
                              <UserCheck size={10} className="mr-1" />
                              Exclusive for You
                            </Badge>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-500 flex items-center gap-3 flex-wrap pt-1">
                          <span>
                            Min Order:{' '}
                            <strong className="text-slate-700">
                              {coupon.minOrderValue > 0
                                ? `₹${coupon.minOrderValue.toLocaleString('en-IN')}`
                                : 'No minimum'}
                            </strong>
                          </span>
                          <span>
                            Valid till:{' '}
                            <strong className="text-slate-700">
                              {formatShortDate(coupon.expiresAt)}
                            </strong>
                          </span>
                          {coupon.usageLimitPerUser !== null && (
                            <span>
                              Limit:{' '}
                              <strong className="text-slate-700">
                                {coupon.usageLimitPerUser}× per user
                              </strong>
                            </span>
                          )}
                        </div>

                        {!coupon.isEligible && coupon.ineligibilityReason && (
                          <p className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            {coupon.ineligibilityReason}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        {coupon.isEligible ? (
                          <>
                            <span className="text-xs font-semibold text-emerald-700">
                              Save ₹{coupon.estimatedDiscount.toLocaleString('en-IN')} on your cart
                            </span>
                            <Button
                              size="sm"
                              variant={isApplied ? 'outline' : 'primary'}
                              loading={applyingCode === coupon.code}
                              onClick={() => void handleApplyToCart(coupon)}
                              icon={<ArrowRight size={13} />}
                              iconPosition="right"
                            >
                              {isApplied ? 'Applied in Cart' : 'Apply & Go to Cart'}
                            </Button>
                          </>
                        ) : (
                          <>
                            <span className="text-[11px] text-slate-500">
                              {coupon.scope === 'shop' && coupon.shopId
                                ? `Shop at ${coupon.shopName || 'this shop'} to redeem`
                                : 'Add eligible items to cart'}
                            </span>
                            <Link
                              href={
                                coupon.scope === 'shop' && coupon.shopId
                                  ? `/shops/${coupon.shopId}`
                                  : '/'
                              }
                            >
                              <Button size="sm" variant="outline">
                                {coupon.scope === 'shop' && coupon.shopId
                                  ? 'Visit Shop'
                                  : 'Shop Now'}
                              </Button>
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {activeTab === 'used' && (
            filteredUsed.length === 0 ? (
              <EmptyState
                icon={History}
                title="No coupon redemptions yet"
                description="When you apply a coupon on an order, your savings and order reference will appear here."
                actionLabel="Browse Available Coupons"
                onAction={() => setActiveTab('available')}
              />
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {filteredUsed.map((item: CustomerCouponHistoryItem) => (
                  <div
                    key={item.redemptionId}
                    className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                          {item.code}
                        </span>
                        <Badge
                          variant={
                            item.status === 'redeemed'
                              ? 'success'
                              : item.status === 'reserved'
                                ? 'warning'
                                : 'neutral'
                          }
                          size="sm"
                        >
                          {item.status === 'redeemed'
                            ? 'Redeemed'
                            : item.status === 'reserved'
                              ? 'Reserved (Pending Payment)'
                              : 'Released'}
                        </Badge>
                        <span className="text-[11px] text-slate-500">
                          {item.scope === 'shop'
                            ? item.shopName || 'Shop Coupon'
                            : 'Platform-Wide'}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-slate-800">
                        {item.title ||
                          formatDiscountBadge(item.discountType, item.discountValue, null)}
                      </p>

                      <div className="text-[11px] text-slate-500 flex items-center gap-3 flex-wrap">
                        <span>
                          Order:{' '}
                          <Link
                            href={`/orders/${item.orderId}`}
                            className="font-semibold text-indigo-600 hover:underline"
                          >
                            #{item.orderNumber || item.orderId.slice(0, 8)}
                          </Link>
                        </span>
                        <span>
                          Eligible Subtotal: ₹{item.eligibleSubtotalAmount.toLocaleString('en-IN')}
                        </span>
                        <span>
                          Used on: {formatShortDate(item.redeemedAt || item.reservedAt)}
                        </span>
                        {item.status === 'released' && item.releaseReason && (
                          <span className="text-slate-500">
                            Reason: {item.releaseReason.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <p
                        className={`text-sm font-bold ${
                          item.status === 'released'
                            ? 'text-slate-400 line-through'
                            : 'text-emerald-700'
                        }`}
                      >
                        -₹{item.discountAmount.toLocaleString('en-IN')}
                      </p>
                      <Link
                        href={`/orders/${item.orderId}`}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline"
                      >
                        View Order →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'expired' && (
            filteredExpired.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="No expired coupons"
                description="Expired promotional offers and past exclusive deals will appear here."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredExpired.map((coupon: CustomerExpiredCoupon) => (
                  <div
                    key={coupon.couponId}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 opacity-85"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-slate-200/80 text-slate-700 line-through">
                        {coupon.code}
                      </span>
                      <Badge variant="danger" size="sm">Expired</Badge>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-800">{coupon.title}</h3>
                      <p className="text-xs font-semibold text-slate-600 mt-0.5">
                        {formatDiscountBadge(
                          coupon.discountType,
                          coupon.discountValue,
                          coupon.maxDiscountAmount,
                        )}
                      </p>
                      {coupon.description && (
                        <p className="text-[11px] text-slate-500 mt-1">{coupon.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500 pt-1">
                      <span>
                        {coupon.scope === 'shop'
                          ? `Shop: ${coupon.shopName || 'Shop Offer'}`
                          : 'Platform-Wide'}
                      </span>
                      <span>·</span>
                      <span>Expired on {formatShortDate(coupon.expiresAt)}</span>
                      {coupon.userRedemptionCount > 0 && (
                        <>
                          <span>·</span>
                          <span className="text-emerald-700 font-semibold">
                            Used {coupon.userRedemptionCount}× by you
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerMyCouponsView;
