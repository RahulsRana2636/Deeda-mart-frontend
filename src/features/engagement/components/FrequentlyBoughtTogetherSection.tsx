'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, Package, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { toast } from 'react-toastify';
import { engagementApi } from '../services/engagementApi';
import type { FrequentlyBoughtTogetherProduct } from '../types/engagement.types';
import type { MarketplaceProduct } from '@/features/marketplace/store/useMarketplaceStore';
import { useCartStore } from '@/features/cart/store/useCartStore';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import Button from '@/components/ui/Button';
import { formatPrice, getProductImageUrl, safeNumber } from '@/lib/data-normalizers';

interface FrequentlyBoughtTogetherSectionProps {
  product: MarketplaceProduct;
}

const getEffectiveSellingPrice = (
  price: number | undefined,
  discountPrice?: number | null,
): number => {
  const retail = safeNumber(price, 0);
  const disc = safeNumber(discountPrice, 0);
  return disc > 0 && disc < retail ? disc : retail;
};

export const FrequentlyBoughtTogetherSection: React.FC<
  FrequentlyBoughtTogetherSectionProps
> = ({ product }) => {
  const { user, openAuthModal } = useAuthStore();
  const [items, setItems] = useState<FrequentlyBoughtTogetherProduct[]>([]);
  const [loadedProductId, setLoadedProductId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addingBundle, setAddingBundle] = useState(false);

  const currentInStock =
    product.availability !== 'Out of Stock' &&
    (product.available_quantity === undefined ||
      product.available_quantity === null ||
      Number(product.available_quantity) > 0);

  useEffect(() => {
    let cancelled = false;
    engagementApi
      .getFrequentlyBoughtTogether(product.id, 3)
      .then((res) => {
        if (cancelled) return;
        setItems(res);
        setLoadedProductId(product.id);
        setSelectedIds(res.map((item) => item.id));
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
        setLoadedProductId(product.id);
        setSelectedIds([]);
      });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  const loading = loadedProductId !== product.id;

  const bundleItems = useMemo(() => {
    const basePrice = getEffectiveSellingPrice(product.price, product.discount_price);
    const currentEntry = {
      id: product.id,
      name: product.name,
      image_url: getProductImageUrl(product),
      effectivePrice: basePrice,
      retailPrice: safeNumber(product.price, 0),
      isCurrent: true,
      inStock: currentInStock,
      coPurchaseCount: 0,
      confidenceScore: 0,
    };

    const companions = items.map((item) => ({
      id: item.id,
      name: item.name,
      image_url: item.image_url ?? null,
      effectivePrice: item.effectivePrice,
      retailPrice: safeNumber(item.price, 0),
      isCurrent: false,
      inStock: item.availability !== 'Out of Stock' && item.available_quantity > 0,
      coPurchaseCount: item.coPurchaseCount,
      confidenceScore: item.confidenceScore,
    }));

    return [currentEntry, ...companions];
  }, [product, currentInStock, items]);

  const activeSelection = useMemo(() => {
    return bundleItems.filter(
      (entry) => entry.isCurrent || selectedIds.includes(entry.id),
    );
  }, [bundleItems, selectedIds]);

  const totalSellingPrice = useMemo(
    () => activeSelection.reduce((sum, entry) => sum + entry.effectivePrice, 0),
    [activeSelection],
  );

  const totalRetailPrice = useMemo(
    () => activeSelection.reduce((sum, entry) => sum + entry.retailPrice, 0),
    [activeSelection],
  );

  const totalSavings = Math.max(0, totalRetailPrice - totalSellingPrice);

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAddBundleToCart = async () => {
    if (!user) {
      openAuthModal();
      return;
    }

    const itemsToAdd = activeSelection.filter((entry) => entry.inStock);
    if (itemsToAdd.length === 0) {
      toast.info('Selected items are currently out of stock.');
      return;
    }

    setAddingBundle(true);
    try {
      const cartStore = useCartStore.getState();
      for (const entry of itemsToAdd) {
        await cartStore.addItem(entry.id, 1);
      }
      toast.success(
        `Added ${itemsToAdd.length} ${itemsToAdd.length === 1 ? 'item' : 'items'} to your cart`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to add bundle items to cart',
      );
    } finally {
      setAddingBundle(false);
    }
  };

  if (loading) {
    return (
      <section className="mt-10 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-2xs animate-pulse">
        <div className="h-5 w-56 bg-slate-200 rounded mb-4" />
        <div className="h-28 bg-slate-100 rounded-lg" />
      </section>
    );
  }

  if (items.length === 0) {
    return null;
  }

  const hasCoPurchaseEvidence = items.some((item) => item.coPurchaseCount > 0);

  return (
    <section className="mt-10 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2">
          <ShoppingBag size={18} className="text-indigo-600" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Frequently Bought Together
            </h2>
            <p className="text-xs text-slate-500">
              {hasCoPurchaseEvidence
                ? 'Popular product combinations ordered together by Deeda-Mart shoppers'
                : 'Complementary items often paired with this product'}
            </p>
          </div>
        </div>
        {totalSavings > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold self-start sm:self-auto">
            <Sparkles size={12} />
            Save {formatPrice(totalSavings)} on bundle
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Visual Bundle Chain */}
        <div className="lg:col-span-8 flex flex-wrap items-center gap-3">
          {bundleItems.map((entry, idx) => {
            const isSelected = entry.isCurrent || selectedIds.includes(entry.id);
            return (
              <React.Fragment key={entry.id}>
                {idx > 0 && (
                  <Plus
                    size={16}
                    className="text-slate-400 shrink-0 hidden sm:block"
                  />
                )}
                <div
                  className={`relative flex-1 min-w-[165px] max-w-[230px] rounded-xl border p-3 transition-all ${
                    isSelected
                      ? 'border-indigo-300 bg-indigo-50/20 shadow-2xs'
                      : 'border-slate-200 bg-slate-50/60 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {entry.isCurrent
                        ? 'This Item'
                        : entry.coPurchaseCount > 0
                          ? `${entry.coPurchaseCount}x paired`
                          : 'Paired Pick'}
                    </span>

                    {entry.isCurrent ? (
                      <span className="w-5 h-5 rounded bg-indigo-600 text-white flex items-center justify-center">
                        <Check size={12} />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleItem(entry.id)}
                        aria-label={`Toggle ${entry.name} in bundle`}
                        className={`w-5 h-5 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-white border-slate-300 text-transparent'
                        }`}
                      >
                        <Check size={12} />
                      </button>
                    )}
                  </div>

                  <Link
                    href={`/products/${entry.id}`}
                    className="flex items-center gap-2.5 group"
                  >
                    <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                      {entry.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={entry.image_url}
                          alt={entry.name}
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <Package size={18} className="text-slate-300" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-600 line-clamp-2 leading-snug">
                        {entry.name}
                      </p>
                      <p className="text-xs font-bold text-slate-900 mt-1">
                        {formatPrice(entry.effectivePrice)}
                      </p>
                    </div>
                  </Link>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Bundle Summary & Action */}
        <div className="lg:col-span-4 bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-600">
              Total for {activeSelection.length}{' '}
              {activeSelection.length === 1 ? 'item' : 'items'}
            </span>
            <div className="text-right">
              <span className="text-lg font-extrabold text-slate-900">
                {formatPrice(totalSellingPrice)}
              </span>
              {totalSavings > 0 && (
                <span className="block text-[11px] text-slate-400 line-through">
                  {formatPrice(totalRetailPrice)}
                </span>
              )}
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            className="w-full"
            loading={addingBundle}
            disabled={activeSelection.every((item) => !item.inStock)}
            onClick={() => void handleAddBundleToCart()}
            icon={<ShoppingBag size={15} />}
          >
            Add Selected ({activeSelection.length}) to Cart
          </Button>
        </div>
      </div>
    </section>
  );
};

export default FrequentlyBoughtTogetherSection;
