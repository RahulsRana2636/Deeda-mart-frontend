'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, HelpCircle, Search } from 'lucide-react';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import Skeleton from '@/components/ui/Skeleton';
import { cmsApi } from '../services/cmsApi';
import type { CmsFaq, CmsFaqCategory } from '../types/cms.types';

const FAQ_CATEGORY_LABELS: Record<'all' | CmsFaqCategory, string> = {
  all: 'All Topics',
  general: 'General',
  orders: 'Orders',
  shipping: 'Shipping & Delivery',
  returns: 'Returns & Refunds',
  payments: 'Payments & GST',
  sellers: 'Selling & Shops',
  account: 'Account & Security',
};

export const FaqPageView: React.FC = () => {
  const [faqs, setFaqs] = useState<CmsFaq[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<'all' | CmsFaqCategory>('all');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    cmsApi
      .listPublicFaqs()
      .then((list) => {
        if (!active) return;
        setFaqs(list);
        if (list.length > 0) setOpenId(list[0].id);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter((f) => {
      if (activeCategory !== 'all' && f.category !== activeCategory) return false;
      if (!q) return true;
      return (
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q)
      );
    });
  }, [faqs, activeCategory, search]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <MarketplaceHeader />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft size={14} />
          <span>Back to Marketplace</span>
        </Link>

        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[11px] font-semibold mb-3">
            <HelpCircle size={12} />
            <span>Help Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
            Frequently Asked Questions
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mb-5">
            Find answers about order tracking, multi-seller shipments, returns, payments, GST invoices, and opening a storefront.
          </p>

          <div className="relative max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions (e.g. refund, invoice, tracking)..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-white text-slate-900 text-xs outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(FAQ_CATEGORY_LABELS) as Array<'all' | CmsFaqCategory>).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                activeCategory === cat
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'
              }`}
            >
              {FAQ_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
            <p className="text-sm font-bold text-slate-800">No matching FAQs found</p>
            <p className="text-xs text-slate-500 mt-1">
              Try a different keyword or select &ldquo;All Topics&rdquo;.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((faq) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-50/70 transition-colors"
                  >
                    <div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-indigo-600 mb-1">
                        {FAQ_CATEGORY_LABELS[faq.category] || faq.category}
                      </span>
                      <h2 className="text-sm font-bold text-slate-900">{faq.question}</h2>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-indigo-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
