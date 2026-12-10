import React, { useState } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR, t } from '../lib/i18n.ts';
import type { Product } from '../types.ts';

export function ProductImageFrame({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#141418] via-[#0E0E12] to-[#1A1610] text-center p-6 border border-white/10 ${className}`}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="mb-3 text-[#C6A355]"
        >
          <path
            d="M18 3L22 14L33 18L22 22L18 33L14 22L3 18L14 14L18 3Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
        <span className="font-display text-sm tracking-wide text-[#D4AF37]">
          SBM FASHION
        </span>
        <span className="mt-1 text-xs text-zinc-400 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { lang, navigate, addToCart, wishlist, toggleWishlist } = useStore();
  const [hovered, setHovered] = useState(false);

  const isWishlisted = wishlist.includes(product.id);
  const primaryImage = product.images[0]?.url || '';
  const secondaryImage = product.images[1]?.url || primaryImage;
  const displayName = lang === 'ur' ? product.nameUr : product.name;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    const defaultSize = product.sizes[0] || 'M';
    const defaultColor = product.colors[0]?.name || 'Obsidian Black';
    addToCart(product, defaultSize, defaultColor, 1);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    const defaultSize = product.sizes[0] || 'M';
    const defaultColor = product.colors[0]?.name || 'Obsidian Black';
    addToCart(product, defaultSize, defaultColor, 1);
    navigate('/checkout');
  };

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group flex flex-col bg-[#111114] border border-white/10 transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-[#C6A355]/50"
    >
      {/* 3:4 Portrait Imagery */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#16161B]">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          aria-label={`View ${product.name}`}
        >
          <ProductImageFrame
            src={hovered && secondaryImage ? secondaryImage : primaryImage}
            alt={product.images[0]?.alt || product.name}
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#09090B]/70 to-transparent" />
        </button>

        {/* Wishlist Affordance */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center bg-[#09090B]/80 text-[#F5F2EB] border border-white/15 transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          <Heart
            className="h-4 w-4"
            fill={isWishlisted ? '#D4AF37' : 'none'}
            stroke={isWishlisted ? '#D4AF37' : 'currentColor'}
          />
        </button>
      </div>

      {/* Uniform Card Metadata Order (Zero Pill Discipline) */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#A19E95]">
            <span>{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{product.sku}</span>
            {product.stock <= 0 ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-rose-400">{t(lang, 'outOfStock')}</span>
              </>
            ) : product.stock <= 5 ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#D4AF37]">{t(lang, 'lowStock')}</span>
              </>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => navigate(`/product/${product.slug}`)}
            className={`mt-2 text-left text-base font-semibold leading-snug text-[#F5F2EB] transition-colors hover:text-[#D4AF37] ${
              lang === 'ur' ? 'font-urdu text-right w-full' : ''
            }`}
          >
            {displayName}
          </button>

          <p className="mt-1.5 text-xs text-[#A19E95] line-clamp-1">
            {product.fabric} · {product.pieces}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-[15px] font-medium tabular-nums text-[#D4AF37]">
                {formatPKR(product.price)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="font-mono text-xs tabular-nums text-zinc-500 line-through">
                  {formatPKR(product.compareAtPrice)}
                </span>
              )}
            </div>
            <span className="text-xs text-[#A19E95]">
              {product.sizes.length} sizes
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleQuickAdd}
              className="flex min-h-[40px] items-center justify-center gap-1.5 border border-white/15 bg-transparent px-3 py-2 text-xs font-medium text-[#F5F2EB] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>{t(lang, 'addToCart')}</span>
            </button>
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleBuyNow}
              className="flex min-h-[40px] items-center justify-center bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E2C25B] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {t(lang, 'buyNow')}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
