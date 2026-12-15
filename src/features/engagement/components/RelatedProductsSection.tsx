'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { engagementApi } from '../services/engagementApi';
import type { RelatedProduct, RelationReason } from '../types/engagement.types';
import ProductCard from '@/features/marketplace/components/ProductCard';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';

const REASON_LABELS: Record<RelationReason, string> = {
  frequently_bought_together: 'Frequently Bought Together',
  same_category: 'Similar Category',
  same_brand: 'Same Brand',
  similar_price: 'Similar Price',
  top_rated: 'Top Rated',
};

interface RelatedProductsSectionProps {
  productId: string;
}

export const RelatedProductsSection: React.FC<RelatedProductsSectionProps> = ({
  productId,
}) => {
  const [state, setState] = useState<{
    loadedProductId: string | null;
    items: RelatedProduct[];
  }>({ loadedProductId: null, items: [] });

  useEffect(() => {
    let cancelled = false;

    engagementApi
      .getRelatedProducts(productId, 8)
      .then((res) => {
        if (!cancelled) {
          setState({ loadedProductId: productId, items: res });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ loadedProductId: productId, items: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [productId]);

  const loading = state.loadedProductId !== productId;
  const items = state.loadedProductId === productId ? state.items : [];

  if (!loading && items.length === 0) {
    return null;
  }

  return (
    <section className="mt-10">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-indigo-600" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Related Products
            </h2>
            <p className="text-xs text-slate-500">
              Matched by category, brand, price range, and co-purchase history
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <div key={item.id} className="flex flex-col">
              <div className="mb-1.5 flex items-center justify-between px-0.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {REASON_LABELS[item.relationReason] || 'Recommended'}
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

export default RelatedProductsSection;
