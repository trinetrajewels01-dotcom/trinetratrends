import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/seedCatalog';
import { formatINR } from '../utils/format';
import { SmartImage } from './SmartImage';

export const PredictiveSearchOverlay: React.FC = () => {
  const { searchOpen, setSearchOpen, products, navigate, logEvent } = useStore();
  const [queryText, setQueryText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQueryText('');
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && searchOpen) setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  const matches = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products
      .filter((p) => {
        const haystack = [p.title, p.category, p.subcategory, p.collection, p.material, ...(p.tags || [])]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 6);
  }, [products, queryText]);

  const matchedCategories = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return CATEGORIES.filter((c) => c !== 'All');
    return CATEGORIES.filter((c) => c !== 'All' && c.toLowerCase().includes(q));
  }, [queryText]);

  if (!searchOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (queryText.trim()) {
      logEvent({ eventType: 'search', queryText: queryText.trim(), featureUsed: 'predictive_search' });
    }
    navigate({ name: 'products', search: queryText.trim() || undefined });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-start justify-center pt-0 sm:pt-16 px-0 sm:px-4">
      <div
        className="fixed inset-0"
        onClick={() => setSearchOpen(false)}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-3xl bg-[#FAF9F6] border border-[#E5DFD3] shadow-2xl max-h-[85vh] flex flex-col">
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-5 py-4 border-b border-[#E5DFD3]">
          <Search className="w-5 h-5 text-[#645D54] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search jewellery, wedding thalis, choodi packs, mangalsutras..."
            className="w-full bg-transparent text-base text-[#171513] placeholder:text-[#968E83] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 text-[#645D54] hover:text-[#171513] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Categories */}
          <div className="md:col-span-4">
            <p className="text-[11px] font-semibold tracking-wider uppercase text-[#9E7C43] mb-3">
              Collections
            </p>
            <ul className="space-y-2">
              {matchedCategories.map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => {
                      logEvent({ eventType: 'search', queryText: queryText || cat, featureUsed: 'search_category' });
                      navigate({ name: 'products', category: cat });
                    }}
                    className="text-sm text-[#171513] hover:text-[#6E1D27] transition-colors cursor-pointer"
                  >
                    {cat}
                  </button>
                </li>
              ))}
              {matchedCategories.length === 0 && (
                <li className="text-xs text-[#645D54]">No matching categories</li>
              )}
            </ul>
          </div>

          {/* Matching Products */}
          <div className="md:col-span-8 md:border-l md:border-[#E5DFD3] md:pl-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[11px] font-semibold tracking-wider uppercase text-[#9E7C43]">
                {queryText.trim() ? `Matches for "${queryText.trim()}"` : 'Popular Pieces'}
              </p>
              <button
                type="button"
                onClick={handleSubmit}
                className="text-xs text-[#6E1D27] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {matches.length === 0 ? (
              <p className="text-sm text-[#645D54] py-6">
                No pieces found matching your query. Try searching for "thali", "choodi", "kundan", or "mangalsutra".
              </p>
            ) : (
              <div className="divide-y divide-[#E5DFD3]">
                {matches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      logEvent({
                        eventType: 'search',
                        queryText: queryText.trim() || 'browse',
                        selectedProductId: item.id,
                        featureUsed: 'predictive_search_click',
                      });
                      navigate({ name: 'product', id: item.id });
                    }}
                    className="w-full py-3 flex items-center gap-4 text-left hover:bg-[#F2EFE9]/60 transition-colors cursor-pointer"
                  >
                    <SmartImage
                      src={item.images[0]}
                      alt={item.title}
                      containerClassName="w-16 h-14 shrink-0 bg-[#F2EFE9] overflow-hidden"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#171513] truncate">{item.title}</p>
                      <p className="text-xs text-[#645D54] mt-0.5">
                        {item.category} · {item.collection}
                      </p>
                    </div>
                    <span className="text-sm font-medium tabular-nums text-[#171513] shrink-0">
                      {formatINR(item.price)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
