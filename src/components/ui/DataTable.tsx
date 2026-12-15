import React from 'react';
import { Search, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  render?: (item: T, index: number) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    limit: number;
    onPageChange: (page: number) => void;
    onLimitChange?: (limit: number) => void;
  };
  emptyState?: React.ReactNode;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectAll?: (checked: boolean) => void;
  onSelectRow?: (id: string, checked: boolean) => void;
  getId?: (item: T) => string;
}

export function DataTable<T>({
  columns,
  data,
  loading = false,
  searchPlaceholder = 'Search records...',
  searchValue,
  onSearchChange,
  filters,
  actions,
  pagination,
  emptyState,
  selectable = false,
  selectedIds = [],
  onSelectAll,
  onSelectRow,
  getId = (item: T) => String((item as { id?: string | number }).id ?? ''),
}: DataTableProps<T>) {
  const allSelected =
    selectable && data.length > 0 && data.every((item) => selectedIds.includes(getId(item)));

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
      {/* Table Toolbar */}
      {(onSearchChange !== undefined || filters || actions) && (
        <div className="p-3.5 border-b border-slate-200 bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-2">
            {onSearchChange !== undefined && (
              <div className="relative flex-1 max-w-sm">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchValue || ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full h-8 pl-9 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:border-indigo-500 focus:outline-none transition-colors"
                />
              </div>
            )}
            {filters}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
              {selectable && (
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => onSelectAll?.(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 font-semibold ${
                    col.align === 'center'
                      ? 'text-center'
                      : col.align === 'right'
                      ? 'text-right'
                      : 'text-left'
                  } ${col.width || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700 font-normal">
            {loading ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="py-16 text-center"
                >
                  <div className="flex flex-col items-center justify-center gap-2 text-slate-500">
                    <Loader2 size={24} className="animate-spin text-indigo-600" />
                    <span className="text-xs font-medium">Loading data...</span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="py-12 text-center"
                >
                  {emptyState || (
                    <div className="text-slate-500 text-xs py-4">No records found.</div>
                  )}
                </td>
              </tr>
            ) : (
              data.map((item, idx) => {
                const id = getId(item);
                const isSelected = selectedIds.includes(id);

                return (
                  <tr
                    key={id || idx}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      isSelected ? 'bg-indigo-50/40' : ''
                    }`}
                  >
                    {selectable && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => onSelectRow?.(id, e.target.checked)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                    )}
                    {columns.map((col) => {
                      const rowVal = typeof item === 'object' && item !== null && col.key in item ? (item as Record<string, unknown>)[col.key] : undefined;
                      return (
                        <td
                          key={col.key}
                          className={`px-4 py-3 ${
                            col.align === 'center'
                              ? 'text-center'
                              : col.align === 'right'
                              ? 'text-right'
                              : 'text-left'
                          }`}
                        >
                          {col.render ? col.render(item, idx) : (rowVal as React.ReactNode) ?? '—'}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pagination && (
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              Showing{' '}
              <strong className="font-semibold text-slate-800">
                {pagination.totalItems > 0
                  ? (pagination.currentPage - 1) * pagination.limit + 1
                  : 0}
              </strong>{' '}
              to{' '}
              <strong className="font-semibold text-slate-800">
                {Math.min(pagination.currentPage * pagination.limit, pagination.totalItems)}
              </strong>{' '}
              of{' '}
              <strong className="font-semibold text-slate-800">
                {pagination.totalItems}
              </strong>{' '}
              results
            </span>

            {pagination.onLimitChange && (
              <div className="hidden sm:flex items-center gap-1.5 border-l border-slate-200 pl-3">
                <span>Rows:</span>
                <select
                  value={pagination.limit}
                  onChange={(e) => pagination.onLimitChange?.(Number(e.target.value))}
                  className="h-7 px-2 bg-white border border-slate-200 rounded text-xs text-slate-700 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  {[10, 20, 50, 100].map((num) => (
                    <option key={num} value={num}>
                      {num}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => pagination.onPageChange(Math.max(pagination.currentPage - 1, 1))}
              disabled={pagination.currentPage <= 1 || loading}
              className="h-7 px-2.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-medium inline-flex items-center gap-1"
            >
              <ChevronLeft size={14} />
              <span className="hidden xs:inline">Prev</span>
            </button>

            <span className="px-2 text-xs font-medium text-slate-700">
              Page {pagination.currentPage} of {Math.max(pagination.totalPages, 1)}
            </span>

            <button
              onClick={() =>
                pagination.onPageChange(
                  Math.min(pagination.currentPage + 1, pagination.totalPages)
                )
              }
              disabled={pagination.currentPage >= pagination.totalPages || loading}
              className="h-7 px-2.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-medium inline-flex items-center gap-1"
            >
              <span className="hidden xs:inline">Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;
