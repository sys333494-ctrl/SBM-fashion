import React, { useEffect } from 'react';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  ReturnPolicyPage,
} from './pages/InfoPages.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';

function AppShell() {
  const { route, toast, products } = useStore();
  const pathname = route.split('?')[0];

  // Dynamic SEO page titles & descriptions
  useEffect(() => {
    let title = 'SBM FASHION – Your Style, Your Elegance | Pakistani Luxury Couture';
    if (pathname === '/shop') {
      title = 'Shop All Collections – SBM FASHION';
    } else if (pathname.startsWith('/product/')) {
      const slug = pathname.replace('/product/', '');
      const prod = products.find((p) => p.slug === slug);
      if (prod) title = `${prod.name} – SBM FASHION`;
    } else if (pathname === '/cart') {
      title = 'Shopping Bag – SBM FASHION';
    } else if (pathname === '/checkout') {
      title = 'Secure Checkout – SBM FASHION';
    } else if (pathname === '/account') {
      title = 'My Account & Order Tracking – SBM FASHION';
    } else if (pathname === '/admin') {
      title = 'Owner Admin Dashboard – SBM FASHION';
    } else if (pathname === '/about') {
      title = 'About Us – SBM FASHION Gujrat Atelier';
    } else if (pathname === '/contact') {
      title = 'Contact Us – SBM FASHION (03427491618)';
    } else if (pathname === '/privacy-policy') {
      title = 'Privacy Policy – SBM FASHION';
    } else if (pathname === '/return-policy') {
      title = 'Return & Exchange Policy – SBM FASHION';
    }
    document.title = title;
  }, [pathname, products]);

  const renderPage = () => {
    if (pathname === '/' || pathname === '') return <HomePage />;
    if (pathname === '/shop') return <ShopPage />;
    if (pathname.startsWith('/product/')) {
      return <ProductDetailPage slug={pathname.replace('/product/', '')} />;
    }
    if (pathname === '/cart') return <CartPage />;
    if (pathname === '/checkout') return <CheckoutPage />;
    if (pathname === '/account') return <AccountPage />;
    if (pathname === '/admin') return <AdminPage />;
    if (pathname === '/about') return <AboutPage />;
    if (pathname === '/contact') return <ContactPage />;
    if (pathname === '/privacy-policy') return <PrivacyPolicyPage />;
    if (pathname === '/return-policy') return <ReturnPolicyPage />;
    return <HomePage />;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#09090B] text-[#F5F2EB]">
      <Navbar />
      <div className="flex-1">{renderPage()}</div>
      <Footer />
      <CartDrawer />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 border border-[#D4AF37]/60 bg-[#111114] px-5 py-3 text-xs font-medium text-[#F5F2EB] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
