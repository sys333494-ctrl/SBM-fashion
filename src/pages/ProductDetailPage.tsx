import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { ProductCard, ProductImageFrame } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR, t } from '../lib/i18n.ts';
import {
  buildProductInquiryWhatsAppMessage,
  buildWhatsAppUrl,
} from '../lib/whatsapp.ts';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    lang,
    navigate,
    addToCart,
    wishlist,
    toggleWishlist,
    paymentConfig,
  } = useStore();

  const product = products.find((p) => p.slug === slug);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setActiveImageIdx(0);
    setQuantity(1);
    setZoomed(false);
    if (product) {
      setSelectedSize(product.sizes[0] || '');
      setSelectedColor(product.colors[0]?.name || '');
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const scriptId = 'sbm-product-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      description: product.description,
      category: product.categoryName,
      brand: { '@type': 'Brand', name: 'SBM FASHION' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'PKR',
        price: product.price,
        availability:
          product.stock > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
        url: window.location.href,
      },
    });
    return () => {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [product]);

  if (!product) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#F5F2EB]">Piece Not Found</h1>
        <p className="mt-2 text-sm text-[#A19E95]">
          This ensemble may have been archived or sold out.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 bg-[#D4AF37] px-6 py-3 text-xs font-semibold text-[#09090B]"
        >
          Return to Shop
        </button>
      </main>
    );
  }

  const isWishlisted = wishlist.includes(product.id);
  const activeImage = product.images[activeImageIdx] || product.images[0];
  const related = products
    .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
    .slice(0, 3);

  const whatsappUrl = buildWhatsAppUrl(
    buildProductInquiryWhatsAppMessage(product, selectedSize, selectedColor)
  );

  const handleAdd = () => {
    addToCart(
      product,
      selectedSize || product.sizes[0],
      selectedColor || product.colors[0]?.name || 'Default',
      quantity
    );
  };

  const handleBuyNow = () => {
    addToCart(
      product,
      selectedSize || product.sizes[0],
      selectedColor || product.colors[0]?.name || 'Default',
      quantity
    );
    navigate('/checkout');
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb Back Navigation */}
      <button
        type="button"
        onClick={() => navigate(`/shop?category=${product.categorySlug}`)}
        className="mb-8 inline-flex items-center gap-2 text-xs font-medium text-[#A19E95] hover:text-[#D4AF37]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to {product.categoryName}</span>
      </button>

      {/* Contiguous PDP Split: Sticky Gallery Left, Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        {/* Left Gallery */}
        <div className="space-y-4 lg:sticky lg:top-24 lg:col-span-7">
          <div
            onClick={() => setZoomed((z) => !z)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setZoomed((z) => !z);
            }}
            aria-label="Toggle image detail zoom"
            className="relative aspect-[3/4] max-h-[760px] w-full cursor-zoom-in overflow-hidden border border-white/10 bg-[#111114]"
          >
            <ProductImageFrame
              src={activeImage?.url || ''}
              alt={activeImage?.alt || product.name}
              className={`h-full w-full object-cover object-top transition-transform duration-500 ${
                zoomed ? 'scale-125 cursor-zoom-out' : 'scale-100'
              }`}
            />
            {activeImage?.variantLabel && (
              <div className="absolute bottom-4 left-4 bg-[#09090B]/85 px-3 py-1.5 text-xs text-[#D4AF37] border border-white/10">
                {activeImage.variantLabel} · Click to {zoomed ? 'reset' : 'zoom'}
              </div>
            )}
          </div>

          {/* Multi-Image Thumbnails */}
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
            {product.images.map((img, idx) => (
              <button
                key={`${img.url}-${idx}`}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`aspect-[3/4] overflow-hidden border transition-colors ${
                  activeImageIdx === idx
                    ? 'border-[#D4AF37]'
                    : 'border-white/10 opacity-70 hover:opacity-100'
                }`}
              >
                <ProductImageFrame
                  src={img.url}
                  alt={img.alt}
                  className="h-full w-full object-cover object-top"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="border border-white/10 bg-[#111114] p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A19E95]">
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{product.sku}</span>
              <span aria-hidden="true">·</span>
              {product.stock > 0 ? (
                <span className="text-[#D4AF37] tabular-nums">
                  {product.stock} in stock
                </span>
              ) : (
                <span className="text-rose-400">Sold Out</span>
              )}
            </div>

            <h1
              className={`mt-3 font-display text-3xl font-semibold leading-tight text-[#F5F2EB] sm:text-4xl ${
                lang === 'ur' ? 'font-urdu' : ''
              }`}
            >
              {lang === 'ur' ? product.nameUr : product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#D4AF37]">
                {formatPKR(product.price)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="font-mono text-sm tabular-nums text-zinc-500 line-through">
                  {formatPKR(product.compareAtPrice)}
                </span>
              )}
            </div>

            <p
              className={`mt-4 text-sm leading-relaxed text-[#A19E95] ${
                lang === 'ur' ? 'font-urdu' : ''
              }`}
            >
              {lang === 'ur' ? product.descriptionUr : product.description}
            </p>

            {/* Craftsmanship Specification Rows */}
            <dl className="mt-6 space-y-2.5 border-y border-white/10 py-4 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-[#A19E95]">Fabric</dt>
                <dd className="text-right font-medium text-[#F5F2EB]">
                  {product.fabric}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#A19E95]">Embroidery</dt>
                <dd className="text-right font-medium text-[#F5F2EB]">
                  {product.embroidery}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#A19E95]">Set Includes</dt>
                <dd className="text-right font-medium text-[#F5F2EB]">
                  {product.pieces}
                </dd>
              </div>
            </dl>

            {/* Colour Selector */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#F5F2EB]">
                  {t(lang, 'selectColor')}
                </span>
                <span className="text-[#D4AF37]">{selectedColor}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {product.colors.map((col) => (
                  <button
                    key={col.name}
                    type="button"
                    onClick={() => setSelectedColor(col.name)}
                    className={`flex min-h-[40px] items-center gap-2 border px-3 py-1.5 text-xs transition-colors ${
                      selectedColor === col.name
                        ? 'border-[#D4AF37] bg-[#18181D] text-[#F5F2EB]'
                        : 'border-white/15 text-[#A19E95] hover:border-white/30'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 border border-white/25"
                      style={{ backgroundColor: col.hex }}
                    />
                    <span>{col.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Size Selector */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#F5F2EB]">
                  {t(lang, 'selectSize')}
                </span>
                <span className="text-[#A19E95]">Pakistani Standard Sizing</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`min-h-[40px] min-w-[48px] border px-3.5 py-2 text-xs font-medium transition-colors ${
                      selectedSize === sz
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                        : 'border-white/15 text-[#F5F2EB] hover:border-[#C6A355]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & Action Buttons */}
            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-white/15 bg-[#09090B]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-11 w-11 items-center justify-center text-[#A19E95] hover:text-[#F5F2EB]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
                    }
                    aria-label="Increase quantity"
                    className="flex h-11 w-11 items-center justify-center text-[#A19E95] hover:text-[#F5F2EB]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={handleAdd}
                  className="flex-1 min-h-[44px] border border-[#D4AF37] bg-transparent px-5 py-3 text-xs font-semibold tracking-wider uppercase text-[#D4AF37] transition-colors hover:bg-[#D4AF37]/10 disabled:opacity-40"
                >
                  {product.stock > 0 ? t(lang, 'addToCart') : t(lang, 'outOfStock')}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className="flex h-11 w-11 items-center justify-center border border-white/15 text-[#F5F2EB] hover:border-[#D4AF37]"
                >
                  <Heart
                    className="h-4 w-4"
                    fill={isWishlisted ? '#D4AF37' : 'none'}
                    stroke={isWishlisted ? '#D4AF37' : 'currentColor'}
                  />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
                className="w-full min-h-[46px] bg-[#D4AF37] px-6 py-3 text-xs font-semibold tracking-wider uppercase text-[#09090B] transition-colors hover:bg-[#E2C25B] disabled:opacity-40"
              >
                {t(lang, 'buyNow')}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full min-h-[44px] items-center justify-center gap-2 border border-white/15 bg-[#09090B] px-5 py-3 text-xs font-medium text-[#F5F2EB] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
              >
                <MessageCircle className="h-4 w-4 text-[#D4AF37]" />
                <span>{t(lang, 'orderViaWhatsapp')} (03427491618)</span>
              </a>
            </div>

            {/* Trust & Delivery Assurance */}
            <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs text-[#A19E95]">
              <div className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>
                  Free delivery across Pakistan above{' '}
                  {formatPKR(paymentConfig.freeShippingThreshold)}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>
                  100% Authentic SBM FASHION craftsmanship inspected in Gujrat
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>
                  Cash on Delivery, Raast / Bank Transfer, and WhatsApp Concierge
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Pieces */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-white/10 pt-14">
          <h2 className="font-display text-3xl font-semibold text-[#F5F2EB]">
            More from {product.categoryName}
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
