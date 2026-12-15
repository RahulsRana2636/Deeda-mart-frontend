
'use client';

import React from 'react';
import Link from 'next/link';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import EmptyState from '@/components/ui/EmptyState';

export default function CartEmpty() {
  return (
    <div className="space-y-6">
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Looks like you haven't added any items to your cart yet. Explore our verified marketplace to find everyday essentials and wholesale deals."
        actionLabel="Explore Marketplace"
        actionHref="/"
        actionIcon={<ArrowRight size={16} />}
      />

      {/* Quick Category Browsing Links with Symmetrical Top & Bottom Padding */}
      <div className="pt-8 sm:pt-9 border-t border-slate-100">
        <p className="text-xs font-bold text-slate-400 mb-4 uppercase tracking-wider">
          Popular categories to browse
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {['Electronics', 'Fashion', 'Home & Living', 'Grocery', 'Bulk Deals'].map((cat) => (
            <Link
              key={cat}
              href={cat === 'Bulk Deals' ? '/?category=Wholesale' : `/?category=${encodeURIComponent(cat)}`}
              className="px-4 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 text-xs sm:text-sm font-medium transition-all shadow-2xs hover:border-slate-300"
            >
              {cat}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
