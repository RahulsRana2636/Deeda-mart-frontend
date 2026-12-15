'use client';

import React, { useEffect } from 'react';
import { History, Trash2, X } from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useEngagementStore } from '../store/useEngagementStore';
import ProductCard from '@/features/marketplace/components/ProductCard';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';

interface RecentlyViewedSectionProps {
  excludeProductId?: string;
  limit?: number;
  title?: string;
}

export const RecentlyViewedSection: React.FC<RecentlyViewedSectionProps> = ({
  excludeProductId,
  limit = 8,
  title = 'Recently Viewed Products',
}) => {
  const { user, isInitialized } = useAuthStore();
  const {
    recentlyViewed,
    recentlyViewedLoading,
    fetchRecentlyViewed,
    removeRecentlyViewedItem,
    clearRecentlyViewed,
  } = useEngagementStore();

  const isAuthenticated = Boolean(user);

  useEffect(() => {
    if (!isInitialized) return;
    void fetchRecentlyViewed(isAuthenticated, limit + (excludeProductId ? 1 : 0));
  }, [isInitialized, isAuthenticated, limit, excludeProductId, fetchRecentlyViewed]);

  const visibleItems = recentlyViewed
    .filter((entry) => entry.productId !== excludeProductId)
    .slice(0, limit);

  if (!recentlyViewedLoading && visibleItems.length === 0) {
    return null;
  }

  return (
    <section className="mt-10">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <History size={18} className="text-indigo-600" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500">
              Pick up right where you left off across your browsing session
            </p>
          </div>
        </div>

        {visibleItems.length > 0 && (
          <button
            type="button"
            onClick={() => void clearRecentlyViewed(isAuthenticated)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
          >
            <Trash2 size={13} />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {recentlyViewedLoading && visibleItems.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleItems.map((entry) => (
            <div key={entry.productId} className="relative group/rv">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void removeRecentlyViewedItem(entry.productId, isAuthenticated);
                }}
                aria-label={`Remove ${entry.product.name} from recently viewed`}
                title="Remove from history"
                className="absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full bg-white border border-slate-200 shadow-xs text-slate-400 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center opacity-0 group-hover/rv:opacity-100 transition-opacity cursor-pointer"
              >
                <X size={12} />
              </button>
              <ProductCard product={entry.product} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default RecentlyViewedSection;
