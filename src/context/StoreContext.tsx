import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  CartItem,
  Category,
  CustomerProfile,
  CustomerReview,
  Language,
  PaymentGatewayConfig,
  Product,
  StoreBootstrapResponse,
} from '../types.ts';

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  categories: Category[];
  products: Product[];
  reviews: CustomerReview[];
  paymentConfig: PaymentGatewayConfig;
  loadingStore: boolean;
  storeError: string | null;
  refreshStore: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  shippingFee: number;
  cartTotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, size: string, color: string, quantity?: number) => void;
  updateCartQty: (productId: string, size: string, color: string, delta: number) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  customerToken: string | null;
  customer: CustomerProfile | null;
  setCustomerSession: (token: string | null, profile: CustomerProfile | null) => void;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const DEFAULT_PAYMENT_CONFIG: PaymentGatewayConfig = {
  codEnabled: true,
  freeShippingThreshold: 15000,
  standardShippingFee: 350,
  bankTransferEnabled: true,
  bankName: 'Meezan Bank Limited',
  accountTitle: 'SBM FASHION',
  iban: '',
  raastId: '03427491618',
  jazzcashTillNumber: '',
  easypaisaNumber: '03427491618',
  jazzcashMerchantConfigured: false,
  easypaisaMerchantConfigured: false,
  cardGatewayConfigured: false,
};

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'sbm_fashion_cart_v1';
const WISHLIST_STORAGE_KEY = 'sbm_fashion_wishlist_v1';
const LANG_STORAGE_KEY = 'sbm_fashion_lang_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(
    () => `${window.location.pathname}${window.location.search}` || '/'
  );
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<PaymentGatewayConfig>(DEFAULT_PAYMENT_CONFIG);
  const [loadingStore, setLoadingStore] = useState(true);
  const [storeError, setStoreError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Security rule: keep session tokens strictly in JS/React memory (never in localStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(`${window.location.pathname}${window.location.search}` || '/');
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === `${window.location.pathname}${window.location.search}`) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setRoute(to);
    setIsCartOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const refreshStore = useCallback(async () => {
    setLoadingStore(true);
    setStoreError(null);
    try {
      const res = await fetch('/api/store/bootstrap');
      if (!res.ok) throw new Error('Unable to load store catalog.');
      const data = (await res.json()) as StoreBootstrapResponse;
      setCategories(data.categories);
      setProducts(data.products);
      setReviews(data.reviews);
      setPaymentConfig(data.paymentConfig);
    } catch (err) {
      setStoreError(err instanceof Error ? err.message : 'Network error loading store.');
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  const addToCart = useCallback(
    (product: Product, size: string, color: string, quantity = 1) => {
      if (product.stock <= 0) {
        showToast('This piece is currently sold out.');
        return;
      }
      setCart((prev) => {
        const idx = prev.findIndex(
          (item) =>
            item.productId === product.id &&
            item.size === size &&
            item.color === color
        );
        if (idx >= 0) {
          const next = [...prev];
          const existing = next[idx];
          const clamped = Math.min(product.stock, existing.quantity + quantity);
          next[idx] = { ...existing, quantity: clamped, maxStock: product.stock };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            sku: product.sku,
            name: product.name,
            nameUr: product.nameUr,
            price: product.price,
            size,
            color,
            quantity: Math.min(product.stock, quantity),
            imageUrl: product.images[0]?.url || '',
            maxStock: product.stock,
          },
        ];
      });
      setIsCartOpen(true);
      showToast(`Added ${product.name} to your bag.`);
    },
    [showToast]
  );

  const updateCartQty = useCallback(
    (productId: string, size: string, color: string, delta: number) => {
      setCart((prev) =>
        prev
          .map((item) => {
            if (
              item.productId === productId &&
              item.size === size &&
              item.color === color
            ) {
              const nextQty = item.quantity + delta;
              if (nextQty <= 0) return null;
              return { ...item, quantity: Math.min(item.maxStock, nextQty) };
            }
            return item;
          })
          .filter((x): x is CartItem => x !== null)
      );
    },
    []
  );

  const removeFromCart = useCallback(
    (productId: string, size: string, color: string) => {
      setCart((prev) =>
        prev.filter(
          (item) =>
            !(
              item.productId === productId &&
              item.size === size &&
              item.color === color
            )
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists
          ? prev.filter((id) => id !== productId)
          : [...prev, productId];

        if (customerToken) {
          void fetch('/api/account/wishlist', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${customerToken}`,
            },
            body: JSON.stringify({ wishlist: next }),
          });
        }
        showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
        return next;
      });
    },
    [customerToken, showToast]
  );

  const setCustomerSession = useCallback(
    (token: string | null, profile: CustomerProfile | null) => {
      setCustomerToken(token);
      setCustomer(profile);
      if (profile && Array.isArray(profile.wishlist)) {
        setWishlist((prev) => Array.from(new Set([...prev, ...profile.wishlist])));
      }
    },
    []
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const shippingFee = useMemo(() => {
    if (cart.length === 0) return 0;
    return cartSubtotal >= paymentConfig.freeShippingThreshold
      ? 0
      : paymentConfig.standardShippingFee;
  }, [cart.length, cartSubtotal, paymentConfig]);

  const cartTotal = cartSubtotal + shippingFee;

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        lang,
        setLang,
        categories,
        products,
        reviews,
        paymentConfig,
        loadingStore,
        storeError,
        refreshStore,
        cart,
        cartCount,
        cartSubtotal,
        shippingFee,
        cartTotal,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlist,
        toggleWishlist,
        customerToken,
        customer,
        setCustomerSession,
        adminToken,
        setAdminToken,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
