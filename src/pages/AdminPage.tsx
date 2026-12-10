import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  FolderPlus,
  Lock,
  LogOut,
  Plus,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { ProductImageFrame } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR } from '../lib/i18n.ts';
import type {
  Category,
  ContactMessage,
  CustomerProfile,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  PaymentGatewayConfig,
  PaymentStatus,
  Product,
} from '../types.ts';

type AdminTab = 'products' | 'orders' | 'categories' | 'customers' | 'payments';

interface AdminOverview {
  products: Product[];
  categories: Category[];
  orders: Order[];
  customers: CustomerProfile[];
  contactMessages: ContactMessage[];
  newsletterSubscribers: NewsletterSubscriber[];
  paymentConfig: PaymentGatewayConfig;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending Verification',
  'Confirmed',
  'Stitching & Finishing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: { value: PaymentStatus; label: string }[] = [
  { value: 'cod_pending', label: 'COD Pending' },
  { value: 'awaiting_verification', label: 'Awaiting Verification' },
  { value: 'gateway_pending', label: 'Gateway Pending' },
  { value: 'verified_paid', label: 'Verified Paid' },
  { value: 'failed', label: 'Failed' },
];

const PRESET_STUDIO_IMAGES = [
  '/src/assets/images/product_luxury_pret_black_1796923791155.jpg',
  '/src/assets/images/product_bridal_zardozi_1796923791832.jpg',
  '/src/assets/images/product_formal_velvet_1796923792826.jpg',
  '/src/assets/images/product_lawn_embroidered_1796923792908.jpg',
  '/src/assets/images/product_party_festive_1796923793003.jpg',
  '/src/assets/images/hero_sbm_luxury_bridal_1796923792627.jpg',
];

