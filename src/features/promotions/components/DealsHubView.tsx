'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import {
  Flame,
  Sparkles,
  Store,
  Tag,
  Layers,
  Clock,
  ArrowRight,
  Package,
} from 'lucide-react';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import PageHeader from '@/components/ui/PageHeader';
import Badge from '@/components/ui/Badge';
import Skeleton from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import { usePromotionStore } from '../store/usePromotionStore';
import { useCountdownLabel } from './ProductOfferWidgets';
import type { Promotion } from '../types/promotion.types';

const FlashSaleHeaderTimer: React.FC<{ expiresAt: string | null }> = ({ expiresAt }) => {
  const label = useCountdownLabel(expiresAt);
  if (!label) return null;
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold shadow-xs">
      <Clock size={13} />
      <span>{label}</span>
    </span>
  );
};

const formatRuleSummary = (promo: Promotion): string => {
  if (promo.discountType === 'percentage') {
    return `${promo.discountValue}% off${promo.maxDiscountAmount ? ` (up to ₹${promo.maxDiscountAmount.toLocaleString('en-IN')})` : ''}`;
  }
  if (promo.discountType === 'fixed') {
    return `Flat ₹${Number(promo.discountValue || 0).toLocaleString('en-IN')} off`;
  }
  if (promo.discountType === 'buy_x_get_y') {
    return `Buy ${promo.buyQuantity} Get ${promo.getQuantity} (${promo.getDiscountPercent ?? 100}% off)`;
  }
  if (promo.discountType === 'tiered' && promo.bulkTiers?.length) {
    return promo.bulkTiers
      .map(
        (t) =>
          `${t.minQuantity}+ units: ${t.discountType === 'percentage' ? `${t.discountValue}% off` : `₹${t.discountValue} off`}`,
      )
      .join(' • ');
  }
  return 'Special Offer';
};

