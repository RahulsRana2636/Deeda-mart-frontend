'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Clock,
  Flame,
  Package,
  Search,
  ShieldCheck,
  Store,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useSearchStore } from '../store/useSearchStore';
import { formatPrice } from '@/lib/data-normalizers';

interface SearchAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmitQuery: (query: string) => void;
  onSelectCategory?: (category: string) => void;
  onSelectBrand?: (brand: string) => void;
  onSelectShop?: (shopId: string) => void;
  placeholder?: string;
}

export const SearchAutocompleteInput: React.FC<SearchAutocompleteInputProps> = ({
  value,
  onChange,
  onSubmitQuery,
  onSelectCategory,
  onSelectBrand,
  onSelectShop,
  placeholder = 'Search products, brands, stores...',
}) => {
  const router = useRouter();
  const { user } = useAuthStore();
  const isAuthenticated = Boolean(user);

  const {
    suggestions,
    suggestionsLoading,
    history,
    trending,
    fetchSuggestions,
    fetchHistory,
    fetchTrending,
    removeHistoryItem,
    clearHistory,
  } = useSearchStore();

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void fetchHistory(isAuthenticated);
    void fetchTrending();
  }, [isAuthenticated, fetchHistory, fetchTrending]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      void fetchSuggestions(value);
    }, 220);
    return () => clearTimeout(timer);
  }, [value, isOpen, fetchSuggestions]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmed = value.trim();
  const filteredHistory = history
    .filter((h) => !trimmed || h.query.toLowerCase().includes(trimmed.toLowerCase()))
    .slice(0, 5);

  const suggestedProducts = trimmed ? suggestions?.products || [] : [];
  const suggestedCategories = trimmed ? suggestions?.categories || [] : [];
  const suggestedBrands = trimmed ? suggestions?.brands || [] : [];
  const suggestedShops = trimmed ? suggestions?.shops || [] : [];
  const trendingList =
    (suggestions?.trending && suggestions.trending.length > 0
      ? suggestions.trending
      : trending) || [];

  const flatQueryOptions: Array<{ type: 'history' | 'trending' | 'product'; label: string; id?: string }> = [
    ...filteredHistory.map((h) => ({ type: 'history' as const, label: h.query })),
    ...(!trimmed
      ? trendingList.slice(0, 5).map((t) => ({ type: 'trending' as const, label: t.query }))
      : []),
    ...suggestedProducts.map((p) => ({
      type: 'product' as const,
      label: p.name,
      id: p.id,
    })),
  ];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (!isOpen) return;

    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatQueryOptions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatQueryOptions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatQueryOptions.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? flatQueryOptions.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter' && activeIndex >= 0 && flatQueryOptions[activeIndex]) {
      e.preventDefault();
      const picked = flatQueryOptions[activeIndex];
      setIsOpen(false);
      setActiveIndex(-1);
      if (picked.type === 'product' && picked.id) {
        router.push(`/products/${picked.id}`);
      } else {
        onChange(picked.label);
        onSubmitQuery(picked.label);
      }
    }
  };

  const hasDropdownContent =
    filteredHistory.length > 0 ||
    trendingList.length > 0 ||
    suggestedProducts.length > 0 ||
    suggestedCategories.length > 0 ||
    suggestedBrands.length > 0 ||
    suggestedShops.length > 0;

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <div className="flex items-center">
        <input
          type="text"
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-label="Search products"
          aria-expanded={isOpen}
          aria-controls="marketplace-search-suggestions"
          aria-autocomplete="list"
          className="flex-1 h-9 md:h-10 px-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none min-w-0 bg-transparent"
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            aria-label="Clear search text"
            className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {isOpen && (hasDropdownContent || suggestionsLoading) && (
        <div
          id="marketplace-search-suggestions"
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden max-h-[75vh] overflow-y-auto"
        >
          {/* Recent Searches */}
          {filteredHistory.length > 0 && (
            <div className="p-2.5 border-b border-slate-100">
              <div className="flex items-center justify-between px-2 pb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Clock size={11} />
                  Recent Searches
                </span>
                <button
                  type="button"
                  onClick={() => void clearHistory(isAuthenticated)}
                  className="text-[10px] font-semibold text-slate-400 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={10} />
                  Clear
                </button>
              </div>
              <div className="space-y-0.5">
                {filteredHistory.map((item, idx) => {
                  const isHighlighted = activeIndex === idx;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition-colors ${
                        isHighlighted
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onChange(item.query);
                          setIsOpen(false);
                          onSubmitQuery(item.query);
                        }}
                        className="flex-1 flex items-center gap-2 text-left min-w-0 cursor-pointer"
                      >
                        <Clock size={13} className="text-slate-400 shrink-0" />
                        <span className="truncate font-medium">{item.query}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void removeHistoryItem(item.id, isAuthenticated);
                        }}
                        aria-label={`Remove ${item.query} from search history`}
                        className="p-1 text-slate-300 hover:text-rose-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Trending Searches */}
          {!trimmed && trendingList.length > 0 && (
            <div className="p-3 border-b border-slate-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-2">
                <Flame size={11} className="text-rose-500" />
                Trending Searches
              </p>
              <div className="flex flex-wrap gap-1.5">
                {trendingList.slice(0, 6).map((t) => (
                  <button
                    key={t.query}
                    type="button"
                    onClick={() => {
                      onChange(t.query);
                      setIsOpen(false);
                      onSubmitQuery(t.query);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    <Search size={10} />
                    <span>{t.query}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matching Categories, Brands, and Shops */}
          {trimmed &&
            (suggestedCategories.length > 0 ||
              suggestedBrands.length > 0 ||
              suggestedShops.length > 0) && (
              <div className="p-3 border-b border-slate-100 space-y-2.5 bg-slate-50/50">
                {suggestedCategories.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                      Categories:
                    </span>
                    {suggestedCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          if (onSelectCategory) {
                            onSelectCategory(cat.name);
                          } else {
                            router.push(`/?category=${encodeURIComponent(cat.name)}`);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-indigo-400 text-[11px] font-medium text-slate-700 hover:text-indigo-700 cursor-pointer"
                      >
                        <Tag size={10} className="text-indigo-500" />
                        <span>{cat.name}</span>
                      </button>
                    ))}
                  </div>
                )}

                {suggestedBrands.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                      Brands:
                    </span>
                    {suggestedBrands.map((br) => (
                      <button
                        key={br.id}
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          if (onSelectBrand) {
                            onSelectBrand(br.name);
                          } else {
                            router.push(`/?brand=${encodeURIComponent(br.name)}`);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-indigo-400 text-[11px] font-medium text-slate-700 hover:text-indigo-700 cursor-pointer"
                      >
                        {br.isVerified && (
                          <ShieldCheck size={10} className="text-emerald-600" />
                        )}
                        <span>{br.name}</span>
                      </button>
                    ))}
                  </div>
                )}

                {suggestedShops.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                      Shops:
                    </span>
                    {suggestedShops.map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          if (onSelectShop) {
                            onSelectShop(sh.id);
                          } else {
                            router.push(`/?shopId=${encodeURIComponent(sh.id)}`);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-indigo-400 text-[11px] font-medium text-slate-700 hover:text-indigo-700 cursor-pointer"
                      >
                        <Store size={10} className="text-indigo-500" />
                        <span>{sh.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

          {/* Product Matches */}
          {trimmed && suggestedProducts.length > 0 && (
            <div className="p-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 pb-1">
                Matching Products
              </p>
              <div className="divide-y divide-slate-100">
                {suggestedProducts.map((prod, idx) => {
                  const flatOffset = filteredHistory.length + idx;
                  const isHighlighted = activeIndex === flatOffset;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        router.push(`/products/${prod.id}`);
                      }}
                      className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                        isHighlighted ? 'bg-indigo-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                        {prod.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={prod.image_url}
                            alt={prod.name}
                            className="w-full h-full object-contain p-0.5"
                          />
                        ) : (
                          <Package size={15} className="text-slate-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {prod.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {[prod.brand, prod.category].filter(Boolean).join(' • ') ||
                            'Verified Product'}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-slate-900 shrink-0">
                        {formatPrice(prod.effectivePrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {suggestionsLoading && trimmed && suggestedProducts.length === 0 && (
            <div className="px-4 py-3 text-xs text-slate-400">
              Searching catalog suggestions...
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchAutocompleteInput;
