import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { t } from '../lib/i18n.ts';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';

export function ShopPage() {
  const { route, navigate, categories, products, lang, loadingStore } = useStore();

  const searchParams = useMemo(() => {
    const idx = route.indexOf('?');
    return new URLSearchParams(idx >= 0 ? route.slice(idx) : '');
  }, [route]);

  const initialCategory = searchParams.get('category') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [selectedSize, setSelectedSize] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSearchTerm(searchParams.get('q') || '');
  }, [searchParams]);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.sizes.forEach((s) => set.add(s)));
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory === 'new-arrivals') {
        if (!p.isNewArrival) return false;
      } else if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) {
        return false;
      }
      if (selectedSize !== 'all' && !p.sizes.includes(selectedSize)) {
        return false;
      }
      if (inStockOnly && p.stock <= 0) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.nameUr} ${p.categoryName} ${p.fabric} ${p.embroidery} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'newest') {
      return [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [products, selectedCategory, selectedSize, inStockOnly, searchTerm, sortBy]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const selectCategory = (slug: string) => {
    setSelectedCategory(slug);
    const params = new URLSearchParams();
    if (slug !== 'all') params.set('category', slug);
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    const qs = params.toString();
    navigate(qs ? `/shop?${qs}` : '/shop');
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-white/10 pb-8">
        <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
          SBM FASHION Catalog
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#F5F2EB] sm:text-5xl">
          {activeCategoryObj
            ? lang === 'ur'
              ? activeCategoryObj.nameUr
              : activeCategoryObj.name
            : t(lang, 'allCategories')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#A19E95]">
          {activeCategoryObj
            ? lang === 'ur'
              ? activeCategoryObj.descriptionUr
              : activeCategoryObj.description
            : 'Browse every handcrafted Pakistani bridal, formal, luxury pret, party wear, embroidered, and lawn silhouette.'}
        </p>
      </div>

      {/* Category Interactive Filter Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => selectCategory('all')}
          className={`min-h-[40px] border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            selectedCategory === 'all'
              ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
              : 'border-white/15 text-[#A19E95] hover:border-[#C6A355] hover:text-[#F5F2EB]'
          }`}
        >
          {t(lang, 'allCategories')}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => selectCategory(cat.slug)}
            className={`min-h-[40px] border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              selectedCategory === cat.slug
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                : 'border-white/15 text-[#A19E95] hover:border-[#C6A355] hover:text-[#F5F2EB]'
            }`}
          >
            {lang === 'ur' ? cat.nameUr : cat.name}
          </button>
        ))}
      </div>

      {/* Search, Size & Sort Controls */}
      <div className="mt-6 grid grid-cols-1 gap-4 border border-white/10 bg-[#111114] p-4 md:grid-cols-12 md:items-center">
        <div className="flex items-center gap-2 border border-white/10 bg-[#09090B] px-3 py-2 md:col-span-5">
          <Search className="h-4 w-4 text-[#A19E95] shrink-0" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t(lang, 'searchPlaceholder')}
            className="w-full bg-transparent text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
              className="text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 md:col-span-3">
          <SlidersHorizontal className="h-4 w-4 text-[#D4AF37] shrink-0" />
          <select
            aria-label="Filter by size"
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="w-full min-h-[40px] border border-white/10 bg-[#09090B] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
          >
            <option value="all">All Sizes</option>
            {allSizes.map((sz) => (
              <option key={sz} value={sz}>
                Size: {sz}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="w-full min-h-[40px] border border-white/10 bg-[#09090B] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center justify-end gap-2 text-xs text-[#A19E95] md:col-span-2">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="h-4 w-4 accent-[#D4AF37]"
          />
          <span>In Stock Only</span>
        </label>
      </div>

      {/* Results Summary */}
      <div className="mt-6 flex items-center justify-between text-xs text-[#A19E95]">
        <span className="tabular-nums">
          Showing {filteredProducts.length}{' '}
          {filteredProducts.length === 1 ? 'dress' : 'dresses'}
        </span>
        {(selectedCategory !== 'all' || searchTerm || selectedSize !== 'all' || inStockOnly) && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setSelectedSize('all');
              setInStockOnly(false);
              selectCategory('all');
            }}
            className="text-[#D4AF37] hover:underline"
          >
            Reset All Filters
          </button>
        )}
      </div>

      {/* Product Grid */}
      {loadingStore ? (
        <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="aspect-[3/4] animate-pulse border border-white/10 bg-[#111114]"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="mt-12 border border-white/10 bg-[#111114] px-6 py-14 text-center">
          <p className="font-display text-2xl text-[#F5F2EB]">
            No dresses matched your current selection
          </p>
          <p className="mt-2 text-sm text-[#A19E95]">
            Try clearing your filters or message our Gujrat styling concierge on WhatsApp for custom bridal and formal requests.
          </p>
          <button
            type="button"
            onClick={() => selectCategory('all')}
            className="mt-6 bg-[#D4AF37] px-6 py-3 text-xs font-semibold text-[#09090B] hover:bg-[#E2C25B]"
          >
            View All Collections
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