export const DealsHubView: React.FC = () => {
  const { deals, loadingDeals, error, fetchDeals } = usePromotionStore();

  useEffect(() => {
    void fetchDeals();
  }, [fetchDeals]);

  const hasAnyDeals = Boolean(
    deals &&
      (deals.flashSales.length > 0 ||
        deals.festivalCampaigns.length > 0 ||
        deals.shopPromotions.length > 0 ||
        deals.productOffers.length > 0 ||
        deals.bulkDiscounts.length > 0),
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <MarketplaceHeader />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Live Deals, Flash Sales & Campaigns"
          description="All active promotional discounts are automatically calculated and applied on the backend at checkout."
        />

        {loadingDeals ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Could not load deals"
            description={error}
            actionLabel="Retry"
            onAction={() => void fetchDeals()}
          />
        ) : !hasAnyDeals ? (
          <EmptyState
            title="No active promotions right now"
            description="Check back soon for upcoming flash sales, festival campaigns, and shop offers."
            actionLabel="Browse Marketplace"
            onAction={() => {
              window.location.href = '/';
            }}
          />
        ) : (
          <div className="space-y-10 mt-6">
            {/* Festival Campaigns */}
            {deals!.festivalCampaigns.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles size={20} className="text-purple-600" />
                  <h2 className="text-lg font-extrabold text-slate-900">Festival Campaigns</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {deals!.festivalCampaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="rounded-2xl bg-gradient-to-br from-indigo-900 via-purple-900 to-rose-800 text-white p-6 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold uppercase">
                          {camp.badgeText || 'Festival Special'}
                        </span>
                        <h3 className="text-xl font-extrabold mt-2">
                          {camp.bannerTitle || camp.title}
                        </h3>
                        <p className="text-sm text-indigo-100 mt-1">
                          {camp.bannerSubtitle || camp.description || formatRuleSummary(camp)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-white/15 text-xs">
                        <span className="font-semibold text-amber-200">
                          {formatRuleSummary(camp)}
                          {camp.minOrderValue > 0 ? ` • Min ₹${camp.minOrderValue.toLocaleString('en-IN')}` : ''}
                        </span>
                        <Link
                          href="/"
                          className="inline-flex items-center gap-1 font-bold text-white hover:text-amber-300"
                        >
                          Shop Now <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Flash Sales */}
            {deals!.flashSales.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Flame size={20} className="text-rose-600" />
                  <h2 className="text-lg font-extrabold text-slate-900">Flash Sales</h2>
                </div>
                {deals!.flashSales.map(({ promotion, items }) => (
                  <div
                    key={promotion.id}
                    className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          {promotion.title}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {promotion.description || formatRuleSummary(promotion)}
                        </p>
                      </div>
                      <FlashSaleHeaderTimer expiresAt={promotion.expiresAt} />
                    </div>

                    {items.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Applies across {promotion.targetType} — discount applied automatically in cart!
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {items.map((item) => (
                          <Link
                            key={`${item.promotionId}-${item.productId}`}
                            href={`/products/${item.productId}`}
                            className="group rounded-xl border border-slate-200 hover:border-rose-300 p-3.5 transition-all bg-white flex flex-col justify-between"
                          >
                            <div>
                              <div className="h-36 rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden mb-3 relative">
                                {item.productImageUrl ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={item.productImageUrl}
                                    alt={item.productName}
                                    className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform"
                                  />
                                ) : (
                                  <Package size={32} className="text-slate-300" />
                                )}
                                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                                  {item.discountPercent}% OFF
                                </span>
                              </div>
                              <h4 className="text-sm font-bold text-slate-900 line-clamp-2">
                                {item.productName}
                              </h4>
                              {item.shopName && (
                                <p className="text-[11px] text-slate-500 mt-0.5">{item.shopName}</p>
                              )}
                            </div>

                            <div className="mt-3 pt-2 border-t border-slate-100">
                              <div className="flex items-baseline gap-2">
                                <span className="text-base font-black text-rose-600">
                                  ₹{item.offerPrice.toLocaleString('en-IN')}
                                </span>
                                <span className="text-xs text-slate-400 line-through">
                                  ₹{item.originalPrice.toLocaleString('en-IN')}
                                </span>
                              </div>
                              {item.flashStockLimit !== null && (
                                <div className="mt-2">
                                  <div className="flex justify-between text-[10px] font-semibold text-slate-600 mb-1">
                                    <span>Claimed: {item.flashSoldCount}/{item.flashStockLimit}</span>
                                    <span className="text-rose-600">
                                      {item.remainingStock} left
                                    </span>
                                  </div>
                                  <div className="h-1.5 rounded-full bg-rose-100 overflow-hidden">
                                    <div
                                      className="h-full bg-rose-600 rounded-full"
                                      style={{
                                        width: `${Math.min(
                                          100,
                                          Math.round(
                                            (item.flashSoldCount / Math.max(1, item.flashStockLimit)) *
                                              100,
                                          ),
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </section>
            )}

            {/* Shop Promotions, Product Offers & Bulk Discounts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold">
                  <Store size={18} className="text-indigo-600" />
                  <h3>Shop Promotions</h3>
                </div>
                {deals!.shopPromotions.length === 0 ? (
                  <p className="text-xs text-slate-500">No active shop-wide promotions right now.</p>
                ) : (
                  deals!.shopPromotions.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900">{p.title}</span>
                        <Badge variant="info" size="sm">{p.shopName || 'Shop'}</Badge>
                      </div>
                      <p className="text-xs text-emerald-700 font-semibold">{formatRuleSummary(p)}</p>
                      {p.minOrderValue > 0 && (
                        <p className="text-[11px] text-slate-500">
                          Min shop spend: ₹{p.minOrderValue.toLocaleString('en-IN')}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold">
                  <Tag size={18} className="text-amber-600" />
                  <h3>Product Offers & BOGO</h3>
                </div>
                {deals!.productOffers.length === 0 ? (
                  <p className="text-xs text-slate-500">No active product offers right now.</p>
                ) : (
                  deals!.productOffers.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/70 space-y-1">
                      <p className="font-bold text-xs text-slate-900">{p.title}</p>
                      <p className="text-xs text-amber-800 font-semibold">{formatRuleSummary(p)}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold">
                  <Layers size={18} className="text-emerald-600" />
                  <h3>Bulk Purchase Discounts</h3>
                </div>
                {deals!.bulkDiscounts.length === 0 ? (
                  <p className="text-xs text-slate-500">No active bulk discount tiers right now.</p>
                ) : (
                  deals!.bulkDiscounts.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/70 space-y-1">
                      <p className="font-bold text-xs text-slate-900">{p.title}</p>
                      <p className="text-xs text-emerald-800 font-semibold">{formatRuleSummary(p)}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
