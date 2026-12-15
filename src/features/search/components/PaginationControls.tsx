'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationControlsProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const PaginationControls: React.FC<PaginationControlsProps> = ({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
}) => {
  if (total === 0 || totalPages <= 1) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);

  const pages: number[] = [];
  const windowStart = Math.max(1, page - 2);
  const windowEnd = Math.min(totalPages, page + 2);
  for (let i = windowStart; i <= windowEnd; i++) {
    pages.push(i);
  }

  return (
    <div className="mt-8 pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        Showing <span className="font-semibold text-slate-800">{start}–{end}</span> of{' '}
        <span className="font-semibold text-slate-800">{total}</span> products
      </p>

      <nav aria-label="Pagination" className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft size={14} />
          <span>Prev</span>
        </button>

        {windowStart > 1 && (
          <>
            <button
              type="button"
              onClick={() => onPageChange(1)}
              className="h-8 min-w-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              1
            </button>
            {windowStart > 2 && <span className="text-xs text-slate-400 px-1">…</span>}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`h-8 min-w-8 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              p === page
                ? 'bg-indigo-600 text-white border border-indigo-600'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {p}
          </button>
        ))}

        {windowEnd < totalPages && (
          <>
            {windowEnd < totalPages - 1 && (
              <span className="text-xs text-slate-400 px-1">…</span>
            )}
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              className="h-8 min-w-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight size={14} />
        </button>
      </nav>
    </div>
  );
};

export default PaginationControls;
