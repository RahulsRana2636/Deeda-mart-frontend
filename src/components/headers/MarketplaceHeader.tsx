'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Menu, X, Heart, Flame } from 'lucide-react';
import api from '@/lib/api-client';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useEngagementStore } from '@/features/engagement/store/useEngagementStore';
import { SearchAutocompleteInput } from '@/features/search';
import { normalizeUserRole } from '@/lib/data-normalizers';
import BrandLogo from './BrandLogo';
import UserMenu from './UserMenu';
import LocationSelector from './LocationSelector';
import CategoryStrip from './CategoryStrip';
import CartBadge from '@/features/cart/components/CartBadge';
import { NotificationBell } from '@/features/notifications';

interface MarketplaceHeaderProps {
  onSearch?: (query: string, category: string) => void;
  onSelectBrand?: (brand: string) => void;
  onSelectShop?: (shopId: string) => void;
  initialQuery?: string;
  initialCategory?: string;
}

const DEFAULT_CATEGORIES = [
  'All',
  'Electronics',
  'Fashion',
  'Home & Garden',
  'Grocery',
  'Beauty',
  'Automotive',
];

export const MarketplaceHeader: React.FC<MarketplaceHeaderProps> = ({
  onSearch,
  onSelectBrand,
  onSelectShop,
  initialQuery = '',
  initialCategory = 'All',
}) => {
  const router = useRouter();
  const { user } = useAuthStore();
  const wishlistCount = useEngagementStore((state) => state.wishlistIds.length);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const userRole = user ? normalizeUserRole(user.role) : null;

  useEffect(() => {
    setSearchQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'All');
  }, [initialCategory]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ success?: boolean; data?: Array<{ name: string }> }>('/api/catalog/categories')
      .then((res) => {
        if (!cancelled && Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setCategories(['All', ...res.data.data.map((c) => c.name)]);
        }
      })
      .catch(() => {
        // Keep default fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const triggerSearch = (queryValue: string, categoryValue = selectedCategory) => {
    if (onSearch) {
      onSearch(queryValue, categoryValue);
      return;
    }
    const params = new URLSearchParams();
    if (queryValue.trim()) params.set('q', queryValue.trim());
    if (categoryValue && categoryValue !== 'All') params.set('category', categoryValue);
    const queryString = params.toString();
    router.push(queryString ? `/?${queryString}` : '/');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerSearch(searchQuery, selectedCategory);
  };

  return (
    <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-40">
      {/* Main Header Bar */}
      <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 md:gap-4">
        {/* Brand Logo */}
        <BrandLogo subtitle="Commerce Hub" />

        {/* Location Selector (Desktop) */}
        <LocationSelector />

        {/* Central Search Bar with Live Suggestions & History */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 max-w-2xl flex items-center border border-slate-300 focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-500/20 rounded-lg overflow-visible transition-all bg-white"
        >
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-9 md:h-10 px-2 md:px-3 bg-slate-50 text-[11px] md:text-xs text-slate-700 font-medium border-r border-slate-200 rounded-l-lg outline-none hover:bg-slate-100 transition-colors cursor-pointer shrink-0 hidden sm:block max-w-[140px] truncate"
            aria-label="Filter by department"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Depts' : cat}
              </option>
            ))}
          </select>

          <SearchAutocompleteInput
            value={searchQuery}
            onChange={setSearchQuery}
            onSubmitQuery={(q) => triggerSearch(q, selectedCategory)}
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              if (onSearch) {
                onSearch(searchQuery, cat);
              } else {
                router.push(`/?category=${encodeURIComponent(cat)}`);
              }
            }}
            onSelectBrand={(brand) => {
              if (onSelectBrand) {
                onSelectBrand(brand);
              } else {
                router.push(`/?brand=${encodeURIComponent(brand)}`);
              }
            }}
            onSelectShop={(shopId) => {
              if (onSelectShop) {
                onSelectShop(shopId);
              } else {
                router.push(`/?shopId=${encodeURIComponent(shopId)}`);
              }
            }}
          />

          <button
            type="submit"
            className="h-9 md:h-10 px-3 md:px-4 bg-slate-900 hover:bg-indigo-600 text-white rounded-r-lg transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Submit search"
          >
            <Search size={15} />
          </button>
        </form>

        {/* Actions & Account Menu */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/deals"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors"
            title="Live Flash Sales & Deals"
          >
            <Flame size={14} />
            <span>Deals</span>
          </Link>
          <Link
            href="/wishlist"
            aria-label="My Wishlist"
            title="My Wishlist"
            className="relative p-2 rounded-lg border border-slate-200 hover:border-rose-200 hover:bg-rose-50/60 text-slate-600 hover:text-rose-600 transition-colors"
          >
            <Heart size={16} />
            {wishlistCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-2xs">
                {wishlistCount > 99 ? '99+' : wishlistCount}
              </span>
            )}
          </Link>
          <NotificationBell roleScope="customer" historyHref="/notifications" />
          <UserMenu />
          <CartBadge />

          {/* Mobile Nav Toggle */}
          <button
            onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 md:hidden cursor-pointer"
            aria-label="Toggle navigation categories"
          >
            {isMobileNavOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {/* Sub-navigation category strip (Desktop) */}
      <CategoryStrip />

      {/* Mobile Navigation Drawer */}
      {isMobileNavOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 animate-fade-in text-xs font-medium text-slate-700">
          <div className="pb-2 border-b border-slate-100 space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quick Navigation</p>
            <Link href="/" onClick={() => setIsMobileNavOpen(false)} className="block py-1.5 text-indigo-600 font-semibold">All Products</Link>
            <Link href="/deals" onClick={() => setIsMobileNavOpen(false)} className="block py-1.5 text-rose-600 font-semibold">Deals &amp; Offers</Link>
            <Link href="/addresses" onClick={() => setIsMobileNavOpen(false)} className="block py-1.5 hover:text-slate-900">Delivery Addresses</Link>
            {categories
              .filter((c) => c !== 'All')
              .slice(0, 6)
              .map((cat) => (
                <Link
                  key={cat}
                  href={`/?category=${encodeURIComponent(cat)}`}
                  onClick={() => setIsMobileNavOpen(false)}
                  className="block py-1.5 hover:text-slate-900"
                >
                  {cat}
                </Link>
              ))}
          </div>

          {user && (
            <div className="pt-1 space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Your Portals</p>
              {userRole === 'admin' && (
                <Link href="/admin" onClick={() => setIsMobileNavOpen(false)} className="block py-1.5 text-indigo-600 font-medium">Admin Console</Link>
              )}
              {userRole === 'shopkeeper' && (
                <Link href="/shopkeeper" onClick={() => setIsMobileNavOpen(false)} className="block py-1.5 text-indigo-600 font-medium">Merchant Hub</Link>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default MarketplaceHeader;
