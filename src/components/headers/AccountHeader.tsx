'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import BrandLogo from './BrandLogo';
import UserMenu from './UserMenu';
import CartBadge from '@/features/cart/components/CartBadge';
import { NotificationBell } from '@/features/notifications';

export const AccountHeader: React.FC = () => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/');
    }
  };

  return (
    <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 md:gap-4">
        {/* Brand Logo */}
        <BrandLogo subtitle="Account & Addresses" />

        {/* Central Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 max-w-xl hidden sm:flex items-center border border-slate-300 focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-500/20 rounded-lg overflow-hidden transition-all bg-white"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, brands, stores..."
            className="flex-1 h-9 md:h-10 px-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none min-w-0"
          />
          <button
            type="submit"
            className="h-9 md:h-10 px-3 md:px-4 bg-slate-900 hover:bg-indigo-600 text-white transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Submit search"
          >
            <Search size={15} />
          </button>
        </form>

        {/* Right Actions: User Menu & Cart */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <NotificationBell roleScope="customer" historyHref="/notifications" />
          <UserMenu />
          <CartBadge />
        </div>
      </div>
    </header>
  );
};

export default AccountHeader;