export function AdminPage() {
  const { adminToken, setAdminToken, refreshStore, showToast } = useStore();

  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    requiresFirstRunSetup: boolean;
    envOverride: boolean;
  } | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Add / Edit Product modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    nameUr: '',
    sku: '',
    categorySlug: 'luxury-pret',
    price: '24500',
    compareAtPrice: '',
    stock: '10',
    fabric: 'Pure Raw Silk',
    embroidery: 'Antique Gold Tilla & Zari',
    pieces: '3-Piece Ensemble',
    sizes: 'XS, S, M, L, XL',
    colorName: 'Obsidian Black',
    colorHex: '#141417',
    description: '',
    imageUrls: [PRESET_STUDIO_IMAGES[0]],
    isNewArrival: true,
    isBestSeller: false,
    isFeatured: true,
    isSpecialOffer: false,
  });
  const [uploadingImg, setUploadingImg] = useState(false);

  // New Category form
  const [catForm, setCatForm] = useState({
    name: '',
    nameUr: '',
    description: '',
  });

  // Payment Gateway config form
  const [payForm, setPayForm] = useState<PaymentGatewayConfig | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/auth-status');
        if (res.ok) {
          setAuthStatus(await res.json());
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const loadOverview = useCallback(async () => {
    if (!adminToken) return;
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as AdminOverview;
      setOverview(data);
      setPayForm(data.paymentConfig);
    } finally {
      setLoadingOverview(false);
    }
  }, [adminToken, setAdminToken]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (password.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Failed to claim admin access.');
        return;
      }
      setAdminToken(data.token);
      setPassword('');
      setConfirmPassword('');
      showToast('Owner Admin password claimed and signed in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid credentials.');
        return;
      }
      setAdminToken(data.token);
      setPassword('');
      showToast('Signed in to SBM FASHION Admin.');
    } finally {
      setAuthBusy(false);
    }
  };

  const openNewProductForm = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      nameUr: '',
      sku: `SBM-${Math.floor(100 + Math.random() * 900)}`,
      categorySlug: overview?.categories[0]?.slug || 'luxury-pret',
      price: '24500',
      compareAtPrice: '',
      stock: '10',
      fabric: 'Pure Raw Silk',
      embroidery: 'Antique Gold Tilla & Zari',
      pieces: '3-Piece Ensemble',
      sizes: 'XS, S, M, L, XL',
      colorName: 'Obsidian Black',
      colorHex: '#141417',
      description: '',
      imageUrls: [PRESET_STUDIO_IMAGES[0]],
      isNewArrival: true,
      isBestSeller: false,
      isFeatured: true,
      isSpecialOffer: false,
    });
    setShowProductForm(true);
  };

  const openEditProductForm = (p: Product) => {
    setEditingProduct(p);
    setProductForm({
      name: p.name,
      nameUr: p.nameUr,
      sku: p.sku,
      categorySlug: p.categorySlug,
      price: String(p.price),
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
      stock: String(p.stock),
      fabric: p.fabric,
      embroidery: p.embroidery,
      pieces: p.pieces,
      sizes: p.sizes.join(', '),
      colorName: p.colors[0]?.name || 'Obsidian Black',
      colorHex: p.colors[0]?.hex || '#141417',
      description: p.description,
      imageUrls: p.images.map((i) => i.url),
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      isFeatured: p.isFeatured,
      isSpecialOffer: p.isSpecialOffer,
    });
    setShowProductForm(true);
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !adminToken) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Please select an image smaller than 2 MB.');
      return;
    }
    setUploadingImg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        showToast(data.error || 'Image upload failed.');
        return;
      }
      setProductForm((prev) => ({
        ...prev,
        imageUrls: [...prev.imageUrls, data.url!],
      }));
      showToast('Image uploaded and attached to dress.');
    } catch {
      showToast('Failed to upload image.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;

    const payload = {
      name: productForm.name.trim(),
      nameUr: productForm.nameUr.trim() || productForm.name.trim(),
      sku: productForm.sku.trim(),
      categorySlug: productForm.categorySlug,
      price: Number(productForm.price),
      compareAtPrice: productForm.compareAtPrice
        ? Number(productForm.compareAtPrice)
        : null,
      stock: Number(productForm.stock),
      fabric: productForm.fabric.trim(),
      embroidery: productForm.embroidery.trim(),
      pieces: productForm.pieces.trim(),
      sizes: productForm.sizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      colors: [{ name: productForm.colorName.trim(), hex: productForm.colorHex }],
      description: productForm.description.trim(),
      images: productForm.imageUrls.map((url, i) => ({
        url,
        alt: `${productForm.name} view ${i + 1}`,
        variantLabel: i === 0 ? 'Primary Look' : `View ${i + 1}`,
      })),
      isNewArrival: productForm.isNewArrival,
      isBestSeller: productForm.isBestSeller,
      isFeatured: productForm.isFeatured,
      isSpecialOffer: productForm.isSpecialOffer,
    };

    const url = editingProduct
      ? `/api/admin/products/${editingProduct.id}`
      : '/api/admin/products';
    const method = editingProduct ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(data.error || 'Unable to save dress.');
      return;
    }

    setShowProductForm(false);
    showToast(editingProduct ? 'Dress updated.' : 'New dress added to catalog.');
    await Promise.all([loadOverview(), refreshStore()]);
  };

  const handleDeleteProduct = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      showToast('Dress deleted from catalog.');
      await Promise.all([loadOverview(), refreshStore()]);
    }
  };

  const handleOrderUpdate = async (
    orderId: string,
    updates: { status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      showToast('Order updated.');
      await loadOverview();
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(catForm),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(data.error || 'Could not create category.');
      return;
    }
    setCatForm({ name: '', nameUr: '', description: '' });
    showToast('Category created.');
    await Promise.all([loadOverview(), refreshStore()]);
  };

  const handleToggleCategory = async (cat: Category) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ active: !cat.active }),
    });
    if (res.ok) {
      await Promise.all([loadOverview(), refreshStore()]);
    }
  };

  const handleSavePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !payForm) return;
    const res = await fetch('/api/admin/payment-config', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payForm),
    });
    if (res.ok) {
      showToast('Payment & shipping configuration saved.');
      await Promise.all([loadOverview(), refreshStore()]);
    }
  };

  // Unauthenticated Admin Login or First-Run Setup Gate
  if (!adminToken) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="border border-[#C6A355]/40 bg-[#111114] p-8">
          <div className="flex items-center gap-3 text-[#D4AF37]">
            <Shield className="h-6 w-6" />
            <div>
              <p className="text-xs uppercase tracking-[0.18em]">
                Protected Atelier Portal
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#F5F2EB]">
                SBM FASHION Admin
              </h1>
            </div>
          </div>

          {authStatus?.requiresFirstRunSetup ? (
            <form onSubmit={handleClaimAdmin} className="mt-6 space-y-4">
              <p className="text-xs leading-relaxed text-[#A19E95]">
                First-run setup: Set your owner admin password below to lock this dashboard. (You may also override it anytime via <code className="font-mono text-[#D4AF37]">ADMIN_PASSCODE</code> in environment secrets.)
              </p>
              <div>
                <label className="block text-xs text-[#A19E95]">
                  New Owner Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A19E95]">
                  Confirm Owner Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB]"
                />
              </div>
              {authError && <p className="text-xs text-rose-400">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[46px] bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#09090B] hover:bg-[#E2C25B]"
              >
                {authBusy ? 'Securing...' : 'Claim Owner Access'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
              <p className="text-xs text-[#A19E95]">
                Enter the SBM FASHION owner password to manage dresses, prices, stock, customer orders, and categories.
              </p>
              <div>
                <label className="block text-xs text-[#A19E95]">
                  Owner Passcode
                </label>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3 top-3.5 h-4 w-4 text-[#A19E95]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[44px] border border-white/15 bg-[#09090B] pl-10 pr-4 text-sm text-[#F5F2EB]"
                  />
                </div>
              </div>
              {authError && <p className="text-xs text-rose-400">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[46px] bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#09090B] hover:bg-[#E2C25B]"
              >
                {authBusy ? 'Verifying...' : 'Sign In to Admin'}
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  const totalRevenue =
    overview?.orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0) || 0;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
            SBM FASHION Atelier Management
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#F5F2EB]">
            Owner Admin Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setAdminToken(null)}
          className="inline-flex min-h-[40px] items-center gap-2 border border-white/15 px-4 py-2 text-xs text-[#F5F2EB] hover:border-[#D4AF37]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A19E95]">Order Volume</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums">
            {formatPKR(totalRevenue)}
          </p>
        </div>
        <div className="border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A19E95]">Total Orders</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F2EB] tabular-nums">
            {overview?.orders.length ?? 0}
          </p>
        </div>
        <div className="border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A19E95]">Catalog Dresses</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F2EB] tabular-nums">
            {overview?.products.length ?? 0}
          </p>
        </div>
        <div className="border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A19E95]">Registered Clients</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F2EB] tabular-nums">
            {overview?.customers.length ?? 0}
          </p>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="mt-8 flex flex-wrap gap-2">
        {(
          [
            { id: 'products', label: 'Dresses & Stock' },
            { id: 'orders', label: 'Customer Orders' },
            { id: 'categories', label: 'Categories' },
            { id: 'customers', label: 'Customers & Inquiries' },
            { id: 'payments', label: 'Pakistan Payment Gateways' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[40px] border px-4 py-2 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                : 'border-white/15 text-[#A19E95] hover:border-[#C6A355] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loadingOverview && !overview ? (
        <div className="mt-8 border border-white/10 bg-[#111114] p-12 text-center text-sm text-[#A19E95]">
          Loading store management data...
        </div>
      ) : (
        <div className="mt-8">
          {/* TAB 1: DRESSES & STOCK */}
          {activeTab === 'products' && overview && (
            <div>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                  Inventory &amp; Pricing ({overview.products.length})
                </h2>
                <button
                  type="button"
                  onClick={openNewProductForm}
                  className="inline-flex min-h-[42px] items-center gap-2 bg-[#D4AF37] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#09090B] hover:bg-[#E2C25B]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add New Dress</span>
                </button>
              </div>

              {/* Add / Edit Dress Form Drawer */}
              {showProductForm && (
                <form
                  onSubmit={handleSaveProduct}
                  className="mt-6 border border-[#D4AF37]/40 bg-[#111114] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h3 className="font-display text-xl font-semibold text-[#F5F2EB]">
                      {editingProduct ? `Edit ${editingProduct.name}` : 'Add New Dress'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowProductForm(false)}
                      className="text-xs text-[#A19E95] hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="block text-xs text-[#A19E95]">Dress Name (EN) *</label>
                      <input
                        type="text"
                        required
                        value={productForm.name}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, name: e.target.value }))
                        }
                        className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 text-sm text-[#F5F2EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A19E95]">Dress Name (Urdu)</label>
                      <input
                        type="text"
                        value={productForm.nameUr}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, nameUr: e.target.value }))
                        }
                        className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-urdu text-sm text-[#F5F2EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A19E95]">Category *</label>
                      <select
                        value={productForm.categorySlug}
                        onChange={(e) =>
                          setProductForm((p) => ({
                            ...p,
                            categorySlug: e.target.value,
                          }))
                        }
                        className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 text-sm text-[#F5F2EB]"
                      >
                        {overview.categories.map((c) => (
                          <option key={c.id} value={c.slug}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#A19E95]">Price (PKR) *</label>
                      <input
                        type="number"
                        min={500}
                        required
                        value={productForm.price}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, price: e.target.value }))
                        }
                        className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-mono text-sm text-[#F5F2EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A19E95]">
                        Compare-At Price (PKR, Optional)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={productForm.compareAtPrice}
                        onChange={(e) =>
                          setProductForm((p) => ({
                            ...p,
                            compareAtPrice: e.target.value,
                          }))
                        }
                        className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-mono text-sm text-[#F5F2EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A19E95]">Stock Qty *</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={productForm.stock}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, stock: e.target.value }))
                        }
                        className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-mono text-sm text-[#F5F2EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A19E95]">SKU</label>
                      <input
                        type="text"
                        value={productForm.sku}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, sku: e.target.value }))
                        }
                        className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-mono text-sm text-[#F5F2EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A19E95]">Sizes (comma-separated)</label>
                      <input
                        type="text"
                        value={productForm.sizes}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, sizes: e.target.value }))
                        }
                        className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 text-sm text-[#F5F2EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A19E95]">Fabric</label>
                      <input
                        type="text"
                        value={productForm.fabric}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, fabric: e.target.value }))
                        }
                        className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 text-sm text-[#F5F2EB]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#A19E95]">Description *</label>
                    <textarea
                      required
                      rows={2}
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      className="mt-1 w-full border border-white/15 bg-[#09090B] p-3 text-sm text-[#F5F2EB]"
                    />
                  </div>

                  {/* Product Picture Upload & Selection */}
                  <div className="border border-white/10 bg-[#09090B] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-medium text-[#F5F2EB]">
                        Product Pictures ({productForm.imageUrls.length})
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-2 border border-[#D4AF37]/50 px-3 py-1.5 text-xs text-[#D4AF37] hover:bg-[#D4AF37]/10">
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {uploadingImg ? 'Uploading...' : 'Upload Photo (JPG/PNG/WEBP)'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleImageFileUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-3">
                      {productForm.imageUrls.map((url, idx) => (
                        <div key={`${url}-${idx}`} className="relative h-20 w-16 border border-white/15">
                          <ProductImageFrame
                            src={url}
                            alt="Uploaded dress preview"
                            className="h-full w-full object-cover"
                          />
                          {productForm.imageUrls.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setProductForm((p) => ({
                                  ...p,
                                  imageUrls: p.imageUrls.filter((_, i) => i !== idx),
                                }))
                              }
                              className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center bg-rose-600 text-xs text-white"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-5 text-xs text-[#A19E95]">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={productForm.isNewArrival}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, isNewArrival: e.target.checked }))
                        }
                        className="accent-[#D4AF37]"
                      />
                      <span>New Arrival</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={productForm.isBestSeller}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, isBestSeller: e.target.checked }))
                        }
                        className="accent-[#D4AF37]"
                      />
                      <span>Best Seller</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={productForm.isFeatured}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, isFeatured: e.target.checked }))
                        }
                        className="accent-[#D4AF37]"
                      />
                      <span>Featured</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={productForm.isSpecialOffer}
                        onChange={(e) =>
                          setProductForm((p) => ({
                            ...p,
                            isSpecialOffer: e.target.checked,
                          }))
                        }
                        className="accent-[#D4AF37]"
                      />
                      <span>Special Offer</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="min-h-[44px] bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#09090B]"
                  >
                    {editingProduct ? 'Save Changes' : 'Publish Dress'}
                  </button>
                </form>
              )}

              {/* Product Inventory Table */}
              <div className="mt-6 overflow-x-auto border border-white/10 bg-[#111114]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-[#09090B] text-[#A19E95]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Dress</th>
                      <th className="px-4 py-3 font-medium">Category</th>
                      <th className="px-4 py-3 font-medium">Price</th>
                      <th className="px-4 py-3 font-medium">Stock</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {overview.products.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-9 shrink-0 overflow-hidden bg-[#16161B]">
                              <ProductImageFrame
                                src={p.images[0]?.url || ''}
                                alt={p.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div>
                              <p className="font-medium text-[#F5F2EB]">{p.name}</p>
                              <p className="font-mono text-[11px] text-[#A19E95]">{p.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#A19E95]">{p.categoryName}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[#D4AF37]">
                          {formatPKR(p.price)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[#F5F2EB]">
                          {p.stock}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditProductForm(p)}
                              aria-label={`Edit ${p.name}`}
                              className="inline-flex items-center gap-1 border border-white/15 px-2.5 py-1.5 text-[#F5F2EB] hover:border-[#D4AF37]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              aria-label={`Delete ${p.name}`}
                              className="inline-flex items-center border border-white/15 p-1.5 text-zinc-400 hover:border-rose-500 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS */}
          {activeTab === 'orders' && overview && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                Customer Orders ({overview.orders.length})
              </h2>
              {overview.orders.length === 0 ? (
                <div className="border border-white/10 bg-[#111114] p-10 text-center text-sm text-[#A19E95]">
                  No orders have been placed yet. Orders placed via Checkout will appear here in real time.
                </div>
              ) : (
                overview.orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="border border-white/10 bg-[#111114] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                      <div>
                        <p className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                          {ord.orderNumber}
                        </p>
                        <p className="mt-1 text-sm font-medium text-[#F5F2EB]">
                          {ord.customerName} ·{' '}
                          <span className="font-mono text-xs text-[#A19E95]">
                            {ord.customerPhone}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-[#A19E95]">
                          {ord.deliveryAddress}, {ord.city} · {ord.customerEmail}
                        </p>
                        {ord.paymentReference && (
                          <p className="mt-1 font-mono text-xs text-[#D4AF37]">
                            TID / Ref: {ord.paymentReference}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="text-right mr-2">
                          <p className="font-mono text-base font-semibold text-[#D4AF37] tabular-nums">
                            {formatPKR(ord.totalAmount)}
                          </p>
                          <p className="text-[11px] text-[#A19E95]">
                            {ord.paymentMethod.toUpperCase()}
                          </p>
                        </div>

                        <select
                          aria-label="Order status"
                          value={ord.status}
                          onChange={(e) =>
                            handleOrderUpdate(ord.id, {
                              status: e.target.value as OrderStatus,
                            })
                          }
                          className="min-h-[38px] border border-white/15 bg-[#09090B] px-3 text-xs text-[#F5F2EB]"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="Payment status"
                          value={ord.paymentStatus}
                          onChange={(e) =>
                            handleOrderUpdate(ord.id, {
                              paymentStatus: e.target.value as PaymentStatus,
                            })
                          }
                          className="min-h-[38px] border border-white/15 bg-[#09090B] px-3 text-xs text-[#F5F2EB]"
                        >
                          {PAYMENT_STATUSES.map((ps) => (
                            <option key={ps.value} value={ps.value}>
                              {ps.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <ul className="space-y-1 text-xs text-[#A19E95]">
                      {ord.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between">
                          <span>
                            {item.productName} ({item.size} / {item.color}) × {item.quantity}
                          </span>
                          <span className="font-mono tabular-nums text-[#F5F2EB]">
                            {formatPKR(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: CATEGORIES */}
          {activeTab === 'categories' && overview && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                  Store Categories
                </h2>
                {overview.categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-4 border border-white/10 bg-[#111114] p-4"
                  >
                    <div>
                      <p className="font-medium text-[#F5F2EB]">
                        {cat.name}{' '}
                        <span className="font-urdu text-xs text-[#A19E95]">
                          ({cat.nameUr})
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-[#A19E95]">{cat.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleCategory(cat)}
                      className={`min-h-[36px] border px-3 py-1 text-xs font-medium ${
                        cat.active
                          ? 'border-[#D4AF37] text-[#D4AF37]'
                          : 'border-white/15 text-zinc-500'
                      }`}
                    >
                      {cat.active ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddCategory}
                className="h-fit border border-white/10 bg-[#111114] p-6 space-y-4 lg:col-span-5"
              >
                <div className="flex items-center gap-2 text-[#D4AF37]">
                  <FolderPlus className="h-5 w-5" />
                  <h3 className="font-display text-xl font-semibold text-[#F5F2EB]">
                    Add Category
                  </h3>
                </div>
                <div>
                  <label className="block text-xs text-[#A19E95]">Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={catForm.name}
                    onChange={(e) => setCatForm((c) => ({ ...c, name: e.target.value }))}
                    className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 text-sm text-[#F5F2EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A19E95]">Name (Urdu)</label>
                  <input
                    type="text"
                    value={catForm.nameUr}
                    onChange={(e) => setCatForm((c) => ({ ...c, nameUr: e.target.value }))}
                    className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-urdu text-sm text-[#F5F2EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A19E95]">Description</label>
                  <input
                    type="text"
                    value={catForm.description}
                    onChange={(e) =>
                      setCatForm((c) => ({ ...c, description: e.target.value }))
                    }
                    className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 text-sm text-[#F5F2EB]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[42px] bg-[#D4AF37] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#09090B]"
                >
                  Create Category
                </button>
              </form>
            </div>
          )}

          {/* TAB 4: CUSTOMERS & INQUIRIES */}
          {activeTab === 'customers' && overview && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="border border-white/10 bg-[#111114] p-6">
                <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                  Registered Customers ({overview.customers.length})
                </h2>
                {overview.customers.length === 0 ? (
                  <p className="mt-4 text-xs text-[#A19E95]">
                    No customer accounts registered yet.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-white/10 text-xs">
                    {overview.customers.map((c) => (
                      <li key={c.id} className="py-3">
                        <p className="font-semibold text-[#F5F2EB]">{c.name}</p>
                        <p className="text-[#A19E95]">
                          {c.email} · <span className="font-mono">{c.phone}</span> · {c.city}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border border-white/10 bg-[#111114] p-6">
                <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                  Contact Inquiries ({overview.contactMessages.length})
                </h2>
                {overview.contactMessages.length === 0 ? (
                  <p className="mt-4 text-xs text-[#A19E95]">
                    No contact messages received yet.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-white/10 text-xs">
                    {overview.contactMessages.map((m) => (
                      <li key={m.id} className="py-3">
                        <p className="font-semibold text-[#D4AF37]">{m.subject}</p>
                        <p className="text-[#F5F2EB]">
                          {m.name} ({m.email} · {m.phone})
                        </p>
                        <p className="mt-1 text-[#A19E95]">{m.message}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PAKISTAN PAYMENT GATEWAY CONFIGURATION */}
          {activeTab === 'payments' && payForm && (
            <form
              onSubmit={handleSavePaymentConfig}
              className="max-w-3xl border border-white/10 bg-[#111114] p-6 sm:p-8 space-y-6"
            >
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                  Pakistan Payment &amp; Shipping Configuration
                </h2>
                <p className="mt-1 text-xs text-[#A19E95]">
                  Configure Cash on Delivery, shipping thresholds, and Raast/Bank Transfer account details. Merchant API secrets for JazzCash, Easypaisa, and Safepay must be set securely in server environment secrets.
                </p>
              </div>

              {/* Environment Gateway Status */}
              <div className="grid grid-cols-1 gap-3 border border-white/10 bg-[#09090B] p-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-[#A19E95]">JazzCash API Secret</p>
                  <p className="mt-1 font-medium text-[#F5F2EB]">
                    {payForm.jazzcashMerchantConfigured ? 'Configured' : 'Not Configured'}
                  </p>
                </div>
                <div>
                  <p className="text-[#A19E95]">Easypaisa API Secret</p>
                  <p className="mt-1 font-medium text-[#F5F2EB]">
                    {payForm.easypaisaMerchantConfigured ? 'Configured' : 'Not Configured'}
                  </p>
                </div>
                <div>
                  <p className="text-[#A19E95]">Safepay / Card API</p>
                  <p className="mt-1 font-medium text-[#F5F2EB]">
                    {payForm.cardGatewayConfigured ? 'Configured' : 'Not Configured'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#A19E95]">
                    Free Shipping Threshold (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={payForm.freeShippingThreshold}
                    onChange={(e) =>
                      setPayForm((p) =>
                        p ? { ...p, freeShippingThreshold: Number(e.target.value) } : p
                      )
                    }
                    className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-mono text-sm text-[#F5F2EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A19E95]">
                    Standard Delivery Fee (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={payForm.standardShippingFee}
                    onChange={(e) =>
                      setPayForm((p) =>
                        p ? { ...p, standardShippingFee: Number(e.target.value) } : p
                      )
                    }
                    className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-mono text-sm text-[#F5F2EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A19E95]">Bank Name</label>
                  <input
                    type="text"
                    value={payForm.bankName}
                    onChange={(e) =>
                      setPayForm((p) => (p ? { ...p, bankName: e.target.value } : p))
                    }
                    className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 text-sm text-[#F5F2EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A19E95]">Account Title</label>
                  <input
                    type="text"
                    value={payForm.accountTitle}
                    onChange={(e) =>
                      setPayForm((p) => (p ? { ...p, accountTitle: e.target.value } : p))
                    }
                    className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 text-sm text-[#F5F2EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A19E95]">IBAN Number</label>
                  <input
                    type="text"
                    value={payForm.iban}
                    onChange={(e) =>
                      setPayForm((p) => (p ? { ...p, iban: e.target.value } : p))
                    }
                    className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-mono text-sm text-[#F5F2EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A19E95]">Raast ID</label>
                  <input
                    type="text"
                    value={payForm.raastId}
                    onChange={(e) =>
                      setPayForm((p) => (p ? { ...p, raastId: e.target.value } : p))
                    }
                    className="mt-1 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-mono text-sm text-[#F5F2EB]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-xs text-[#A19E95]">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={payForm.codEnabled}
                    onChange={(e) =>
                      setPayForm((p) => (p ? { ...p, codEnabled: e.target.checked } : p))
                    }
                    className="accent-[#D4AF37]"
                  />
                  <span>Enable Cash on Delivery (COD)</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={payForm.bankTransferEnabled}
                    onChange={(e) =>
                      setPayForm((p) =>
                        p ? { ...p, bankTransferEnabled: e.target.checked } : p
                      )
                    }
                    className="accent-[#D4AF37]"
                  />
                  <span>Enable Bank / Raast IBAN Transfer</span>
                </label>
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#09090B]"
              >
                <Check className="h-4 w-4" />
                <span>Save Gateway Configuration</span>
              </button>
            </form>
          )}
        </div>
      )}
    </main>
  );
}
