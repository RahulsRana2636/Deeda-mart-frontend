'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, MapPin, Search, ShieldCheck, Star, Store } from 'lucide-react';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import OptimizedImage from '@/components/ui/OptimizedImage';
import Badge from '@/components/ui/Badge';
import Skeleton from '@/components/ui/Skeleton';
import api from '@/lib/api-client';

interface DirectoryShop {
  id: string;
  name: string;
  location?: string | null;
  category?: string | null;
  logo_url?: string | null;
  logo_alt_text?: string | null;
  banner_url?: string | null;
  banner_alt_text?: string | null;
  average_rating?: number;
  review_count?: number;
  is_active?: boolean;
  verification_status?: string;
}

export const ShopsDirectoryView: React.FC = () => {
  const [shops, setShops] = useState<DirectoryShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  useEffect(() => {
    let active = true;
    api
      .get<{ shops: DirectoryShop[] }>('/api/shops/all-shops')
      .then((res) => {
        if (!active) return;
        const verifiedActive = (res.data.shops || []).filter(
          (s) =>
            s.is_active !== false &&
            (!s.verification_status || s.verification_status === 'verified'),
        );
        setShops(verifiedActive);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(shops.map((s) => (s.category || '').trim()).filter(Boolean)),
      ).sort(),
    [shops],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shops.filter((s) => {
      if (categoryFilter !== 'all' && (s.category || '') !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.location || '').toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q)
      );
    });
  }, [shops, categoryFilter, search]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <MarketplaceHeader />

      <main className="flex-1 max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-2"
            >
              <ArrowLeft size={14} />
              <span>Back to Marketplace</span>
            </Link>
            <h1 className="text-2xl font-extrabold text-slate-900">Verified Storefronts</h1>
            <p className="text-xs text-slate-500 mt-1">
              Discover registered merchants, local outlets, and specialty shops across Deeda-Mart.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shops or cities..."
                className="h-9 pl-8 pr-3 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-500"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 outline-none focus:border-indigo-500"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
            <Store size={32} className="mx-auto text-slate-300" />
            <p className="text-sm font-bold text-slate-800">No storefronts found</p>
            <p className="text-xs text-slate-500">Try clearing your search or category filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((shop) => (
              <Link
                key={shop.id}
                href={`/shops/${shop.id}`}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-indigo-300 hover:shadow-md transition-all group flex flex-col"
              >
                <div className="h-32 w-full bg-gradient-to-r from-slate-800 to-indigo-900 relative overflow-hidden">
                  {shop.banner_url && (
                    <OptimizedImage
                      src={shop.banner_url}
                      alt={shop.banner_alt_text || `${shop.name} banner`}
                      preset="shop_banner"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  {shop.category && (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/95 text-[10px] font-bold text-slate-700 shadow-2xs">
                      {shop.category}
                    </span>
                  )}
                </div>

                <div className="p-4 flex items-start gap-3.5 flex-1">
                  <div className="w-14 h-14 -mt-9 rounded-xl bg-white border-2 border-white shadow-md overflow-hidden shrink-0 flex items-center justify-center relative z-10">
                    {shop.logo_url ? (
                      <OptimizedImage
                        src={shop.logo_url}
                        alt={shop.logo_alt_text || `${shop.name} logo`}
                        preset="shop_logo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Store size={22} />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 truncate">
                        {shop.name}
                      </h2>
                      <Badge variant="success" size="sm">
                        <ShieldCheck size={10} className="mr-0.5" />
                        Verified
                      </Badge>
                    </div>
                    {shop.location && (
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-1 truncate">
                        <MapPin size={11} className="shrink-0" />
                        <span>{shop.location}</span>
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-amber-600">
                      <Star size={12} className="fill-amber-400 text-amber-400" />
                      <span>{Number(shop.average_rating ?? 0).toFixed(1)}</span>
                      <span className="text-[11px] text-slate-400 font-normal">
                        ({Number(shop.review_count ?? 0)} reviews)
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
