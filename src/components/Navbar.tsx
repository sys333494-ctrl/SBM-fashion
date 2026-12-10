import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { t } from '../lib/i18n.ts';

export function Navbar() {
  const { route, navigate, cartCount, setIsCartOpen, lang } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentPath = route.split('?')[0];

  const navItems = [
    { label: t(lang, 'navShop'), href: '/shop' },
    { label: t(lang, 'navCollections'), href: '/shop?category=bridal-collection' },
    { label: t(lang, 'navAbout'), href: '/about' },
    { label: t(lang, 'navContact'), href: '/contact' },
    { label: t(lang, 'navAccount'), href: '/account' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/95 backdrop-blur-md">
      {/* Strict 3-Zone Top Bar Contract separated by gap-8 */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="font-display text-xl sm:text-2xl font-semibold tracking-[0.14em] text-[#F5F2EB] whitespace-nowrap shrink-0 transition-colors hover:text-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          SBM FASHION
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A19E95]"
        >
          {navItems.map((item) => {
            const targetPath = item.href.split('?')[0];
            const isActive =
              item.href.includes('?')
                ? route === item.href
                : currentPath === targetPath && !route.includes('category=bridal-collection');
            return (
              <button
                key={item.href}
                type="button"
                onClick={() => navigate(item.href)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#F5F2EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                  isActive ? 'text-[#D4AF37]' : ''
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-px bg-[#D4AF37]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action (Shopping Bag) + Mobile Menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex min-h-[40px] items-center gap-2 bg-[#D4AF37] px-4 py-2 text-xs font-semibold tracking-wide text-[#09090B] transition-colors hover:bg-[#E2C25B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F2EB]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="tabular-nums">
              {t(lang, 'bag')} ({cartCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-11 w-11 items-center justify-center border border-white/15 text-[#F5F2EB] md:hidden hover:border-[#D4AF37]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Panel */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0D0D10] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {navItems.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => {
                  navigate(item.href);
                  setMobileOpen(false);
                }}
                className="flex min-h-[44px] items-center justify-between border-b border-white/5 px-2 text-left text-sm font-medium text-[#F5F2EB] hover:text-[#D4AF37]"
              >
                <span>{item.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                navigate('/admin');
                setMobileOpen(false);
              }}
              className="flex min-h-[44px] items-center justify-between px-2 text-left text-sm font-medium text-[#A19E95] hover:text-[#D4AF37]"
            >
              <span>Admin Dashboard</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
