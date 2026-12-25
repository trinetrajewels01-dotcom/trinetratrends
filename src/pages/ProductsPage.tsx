import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/seedCatalog';
import { ProductCard } from '../components/ProductCard';
import { formatINR } from '../utils/format';

interface ProductsPageProps {
  initialCategory?: string;
  initialCollection?: string;
  initialSearch?: string;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
  initialCategory,
  initialCollection,
  initialSearch,
}) => {
  const { products, logEvent, cms, isAdmin, navigate } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'All');
  const [selectedCollection, setSelectedCollection] = useState<string>(initialCollection || 'All');
  const [selectedVendor, setSelectedVendor] = useState<string>('All');
  const [selectedSize, setSelectedSize] = useState<string>('All');
  const [selectedColor, setSelectedColor] = useState<string>('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(10000);
  const [search, setSearch] = useState<string>(initialSearch || '');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  const collections = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.collection).filter(Boolean)))],
    [products],
  );
  const vendors = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.vendor).filter(Boolean)))],
    [products],
  );
  const sizes = useMemo(() => {
    const s = new Set<string>();
    products.forEach((p) => p.variants?.forEach((v) => v.size && s.add(v.size)));
    return ['All', ...Array.from(s)];
  }, [products]);
  const colors = useMemo(() => {
    const c = new Set<string>();
    products.forEach((p) => p.variants?.forEach((v) => v.color && c.add(v.color)));
    return ['All', ...Array.from(c)];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (selectedCollection !== 'All' && p.collection !== selectedCollection) return false;
      if (selectedVendor !== 'All' && p.vendor !== selectedVendor) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (p.price > maxPrice) return false;
      if (selectedSize !== 'All' && !p.variants?.some((v) => v.size === selectedSize)) return false;
      if (selectedColor !== 'All' && !p.variants?.some((v) => v.color === selectedColor)) return false;
      if (q) {
        const hay = [p.title, p.category, p.subcategory, p.collection, p.material, ...(p.tags || [])]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [inStockOnly, maxPrice, products, search, selectedCategory, selectedCollection, selectedColor, selectedSize, selectedVendor, sortBy]);

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedCollection('All');
    setSelectedVendor('All');
    setSelectedSize('All');
    setSelectedColor('All');
    setInStockOnly(false);
    setMaxPrice(10000);
    setSearch('');
  };

  const FilterControls = () => (
    <div className="space-y-6 text-sm">
      {/* Availability */}
      <label className="flex items-center gap-2.5 cursor-pointer text-[#171513]">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="accent-[#6E1D27] w-4 h-4"
        />
        <span>In stock only</span>
      </label>

      {/* Price Slider */}
      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold uppercase tracking-wider text-[#645D54]">Max Price</span>
          <span className="tabular-nums font-medium text-[#171513]">{formatINR(maxPrice)}</span>
        </div>
        <input
          type="range"
          min={500}
          max={10000}
          step={250}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#6E1D27]"
        />
      </div>

      {/* Category */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#645D54] mb-2.5">Category</p>
        <div className="flex flex-col space-y-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`text-left py-1 text-sm transition-colors cursor-pointer ${
                selectedCategory === cat ? 'text-[#6E1D27] font-semibold' : 'text-[#645D54] hover:text-[#171513]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Collection */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#645D54] mb-2">
          Collection
        </label>
        <select
          value={selectedCollection}
          onChange={(e) => setSelectedCollection(e.target.value)}
          className="w-full px-3 py-2 border border-[#E5DFD3] bg-white text-sm text-[#171513]"
        >
          {collections.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Size */}
      {sizes.length > 1 && (
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#645D54] mb-2">
            Size
          </label>
          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DFD3] bg-white text-sm text-[#171513]"
          >
            {sizes.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      )}

      {/* Color */}
      {colors.length > 1 && (
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#645D54] mb-2">
            Colour
          </label>
          <select
            value={selectedColor}
            onChange={(e) => setSelectedColor(e.target.value)}
            className="w-full px-3 py-2 border border-[#E5DFD3] bg-white text-sm text-[#171513]"
          >
            {colors.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      )}

      {/* Vendor */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#645D54] mb-2">
          Artisan / Vendor
        </label>
        <select
          value={selectedVendor}
          onChange={(e) => setSelectedVendor(e.target.value)}
          className="w-full px-3 py-2 border border-[#E5DFD3] bg-white text-sm text-[#171513]"
        >
          {vendors.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full py-2 border border-[#E5DFD3] text-xs font-medium text-[#171513] hover:border-[#6E1D27] hover:text-[#6E1D27] transition-colors cursor-pointer"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      {/* Header */}
      <div className="pb-8 border-b border-[#E5DFD3] mb-8">
        <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-2">Catalog</p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#171513]">
            {selectedCategory !== 'All' ? selectedCategory : 'All Creations'}
          </h1>
          <p className="text-sm text-[#645D54] tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
          </p>
        </div>
      </div>

      {/* Category tabs + Search + Sort + Mobile Drawer trigger */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#171513] text-[#FAF9F6]'
                  : 'bg-[#F2EFE9] text-[#645D54] hover:text-[#171513]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onBlur={() => {
              if (search.trim()) logEvent({ eventType: 'search', queryText: search.trim(), featureUsed: 'catalog_filter' });
            }}
            placeholder="Filter by keyword..."
            className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white text-[#171513] w-48 focus:outline-none focus:border-[#6E1D27]"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort products"
            className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white text-[#171513]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden px-3.5 py-2 text-xs font-medium border border-[#171513] text-[#171513] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 pr-6 border-r border-[#E5DFD3]">
          <FilterControls />
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {products.length === 0 ? (
            <div className="py-20 text-center border border-[#E5DFD3] bg-white p-8">
              <p className="font-display text-3xl text-[#171513] mb-2">Collection Arriving Soon</p>
              <p className="text-sm text-[#645D54] max-w-md mx-auto mb-7 leading-relaxed">
                New handcrafted jewellery and customised wedding thalis will be published here shortly. Contact us or message us on Instagram for custom orders.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate({ name: 'contact' })}
                  className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] cursor-pointer"
                >
                  Contact Studio
                </button>
                <a
                  href={cms.instagramDmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-2.5 border border-[#171513] text-[#171513] text-sm font-medium hover:bg-[#171513] hover:text-white transition-colors"
                >
                  DM {cms.instagramHandle}
                </a>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'admin' })}
                    className="px-6 py-2.5 border border-[#6E1D27] text-[#6E1D27] text-sm font-medium hover:bg-[#6E1D27] hover:text-white cursor-pointer"
                  >
                    Add Products in Admin
                  </button>
                )}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center border border-[#E5DFD3] bg-white p-8">
              <p className="font-display text-2xl text-[#171513] mb-2">No matching pieces</p>
              <p className="text-sm text-[#645D54] mb-6">
                Adjust your filters or explore our full range of jewellery and wedding thalis.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-7 gap-y-11">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-Out Filter Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div className="fixed inset-0 bg-black/45" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-80 max-w-[90vw] bg-[#FAF9F6] h-full p-6 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#E5DFD3] mb-6">
              <h2 className="font-display text-2xl text-[#171513]">Filter &amp; Refine</h2>
              <button type="button" onClick={() => setDrawerOpen(false)} className="p-1 text-[#645D54] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterControls />
          </div>
        </div>
      )}
    </div>
  );
};
