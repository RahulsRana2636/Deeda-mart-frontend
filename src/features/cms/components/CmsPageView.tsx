'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calendar, FileText, ShieldCheck } from 'lucide-react';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import Skeleton from '@/components/ui/Skeleton';
import Badge from '@/components/ui/Badge';
import OptimizedImage from '@/components/ui/OptimizedImage';
import { formatDate } from '@/lib/data-normalizers';
import { cmsApi } from '../services/cmsApi';
import type { CmsPage } from '../types/cms.types';
import { SafeMarkdownRenderer } from './SafeMarkdownRenderer';

interface CmsPageViewProps {
  slug: string;
}

export const CmsPageView: React.FC<CmsPageViewProps> = ({ slug }) => {
  const [pageState, setPageState] = useState<{
    resolvedSlug: string | null;
    page: CmsPage | null;
    relatedPages: CmsPage[];
    notFound: boolean;
  }>({
    resolvedSlug: null,
    page: null,
    relatedPages: [],
    notFound: false,
  });

  useEffect(() => {
    let active = true;

    Promise.all([
      cmsApi.getPublicPageBySlug(slug),
      cmsApi.listPublicPages().catch(() => [] as CmsPage[]),
    ])
      .then(([loaded, all]) => {
        if (!active) return;
        setPageState({
          resolvedSlug: slug,
          page: loaded,
          relatedPages: all,
          notFound: false,
        });
        if (typeof document !== 'undefined') {
          document.title = loaded.metaTitle || `${loaded.title} | Deeda-Mart`;
        }
      })
      .catch(() => {
        if (!active) return;
        setPageState((prev) => ({
          resolvedSlug: slug,
          page: null,
          relatedPages: prev.relatedPages,
          notFound: true,
        }));
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const loading = pageState.resolvedSlug !== slug;
  const { page, relatedPages, notFound } = pageState;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <MarketplaceHeader />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-5 flex items-center justify-between gap-3 flex-wrap">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft size={14} />
            <span>Back to Marketplace</span>
          </Link>

          <Link
            href="/faq"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Visit Help &amp; FAQs →
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : notFound || !page ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <FileText size={36} className="mx-auto text-slate-300" />
            <h1 className="text-lg font-bold text-slate-900">Page Not Found</h1>
            <p className="text-xs text-slate-500">
              The requested document could not be found or is currently unpublished.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              Return Home
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <article className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {page.heroImageUrl && (
                <div className="h-44 sm:h-56 w-full bg-slate-100 overflow-hidden">
                  <OptimizedImage
                    src={page.heroImageUrl}
                    alt={page.heroAltText || page.title}
                    preset="shop_banner"
                    priority
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="p-6 sm:p-10">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge
                    variant={page.pageType === 'legal' ? 'primary' : page.pageType === 'policy' ? 'success' : 'neutral'}
                    size="sm"
                  >
                    <ShieldCheck size={11} className="mr-1" />
                    {page.pageType.toUpperCase()}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Calendar size={12} />
                    Updated {formatDate(page.updatedAt)} · v{page.version}
                  </span>
                </div>

                {page.summary && (
                  <p className="text-xs sm:text-sm text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 mb-6">
                    {page.summary}
                  </p>
                )}

                <SafeMarkdownRenderer content={page.content} />
              </div>
            </article>

            <aside className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Policies &amp; Information
                </h2>
                <nav className="space-y-1">
                  {relatedPages.map((item) => {
                    const isCurrent = item.slug === page.slug;
                    return (
                      <Link
                        key={item.id}
                        href={`/pages/${item.slug}`}
                        className={`block px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          isCurrent
                            ? 'bg-indigo-50 text-indigo-700 font-semibold'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {item.title}
                      </Link>
                    );
                  })}
                  <Link
                    href="/faq"
                    className="block px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  >
                    Frequently Asked Questions
                  </Link>
                </nav>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
