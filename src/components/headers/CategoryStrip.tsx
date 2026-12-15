'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SlidersHorizontal } from 'lucide-react';
import api from '@/lib/api-client';

interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  productsCount?: number;
}

const FALLBACK_CATEGORIES = [
  'Electronics',
  'Fashion',
  'Home & Garden',
  'Grocery',
  'Beauty',
  'Automotive',
];

export const CategoryStrip: React.FC = () => {
  const [categories, setCategories] = useState<PublicCategory[]>([]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ success?: boolean; data?: PublicCategory[] }>('/api/catalog/categories')
      .then((res) => {
        if (!cancelled && Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setCategories(res.data.data.slice(0, 10));
        }
      })
      .catch(() => {
        // Keep clean fallback categories
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const displayList =
    categories.length > 0
      ? categories
      : FALLBACK_CATEGORIES.map((name) => ({
          id: name,
          name,
          slug: name.toLowerCase(),
        }));

  return (
    <div className="border-t border-slate-100 bg-slate-50/70 overflow-x-auto no-scrollbar">
      <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 text-xs font-medium text-slate-600 py-2 whitespace-nowrap">
        <Link
          href="/"
          className="flex items-center gap-1 text-slate-900 font-semibold hover:text-indigo-600 transition-colors"
        >
          <SlidersHorizontal size={13} className="text-indigo-600" />
          <span>All Products</span>
        </Link>

        {displayList.map((cat) => (
          <Link
            key={cat.id}
            href={`/?category=${encodeURIComponent(cat.name)}`}
            className="hover:text-indigo-600 transition-colors"
          >
            {cat.name}
          </Link>
        ))}

        <Link
          href="/deals"
          className="hover:text-rose-700 transition-colors text-rose-600 font-semibold"
        >
          Flash Deals &amp; Offers
        </Link>
      </div>
    </div>
  );
};

export default CategoryStrip;
