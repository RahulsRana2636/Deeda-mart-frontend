'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, MousePointerClick, Search, TrendingUp } from 'lucide-react';
import { searchApi } from '../services/searchApi';
import type { SearchAnalyticsSummary } from '../types/search.types';

export const AdminSearchAnalyticsWidget: React.FC<{ days?: number }> = ({ days = 30 }) => {
  const [state, setState] = useState<{
    loadedDays: number | null;
    summary: SearchAnalyticsSummary | null;
  }>({ loadedDays: null, summary: null });

  useEffect(() => {
    let cancelled = false;
    searchApi
      .getAdminAnalytics(days)
      .then((res) => {
        if (!cancelled) setState({ loadedDays: days, summary: res });
      })
      .catch(() => {
        if (!cancelled) setState({ loadedDays: days, summary: null });
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  const loading = state.loadedDays !== days;
  const summary = state.loadedDays === days ? state.summary : null;

  if (loading && !summary) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-5 animate-pulse">
        <div className="h-4 w-48 bg-slate-200 rounded mb-4" />
        <div className="grid grid-cols-3 gap-4">
          <div className="h-16 bg-slate-100 rounded-lg" />
          <div className="h-16 bg-slate-100 rounded-lg" />
          <div className="h-16 bg-slate-100 rounded-lg" />
        </div>
      </div>
    );
  }

  if (!summary) return null;

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Search size={18} className="text-indigo-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Search &amp; Discovery Insights
            </h3>
            <p className="text-xs text-slate-500">
              Customer query volume, click-through engagement, and zero-result catalog gaps (last {summary.periodDays} days)
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-[11px] font-semibold text-slate-500">Total Searches</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {summary.totalSearches.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {summary.uniqueQueries} unique queries
          </p>
        </div>

        <div className="p-3.5 rounded-lg bg-indigo-50/50 border border-indigo-100">
          <p className="text-[11px] font-semibold text-indigo-700 flex items-center gap-1">
            <MousePointerClick size={12} />
            Click-Through Rate
          </p>
          <p className="text-xl font-extrabold text-indigo-900 mt-1">
            {summary.clickThroughRate}%
          </p>
          <p className="text-[11px] text-indigo-600 mt-0.5">
            {summary.clickThroughCount} result clicks
          </p>
        </div>

        <div className="p-3.5 rounded-lg bg-amber-50/50 border border-amber-100">
          <p className="text-[11px] font-semibold text-amber-700 flex items-center gap-1">
            <AlertCircle size={12} />
            Zero-Result Rate
          </p>
          <p className="text-xl font-extrabold text-amber-900 mt-1">
            {summary.zeroResultRate}%
          </p>
          <p className="text-[11px] text-amber-700 mt-0.5">
            {summary.zeroResultSearches} missed searches
          </p>
        </div>

        <div className="p-3.5 rounded-lg bg-emerald-50/50 border border-emerald-100">
          <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
            <TrendingUp size={12} />
            Top Query
          </p>
          <p className="text-sm font-bold text-emerald-950 mt-1 truncate">
            {summary.topQueries[0]?.query || 'No searches yet'}
          </p>
          <p className="text-[11px] text-emerald-700 mt-0.5">
            {summary.topQueries[0]
              ? `${summary.topQueries[0].searchCount} searches`
              : 'Awaiting traffic'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="border border-slate-200 rounded-lg p-3.5">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
            Top Customer Queries
          </h4>
          {summary.topQueries.length === 0 ? (
            <p className="text-xs text-slate-400">No search query data recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {summary.topQueries.slice(0, 6).map((item) => (
                <div
                  key={item.query}
                  className="py-2 flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-slate-800 truncate pr-2">
                    {item.query}
                  </span>
                  <div className="flex items-center gap-3 shrink-0 text-[11px] text-slate-500">
                    <span>{item.searchCount} searches</span>
                    <span>avg {item.avgResults} hits</span>
                    <span className="font-semibold text-indigo-600">
                      {item.clickCount} clicks
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-slate-200 rounded-lg p-3.5">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
            Zero-Result Catalog Gaps
          </h4>
          {summary.zeroResultQueries.length === 0 ? (
            <p className="text-xs text-slate-400">
              No zero-result search gaps in this period.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {summary.zeroResultQueries.slice(0, 6).map((item) => (
                <div
                  key={item.query}
                  className="py-2 flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-rose-700 truncate pr-2">
                    {item.query}
                  </span>
                  <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full shrink-0">
                    {item.missCount} misses
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default AdminSearchAnalyticsWidget;
