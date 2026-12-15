'use client';

import React from 'react';
import { X } from 'lucide-react';
import type { SearchFacets, SearchFilterState } from '../types/search.types';
import { formatPrice } from '@/lib/data-normalizers';

interface ActiveFilterChipsProps {
  filters: SearchFilterState;
  facets: SearchFacets;
  onUpdateFilters: (patch: Partial<SearchFilterState>) => void;
  onResetFilters: () => void;
}

export const ActiveFilterChips: React.FC<ActiveFilterChipsProps> = ({
  filters,
  facets,
  onUpdateFilters,
  onResetFilters,
}) => {
  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];

  if (filters.query.trim()) {
    chips.push({
      key: 'query',
      label: `Search: "${filters.query.trim()}"`,
      onRemove: () => onUpdateFilters({ query: '', page: 1 }),
    });
  }

  filters.categories.forEach((cat) => {
    chips.push({
      key: `cat-${cat}`,
      label: `Category: ${cat}`,
      onRemove: () =>
        onUpdateFilters({
          categories: filters.categories.filter((c) => c !== cat),
          page: 1,
        }),
    });
  });

  filters.brands.forEach((brand) => {
    chips.push({
      key: `brand-${brand}`,
      label: `Brand: ${brand}`,
      onRemove: () =>
        onUpdateFilters({
          brands: filters.brands.filter((b) => b !== brand),
          page: 1,
        }),
    });
  });

  filters.shopIds.forEach((shopId) => {
    const shopName = facets.shops.find((s) => s.id === shopId)?.name || 'Selected Shop';
    chips.push({
      key: `shop-${shopId}`,
      label: `Shop: ${shopName}`,
      onRemove: () =>
        onUpdateFilters({
          shopIds: filters.shopIds.filter((id) => id !== shopId),
          page: 1,
        }),
    });
  });

  if (filters.minPrice !== null || filters.maxPrice !== null) {
    const label =
      filters.minPrice !== null && filters.maxPrice !== null
        ? `Price: ${formatPrice(filters.minPrice)} – ${formatPrice(filters.maxPrice)}`
        : filters.minPrice !== null
          ? `Price: ${formatPrice(filters.minPrice)}+`
          : `Price: Up to ${formatPrice(filters.maxPrice!)}`;
    chips.push({
      key: 'price',
      label,
      onRemove: () => onUpdateFilters({ minPrice: null, maxPrice: null, page: 1 }),
    });
  }

  if (filters.minRating !== null) {
    chips.push({
      key: 'rating',
      label: `Rating: ${filters.minRating}★ & up`,
      onRemove: () => onUpdateFilters({ minRating: null, page: 1 }),
    });
  }

  if (filters.availability !== 'in_stock') {
    const availLabels: Record<string, string> = {
      all: 'All Availability',
      low_stock: 'Low Stock',
      on_sale: 'On Sale',
      out_of_stock: 'Out of Stock',
    };
    chips.push({
      key: 'availability',
      label: `Availability: ${availLabels[filters.availability] || filters.availability}`,
      onRemove: () => onUpdateFilters({ availability: 'in_stock', page: 1 }),
    });
  }

  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-medium"
        >
          <span>{chip.label}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Remove ${chip.label}`}
            className="hover:text-rose-600 transition-colors cursor-pointer"
          >
            <X size={12} />
          </button>
        </span>
      ))}

      <button
        type="button"
        onClick={onResetFilters}
        className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-2 py-1 cursor-pointer"
      >
        Clear all
      </button>
    </div>
  );
};

export default ActiveFilterChips;
