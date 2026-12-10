import React, { useEffect, useState } from 'react';
import { LogOut, Package, Search, User } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { PAKISTAN_CITIES, formatPKR } from '../lib/i18n.ts';
import type { CustomerProfile, Order } from '../types.ts';

type AccountTab = 'overview' | 'orders' | 'wishlist' | 'track';

export function AccountPage() {
  const {
    customer,
    customerToken,
    setCustomerSession,
    products,
    wishlist,
    navigate,
    showToast,
  } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [activeTab, setActiveTab] = useState<AccountTab>('overview');

  // Auth form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Gujrat');
  const [address, setAddress] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Account data
  const [orders, setOrders] = useState<Order[]>([]);
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    city: 'Gujrat',
    address: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Order Tracker (Guest or Authenticated)
  const [trackOrderNumber, setTrackOrderNumber] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    if (!customerToken) {
      setOrders([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/account/me', {
          headers: { Authorization: `Bearer ${customerToken}` },
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          customer: CustomerProfile;
          orders: Order[];
        };
        if (!cancelled) {
          setOrders(data.orders);
          setProfileForm({
            name: data.customer.name,
            phone: data.customer.phone,
            city: data.customer.city,
            address: data.customer.address,
          });
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [customerToken]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint =
        authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login'
          ? { email, password }
          : { name, email, phone, city, address, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        customer?: CustomerProfile;
        error?: string;
      };
      if (!res.ok || !data.token || !data.customer) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setCustomerSession(data.token, data.customer);
      showToast(`Welcome back, ${data.customer.name}.`);
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    setSavingProfile(true);
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify(profileForm),
      });
      const data = (await res.json()) as {
        customer?: CustomerProfile;
        error?: string;
      };
      if (!res.ok || !data.customer) {
        showToast(data.error || 'Unable to update profile.');
        return;
      }
      setCustomerSession(customerToken, data.customer);
      showToast('Profile details updated.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    setTrackedOrder(null);
    setTracking(true);
    try {
      const qs = new URLSearchParams({
        orderNumber: trackOrderNumber.trim(),
        phone: trackPhone.trim(),
      });
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setTrackError(data.error || 'Order not found.');
        return;
      }
      setTrackedOrder(data.order);
    } catch {
      setTrackError('Unable to check order status right now.');
    } finally {
      setTracking(false);
    }
  };

  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
            SBM FASHION Client Portal
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#F5F2EB]">
            My Account
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {customer && (
            <button
              type="button"
              onClick={() => {
                setCustomerSession(null, null);
                showToast('Signed out.');
              }}
              className="inline-flex min-h-[40px] items-center gap-2 border border-white/15 px-4 py-2 text-xs text-[#F5F2EB] hover:border-[#D4AF37]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="min-h-[40px] border border-[#C6A355]/40 px-4 py-2 text-xs text-[#D4AF37] hover:bg-[#D4AF37]/10"
          >
            Owner Admin Portal
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { id: 'overview', label: customer ? 'Profile' : 'Sign In / Register' },
            { id: 'orders', label: `My Orders (${orders.length})` },
            { id: 'wishlist', label: `Wishlist (${wishlistedProducts.length})` },
            { id: 'track', label: 'Track Order' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[40px] border px-4 py-2 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                : 'border-white/15 text-[#A19E95] hover:border-[#C6A355] hover:text-[#F5F2EB]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {activeTab === 'overview' && !customer && (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="border border-white/10 bg-[#111114] p-6 sm:p-8 lg:col-span-6">
              <div className="flex gap-2 border-b border-white/10 pb-4">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                  className={`px-4 py-2 text-xs font-semibold ${
                    authMode === 'login'
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'text-[#A19E95] hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError(null);
                  }}
                  className={`px-4 py-2 text-xs font-semibold ${
                    authMode === 'register'
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'text-[#A19E95] hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs text-[#A19E95]">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs text-[#A19E95]">
                          Mobile (03XXXXXXXXX) *
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="03XXXXXXXXX"
                          className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 font-mono text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#A19E95]">City *</label>
                        <select
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                        >
                          {PAKISTAN_CITIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-[#A19E95]">
                        Delivery Address
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs text-[#A19E95]">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#A19E95]">Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                {authError && (
                  <p className="text-xs text-rose-400">{authError}</p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full min-h-[46px] bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#09090B] hover:bg-[#E2C25B] disabled:opacity-50"
                >
                  {authLoading
                    ? 'Please wait...'
                    : authMode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
                </button>
              </form>
            </div>

            <div className="border border-white/10 bg-[#111114] p-6 sm:p-8 lg:col-span-6">
              <User className="h-6 w-6 text-[#D4AF37]" />
              <h2 className="mt-4 font-display text-2xl font-semibold text-[#F5F2EB]">
                Your Private Wardrobe Account
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#A19E95]">
                Save your delivery address for faster Pakistani checkout, sync your saved wishlist ensembles, and review every bridal or pret order placed with SBM FASHION.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('track')}
                className="mt-6 inline-flex items-center gap-2 border border-white/15 px-5 py-2.5 text-xs font-medium text-[#D4AF37] hover:border-[#D4AF37]"
              >
                <Search className="h-4 w-4" />
                <span>Track a Guest Order by Order Number</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'overview' && customer && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-2xl border border-white/10 bg-[#111114] p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              Profile &amp; Saved Address
            </h2>
            <p className="text-xs text-[#A19E95]">Signed in as {customer.email}</p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#A19E95]">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A19E95]">Phone</label>
                <input
                  type="tel"
                  required
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 font-mono text-sm text-[#F5F2EB]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A19E95]">City</label>
                <select
                  value={profileForm.city}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, city: e.target.value }))
                  }
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB]"
                >
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#A19E95]">
                  Default Delivery Address
                </label>
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, address: e.target.value }))
                  }
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[44px] bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#09090B] hover:bg-[#E2C25B]"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-4">
            {!customer ? (
              <div className="border border-white/10 bg-[#111114] p-8 text-center">
                <p className="font-display text-2xl text-[#F5F2EB]">
                  Sign in to view your account orders
                </p>
                <p className="mt-2 text-sm text-[#A19E95]">
                  Placed an order without signing in? Use the Track Order tab with your Order Number and phone number.
                </p>
              </div>
            ) : orders.length === 0 ? (
              <div className="border border-white/10 bg-[#111114] p-8 text-center">
                <Package className="mx-auto h-7 w-7 text-[#D4AF37]" />
                <p className="mt-3 font-display text-2xl text-[#F5F2EB]">
                  No orders yet
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="mt-5 bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold text-[#09090B]"
                >
                  Explore Collections
                </button>
              </div>
            ) : (
              orders.map((order) => (
                <article
                  key={order.id}
                  className="border border-white/10 bg-[#111114] p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-[#A19E95]">
                        Placed {new Date(order.createdAt).toLocaleDateString()} ·{' '}
                        {order.city}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium text-[#F5F2EB]">
                        {order.status}
                      </p>
                      <p className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                        {formatPKR(order.totalAmount)}
                      </p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2 text-xs text-[#A19E95]">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span>
                          {item.productName} ({item.size} / {item.color}) ×{' '}
                          {item.quantity}
                        </span>
                        <span className="font-mono text-[#F5F2EB] tabular-nums">
                          {formatPKR(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))
            )}
          </div>
        )}

        {activeTab === 'wishlist' && (
          <div>
            {wishlistedProducts.length === 0 ? (
              <div className="border border-white/10 bg-[#111114] p-10 text-center">
                <p className="font-display text-2xl text-[#F5F2EB]">
                  Your wishlist is empty
                </p>
                <p className="mt-2 text-sm text-[#A19E95]">
                  Tap the heart icon on any dress to save it here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {wishlistedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'track' && (
          <div className="max-w-xl border border-white/10 bg-[#111114] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              Track Your Order
            </h2>
            <p className="mt-1 text-xs text-[#A19E95]">
              Enter your SBM FASHION Order Number and the mobile number used at checkout.
            </p>
            <form onSubmit={handleTrackOrder} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs text-[#A19E95]">Order Number</label>
                <input
                  type="text"
                  required
                  value={trackOrderNumber}
                  onChange={(e) => setTrackOrderNumber(e.target.value)}
                  placeholder="e.g., SBM-2026-1041"
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 font-mono text-sm text-[#F5F2EB]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A19E95]">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={trackPhone}
                  onChange={(e) => setTrackPhone(e.target.value)}
                  placeholder="03XXXXXXXXX"
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 font-mono text-sm text-[#F5F2EB]"
                />
              </div>
              {trackError && <p className="text-xs text-rose-400">{trackError}</p>}
              <button
                type="submit"
                disabled={tracking}
                className="min-h-[44px] bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#09090B]"
              >
                {tracking ? 'Checking...' : 'Check Order Status'}
              </button>
            </form>

            {trackedOrder && (
              <div className="mt-6 border-t border-white/10 pt-5 text-sm">
                <p className="font-mono font-semibold text-[#D4AF37]">
                  {trackedOrder.orderNumber} — {trackedOrder.status}
                </p>
                <p className="mt-1 text-xs text-[#A19E95]">
                  Total: {formatPKR(trackedOrder.totalAmount)} · Destination:{' '}
                  {trackedOrder.city}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
