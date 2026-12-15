'use client';

import React, { useEffect } from 'react';
import { Compass } from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useEngagementStore } from '../store/useEngagementStore';
import type { RecommendationReason } from '../types/engagement.types';
import ProductCard from '@/features/marketplace/components/ProductCard';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';

const REC_REASON_LABELS: Record<RecommendationReason, string> = {
  based_on_activity: 'Picked For You',
  trending: 'Trending Now',
  top_rated: 'Top Rated',
};

interface RecommendedProductsSectionProps {
  limit?: number;
  excludeIds?: string[];
  title?: string;
  subtitle?: string;
}

export const RecommendedProductsSection: React.FC<RecommendedProductsSectionProps> = ({
  limit = 8,
  excludeIds,
  title,
  subtitle,
}) => {
  const { user, isInitialized } = useAuthStore();
  const { recommendations, recommendationsLoading, fetchRecommendations } =
    useEngagementStore();

  const isAuthenticated = Boolean(user);
  const excludeKey = (excludeIds || []).join(',');

  useEffect(() => {
    if (!isInitialized) return;
    void fetchRecommendations({
      isAuthenticated,
      limit,
      excludeIds,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized, isAuthenticated, user?.id, limit, excludeKey, fetchRecommendations]);

  if (!recommendationsLoading && recommendations.length === 0) {
    return null;
  }

  const hasPersonalized = recommendations.some(
    (item) => item.recommendationReason === 'based_on_activity',
  );

  const heading =
    title || (hasPersonalized ? 'Recommended For You' : 'Trending & Top Rated Picks');
  const subheading =
    subtitle ||
    (hasPersonalized
      ? 'Curated from your wishlist, browsing history, and past orders'
      : 'Popular in-stock items loved by Deeda-Mart shoppers');

  return (
    <section className="mt-10 mb-4">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Compass size={18} className="text-indigo-600" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">{heading}</h2>
            <p className="text-xs text-slate-500">{subheading}</p>
          </div>
        </div>
      </div>

      {recommendationsLoading && recommendations.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
          {Array.from({ length: Math.min(limit, 4) }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
          {recommendations.slice(0, limit).map((item) => (
            <div key={item.id} className="flex flex-col">
              <div className="mb-1.5 flex items-center justify-between px-0.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  {REC_REASON_LABELS[item.recommendationReason] || 'Recommended'}
                </span>
              </div>
              <div className="flex-1">
                <ProductCard product={item} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default RecommendedProductsSection;
