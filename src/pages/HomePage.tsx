import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Search, Star } from 'lucide-react';
import { ProductCard, ProductImageFrame } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR, t } from '../lib/i18n.ts';

type ShowcaseTab = 'new' | 'bestsellers' | 'offers';

export function HomePage() {
  const {
    lang,
    setLang,
    categories,
    products,
    reviews,
    paymentConfig,
    navigate,
    loadingStore,
  } = useStore();

  const [activeTab, setActiveTab] = useState<ShowcaseTab>('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<
    'idle' | 'submitting' | 'done' | 'error'
  >('idle');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  const showcaseProducts = useMemo(() => {
    if (activeTab === 'new') {
      return products.filter((p) => p.isNewArrival).slice(0, 6);
    }
    if (activeTab === 'bestsellers') {
      return products.filter((p) => p.isBestSeller).slice(0, 6);
    }
    return products
      .filter((p) => p.isSpecialOffer || (p.compareAtPrice && p.compareAtPrice > p.price))
      .slice(0, 6);
  }, [products, activeTab]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterState('submitting');
    setNewsletterMsg('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = (await res.json()) as { subscribed?: boolean; error?: string };
      if (!res.ok) {
        setNewsletterState('error');
        setNewsletterMsg(data.error || 'Unable to subscribe.');
        return;
      }
      setNewsletterState('done');
      setNewsletterEmail('');
      setNewsletterMsg('Welcome to the SBM FASHION private preview list.');
    } catch {
      setNewsletterState('error');
      setNewsletterMsg('Network error. Please try again.');
    }
  };

  return (
    <main>
      {/* Section 1: Luxury Hero Banner */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#09090B]">
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            {/* Editorial Copy Column */}
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4AF37]">
                {t(lang, 'heroKicker')}
              </p>
              <h1
                className={`mt-4 font-display text-4xl font-semibold leading-[1.08] text-[#F5F2EB] sm:text-5xl lg:text-[3.5rem] [text-wrap:balance] ${
                  lang === 'ur' ? 'font-urdu leading-snug' : ''
                }`}
              >
                {t(lang, 'heroTitle')}
              </h1>
              <p
                className={`mt-5 max-w-lg text-base leading-relaxed text-[#A19E95] ${
                  lang === 'ur' ? 'font-urdu' : ''
                }`}
              >
                {t(lang, 'heroSubtitle')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="inline-flex min-h-[46px] items-center gap-2.5 bg-[#D4AF37] px-7 py-3 text-xs font-semibold tracking-wider uppercase text-[#09090B] transition-colors hover:bg-[#E2C25B] whitespace-nowrap"
                >
                  <span>{t(lang, 'shopNow')}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/shop?category=bridal-collection')}
                  className="inline-flex min-h-[46px] items-center border border-white/20 px-6 py-3 text-xs font-semibold tracking-wider uppercase text-[#F5F2EB] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap"
                >
                  {t(lang, 'exploreBridal')}
                </button>
              </div>

              <div className="mt-8 border-t border-white/10 pt-5 text-xs text-[#A19E95]">
                <span>{t(lang, 'freeShippingNote')} </span>
                <span className="font-mono text-[#D4AF37] tabular-nums">
                  {formatPKR(paymentConfig.freeShippingThreshold)}
                </span>
                <span aria-hidden="true"> · </span>
                <span>Cash on Delivery &amp; WhatsApp Concierge</span>
              </div>
            </div>

            {/* 16:9 Campaign Visual Anchor */}
            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[300px] aspect-[16/9] w-full overflow-hidden border border-white/10 bg-[#141418]">
                <ProductImageFrame
                  src="/src/assets/images/hero_sbm_luxury_bridal_1796923792627.jpg"
                  alt="SBM FASHION Obsidian Black and Antique Gold Bridal Pishwas Campaign"
                  className="h-full w-full object-cover object-center"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/75 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#D4AF37]">Winter Couture 2026</p>
                    <p className="font-display text-xl text-[#F5F2EB]">
                      Shab-e-Noor Zardozi Edition
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/product/shab-e-noor-obsidian-pishwas')
                    }
                    className="border border-[#D4AF37]/60 bg-[#09090B]/85 px-4 py-2 text-xs font-medium text-[#F5F2EB] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                  >
                    View Piece
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Below-Hero Utility Toolbar: Search + Language Toggle (EN / اردو) */}
          <div className="mt-10 flex flex-col gap-4 border border-white/10 bg-[#111114] p-4 sm:flex-row sm:items-center sm:justify-between">
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-1 items-center gap-2 border-b border-white/15 pb-1.5 sm:max-w-md sm:border-b-0 sm:pb-0"
            >
              <Search className="h-4 w-4 text-[#A19E95] shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                className="w-full bg-transparent text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium text-[#D4AF37] hover:text-[#E2C25B] whitespace-nowrap"
              >
                Search
              </button>
            </form>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <span className="text-xs text-[#A19E95]">Language</span>
              <div className="inline-flex border border-white/15 bg-[#09090B] p-0.5">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    lang === 'en'
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'text-[#A19E95] hover:text-[#F5F2EB]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ur')}
                  className={`font-urdu px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    lang === 'ur'
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'text-[#A19E95] hover:text-[#F5F2EB]'
                  }`}
                >
                  اردو
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Curated Showcase (New Arrivals / Best Sellers / Special Offers) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
              Curated Editions
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F5F2EB] sm:text-4xl">
              {activeTab === 'new'
                ? t(lang, 'newArrivals')
                : activeTab === 'bestsellers'
                ? t(lang, 'bestSellers')
                : t(lang, 'specialOffers')}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Curated Editions"
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                { key: 'new', label: t(lang, 'newArrivals') },
                { key: 'bestsellers', label: t(lang, 'bestSellers') },
                { key: 'offers', label: t(lang, 'specialOffers') },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={activeTab === tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-[40px] border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                    : 'border-white/15 bg-transparent text-[#A19E95] hover:border-[#C6A355] hover:text-[#F5F2EB]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loadingStore ? (
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="aspect-[3/4] animate-pulse border border-white/10 bg-[#111114]"
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {showcaseProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#C6A355] px-7 py-3 text-xs font-semibold tracking-wider uppercase text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#09090B]"
          >
            <span>Explore Full Catalog ({products.length} Pieces)</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Section 3: Featured Collections (All 8 Required Categories) */}
      <section className="border-y border-white/10 bg-[#0D0D10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
              Eight Signature Houses
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F5F2EB] sm:text-4xl">
              {t(lang, 'featuredCollections')}
            </h2>
            <p className="mt-2 text-sm text-[#A19E95]">
              Select any collection to browse handcrafted bridal wear, winter velvet formals, luxury pret, or summer Swiss lawn.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat, idx) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/shop?category=${cat.slug}`)}
                className="group flex flex-col justify-between border border-white/10 bg-[#111114] p-6 text-left transition-colors hover:border-[#D4AF37]"
              >
                <div>
                  <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
                    0{idx + 1}
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-semibold text-[#F5F2EB] group-hover:text-[#D4AF37]">
                    {lang === 'ur' ? cat.nameUr : cat.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#A19E95]">
                    {lang === 'ur' ? cat.descriptionUr : cat.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
                  <span>Browse Collection</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Client Reflections & Private Newsletter */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Customer Reviews */}
          <div className="lg:col-span-7">
            <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
              Verified Wearers Across Pakistan
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F5F2EB]">
              {t(lang, 'customerReviews')}
            </h2>

            <div className="mt-8 space-y-6">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="border border-white/10 bg-[#111114] p-6"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-1 text-[#D4AF37]" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-[#D4AF37]" />
                      ))}
                    </div>
                    <span className="text-xs text-[#A19E95]">{rev.date}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#F5F2EB]">
                    “{rev.comment}”
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#A19E95]">
                    <span className="font-semibold text-[#F5F2EB]">{rev.customerName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rev.city}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D4AF37]">{rev.productPurchased}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Newsletter & Atelier Invitation */}
          <div className="flex flex-col justify-between border border-[#C6A355]/30 bg-[#111114] p-8 lg:col-span-5">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
                Sook Kalan · Gujrat
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#F5F2EB]">
                {t(lang, 'newsletterTitle')}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A19E95]">
                {t(lang, 'newsletterSubtitle')}
              </p>

              <form onSubmit={handleNewsletter} className="mt-6 space-y-3">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email Address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 py-2.5 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={newsletterState === 'submitting'}
                  className="w-full min-h-[44px] bg-[#D4AF37] px-6 py-3 text-xs font-semibold tracking-wider uppercase text-[#09090B] hover:bg-[#E2C25B] disabled:opacity-50"
                >
                  {newsletterState === 'submitting' ? 'Joining...' : t(lang, 'subscribe')}
                </button>
              </form>

              {newsletterMsg && (
                <p
                  className={`mt-3 flex items-center gap-2 text-xs ${
                    newsletterState === 'error' ? 'text-rose-400' : 'text-[#D4AF37]'
                  }`}
                >
                  {newsletterState === 'done' && <Check className="h-4 w-4" />}
                  <span>{newsletterMsg}</span>
                </p>
              )}
            </div>

            <div className="mt-8 border-t border-white/10 pt-6 text-xs leading-relaxed text-[#A19E95]">
              <p className="font-semibold text-[#F5F2EB]">
                Bespoke Bridal &amp; Custom Stitching
              </p>
              <p className="mt-1">
                Book a private consultation at our Sook Kalan, Gujrat studio or message our stylists on WhatsApp at{' '}
                <a
                  href="tel:+923427491618"
                  className="font-mono text-[#D4AF37] hover:underline"
                >
                  03427491618
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
