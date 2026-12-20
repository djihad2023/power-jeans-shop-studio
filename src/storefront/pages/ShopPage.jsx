import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from '@/lib/router-compat';
import { Search, SlidersHorizontal, X, Tag, Check } from 'lucide-react';
import { api } from '@/api/client';
import { useStore } from '../../context/StoreContext';
import ProductCard from '../components/ProductCard';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'popular', label: 'Most Popular' },
];

export default function ShopPage() {
  const { categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const category = searchParams.get('category') || 'all';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const sale = searchParams.get('sale') === 'true';
  const newArrival = searchParams.get('newArrival') === 'true';
  const inStock = searchParams.get('inStock') === 'true';

  const [searchDraft, setSearchDraft] = useState(search);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchDraft(search);
  }, [search]);

  const updateParam = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '' || value === false || value === 'all') {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      });
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await api.getProducts({
          category: category !== 'all' ? category : undefined,
          search: search || undefined,
          sort,
          sale: sale ? 'true' : undefined,
          newArrival: newArrival ? 'true' : undefined,
          inStock: inStock ? 'true' : undefined,
          limit: 60,
        });
        if (!active) return;
        setProducts(res.data || []);
        setTotal(res.pagination?.total ?? (res.data || []).length);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [category, search, sort, sale, newArrival, inStock]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam({ search: searchDraft.trim() });
  };

  const resetAll = () => {
    setSearchDraft('');
    setSearchParams(new URLSearchParams());
  };

  const activeCategoryName =
    category === 'all'
      ? sale
        ? 'Special Offers'
        : newArrival
          ? 'New Arrivals'
          : 'All Collection'
      : categories.find((c) => c.slug === category)?.name || 'Collection';

  const hasActiveFilters = category !== 'all' || Boolean(search) || sale || newArrival || inStock;

  return (
    <div className="page-enter bg-ivory">
      {/* Editorial Shop Header */}
      <section className="border-b border-stone-200 bg-alabaster">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] text-gold-600 uppercase">
            <span className="h-px w-6 bg-gold-500" />
            Power Jeans Catalog
          </p>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-4xl font-bold tracking-[0.05em] text-obsidian uppercase sm:text-5xl">
                {activeCategoryName}
              </h1>
              <p className="mt-1.5 text-sm text-stone-600">
                {loading ? 'Loading collection…' : `${total} curated piece${total === 1 ? '' : 's'} available`}
              </p>
            </div>

            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="flex w-full max-w-sm border border-stone-300 bg-white">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                  placeholder="Search by product name..."
                  className="w-full py-2.5 pl-9 pr-3 text-sm text-obsidian placeholder:text-stone-400 focus:outline-hidden"
                />
              </div>
              <button
                type="submit"
                className="bg-obsidian px-4 text-[11px] font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-600"
              >
                Find
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Category Filter Chips (fast horizontal scroll on mobile) */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-3">
          <button
            type="button"
            onClick={() => updateParam({ category: 'all' })}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold tracking-[0.08em] uppercase transition ${
              category === 'all'
                ? 'border-obsidian bg-obsidian text-ivory'
                : 'border-stone-300 bg-white text-stone-700 hover:border-obsidian'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateParam({ category: cat.slug })}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold tracking-[0.08em] uppercase transition ${
                category === cat.slug
                  ? 'border-obsidian bg-obsidian text-gold-300'
                  : 'border-stone-300 bg-white text-stone-700 hover:border-obsidian'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-stone-200 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className="inline-flex items-center gap-2 border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-obsidian transition hover:border-obsidian"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-gold-600" /> Filters
            </button>

            <button
              type="button"
              onClick={() => updateParam({ sale: !sale })}
              className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-semibold transition ${
                sale
                  ? 'border-oxblood bg-oxblood text-ivory'
                  : 'border-stone-300 bg-white text-stone-700 hover:border-oxblood'
              }`}
            >
              <Tag className="h-3 w-3" /> On Sale
            </button>

            <button
              type="button"
              onClick={() => updateParam({ inStock: !inStock })}
              className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-semibold transition ${
                inStock
                  ? 'border-olive bg-olive text-ivory'
                  : 'border-stone-300 bg-white text-stone-700 hover:border-olive'
              }`}
            >
              {inStock && <Check className="h-3 w-3" />} In Stock Only
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-oxblood hover:underline"
              >
                <X className="h-3.5 w-3.5" /> Clear all
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="shop-sort" className="hidden text-xs text-stone-500 sm:inline">
              Sort by:
            </label>
            <select
              id="shop-sort"
              value={sort}
              onChange={(e) => updateParam({ sort: e.target.value })}
              className="border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-obsidian focus:border-gold-500 focus:outline-hidden"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Expandable Quick Filters Drawer */}
        {filtersOpen && (
          <div className="mt-4 grid gap-4 border border-stone-200 bg-white p-5 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] text-stone-500 uppercase">
                Quick Collections
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => updateParam({ newArrival: !newArrival })}
                  className={`border px-3 py-1.5 text-xs font-semibold ${
                    newArrival ? 'border-obsidian bg-obsidian text-ivory' : 'border-stone-300 text-stone-700'
                  }`}
                >
                  New Arrivals
                </button>
                <button
                  type="button"
                  onClick={() => updateParam({ sale: !sale })}
                  className={`border px-3 py-1.5 text-xs font-semibold ${
                    sale ? 'border-oxblood bg-oxblood text-ivory' : 'border-stone-300 text-stone-700'
                  }`}
                >
                  Special Offers
                </button>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] text-stone-500 uppercase">
                Availability
              </p>
              <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-obsidian">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => updateParam({ inStock: e.target.checked })}
                  className="h-4 w-4 accent-obsidian"
                />
                Hide sold out products
              </label>
            </div>
            <div className="flex items-end justify-end">
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="bg-obsidian px-5 py-2 text-xs font-semibold tracking-[0.14em] text-ivory uppercase"
              >
                Apply Filters
              </button>
            </div>
          </div>
        )}

        {/* Active Search Feedback */}
        {search && (
          <p className="mt-5 text-sm text-stone-600">
            Showing results for <strong className="text-obsidian">&ldquo;{search}&rdquo;</strong>
          </p>
        )}

        {/* Error */}
        {error && (
          <div className="mt-8 border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Product Grid */}
        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[3/4] w-full bg-stone-200/70" />
                  <div className="mt-3 h-2.5 w-1/3 bg-stone-200" />
                  <div className="mt-2 h-4 w-3/4 bg-stone-200" />
                  <div className="mt-2 h-3.5 w-1/2 bg-stone-200" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="border border-stone-200 bg-white px-6 py-20 text-center">
              <p className="font-display text-2xl font-bold tracking-[0.06em] text-obsidian uppercase">
                No pieces matched your filters
              </p>
              <p className="mt-2 text-sm text-stone-500">
                Try clearing your search or exploring another category.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-6 bg-obsidian px-7 py-3 text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition hover:bg-gold-600"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
