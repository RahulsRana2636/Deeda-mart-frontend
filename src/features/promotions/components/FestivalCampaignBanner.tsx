'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, Flame, ArrowRight, Clock } from 'lucide-react';
import OptimizedImage from '@/components/ui/OptimizedImage';
import { usePromotionStore } from '../store/usePromotionStore';

export const FestivalCampaignBanner: React.FC = () => {
  const { campaigns, fetchCampaigns } = usePromotionStore();

  useEffect(() => {
    void fetchCampaigns();
  }, [fetchCampaigns]);

  if (!campaigns || campaigns.length === 0) {
    return null;
  }

  const primary = campaigns[0];
  const discountLabel =
    primary.discountType === 'percentage'
      ? `Up to ${primary.discountValue}% Off`
      : `Flat ₹${Number(primary.discountValue || 0).toLocaleString('en-IN')} Off`;

  return (
    <section className="mb-6 rounded-2xl overflow-hidden border border-amber-200/80 bg-gradient-to-r from-indigo-900 via-purple-900 to-rose-800 text-white shadow-sm relative">
      {primary.bannerImageUrl && (
        <div className="absolute inset-0">
          <OptimizedImage
            src={primary.bannerImageUrl}
            alt={primary.bannerTitle || primary.title}
            preset="promo_banner"
            className="w-full h-full object-cover opacity-35"
          />
        </div>
      )}
      <div className="relative z-10 px-5 py-5 sm:px-8 sm:py-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold uppercase tracking-wider">
            <Sparkles size={12} />
            <span>{primary.badgeText || 'Festival Campaign'}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {primary.bannerTitle || primary.title}
          </h2>
          <p className="text-xs sm:text-sm text-indigo-100/90">
            {primary.bannerSubtitle ||
              primary.description ||
              `${discountLabel}${primary.minOrderValue > 0 ? ` on orders above ₹${primary.minOrderValue.toLocaleString('en-IN')}` : ''} — applied automatically at checkout!`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {primary.expiresAt && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-xs text-xs font-medium text-amber-100">
              <Clock size={13} />
              <span>Ends {new Date(primary.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
            </div>
          )}
          <Link
            href="/deals"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm transition-colors shadow-xs"
          >
            <Flame size={15} />
            <span>Explore Live Deals</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
};
