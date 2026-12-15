
'use client';

import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';

export default function CartBadge() {
  const count = useCartStore((state) =>
    state.cart?.items
      ? state.cart.items.reduce((total, item) => total + item.quantity, 0)
      : 0,
  );

  return (
    <Link
      href="/cart"
      aria-label={`Shopping cart, ${count} items`}
      className="inline-flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 md:py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold cursor-pointer transition-colors shrink-0"
    >
      <div className="relative inline-flex items-center justify-center shrink-0">
        <ShoppingCart size={16} className="text-slate-700 shrink-0" />
        {count > 0 && (
          <span className="absolute -top-1.5 -right-2.5 bg-indigo-600 text-white rounded-full min-w-4 h-4 px-1 text-[10px] font-bold inline-flex items-center justify-center leading-none shadow-xs border-2 border-white pointer-events-none">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </div>
      <span className="hidden sm:inline">Cart</span>
    </Link>
  );
}
