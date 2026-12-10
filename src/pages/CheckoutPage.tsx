import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Landmark,
  MessageCircle,
  Smartphone,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { BUSINESS_INFO, PAKISTAN_CITIES, formatPKR } from '../lib/i18n.ts';
import {
  buildCartWhatsAppMessage,
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
} from '../lib/whatsapp.ts';
import type { Order, PaymentMethod } from '../types.ts';

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    shippingFee,
    cartTotal,
    paymentConfig,
    customer,
    customerToken,
    clearCart,
    refreshStore,
    navigate,
  } = useStore();

  const [customerName, setCustomerName] = useState(customer?.name || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email || '');
  const [deliveryAddress, setDeliveryAddress] = useState(customer?.address || '');
  const [city, setCity] = useState(customer?.city || 'Gujrat');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [paymentReference, setPaymentReference] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (customer) {
      if (!customerName) setCustomerName(customer.name);
      if (!customerPhone) setCustomerPhone(customer.phone);
      if (!customerEmail) setCustomerEmail(customer.email);
      if (!deliveryAddress && customer.address) setDeliveryAddress(customer.address);
      if (customer.city) setCity(customer.city);
    }
  }, [customer, customerEmail, customerName, customerPhone, deliveryAddress]);

  const validateClientForm = (): string | null => {
    if (customerName.trim().length < 2) return 'Please enter your full name.';
    const cleanedPhone = customerPhone.replace(/[\s\-()]/g, '');
    if (!/^(\+92|92|0)?3\d{9}$/.test(cleanedPhone)) {
      return 'Please enter a valid Pakistani mobile number (e.g., 03427491618).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail.trim())) {
      return 'Please enter a valid email address.';
    }
    if (deliveryAddress.trim().length < 8) {
      return 'Please enter your complete house, street, and sector/mohalla delivery address.';
    }
    if (!city.trim()) return 'Please select your delivery city.';
    if (paymentMethod === 'bank_transfer' && paymentReference.trim().length < 4) {
      return 'Please enter your Bank or Raast Transaction Reference ID (TID).';
    }
    return null;
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validationError = validateClientForm();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          deliveryAddress: deliveryAddress.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          notes: notes.trim(),
          paymentMethod,
          paymentReference: paymentReference.trim(),
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
          })),
        }),
      });

      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'Could not place order. Please review your details.');
        return;
      }

      setConfirmedOrder(data.order);
      clearCart();
      await refreshStore();
    } catch {
      setErrorMsg('Network error while submitting your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Real Order Confirmation View (Only shown when genuinely saved on server!)
  if (confirmedOrder) {
    const whatsappConfirmUrl = buildWhatsAppUrl(
      buildOrderWhatsAppMessage(confirmedOrder)
    );
    return (
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="border border-[#D4AF37]/40 bg-[#111114] p-8 sm:p-10">
          <div className="flex items-center gap-3 text-[#D4AF37]">
            <CheckCircle2 className="h-7 w-7 shrink-0" />
            <div>
              <p className="text-xs uppercase tracking-[0.18em]">
                Order Recorded · {confirmedOrder.status}
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#F5F2EB]">
                Thank You, {confirmedOrder.customerName}
              </h1>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-y border-white/10 py-5 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#A19E95]">Order Number</p>
              <p className="mt-1 font-mono font-semibold text-[#D4AF37] tabular-nums">
                {confirmedOrder.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A19E95]">Payment Status</p>
              <p className="mt-1 font-medium text-[#F5F2EB]">
                {confirmedOrder.paymentStatus === 'cod_pending'
                  ? 'Cash on Delivery (Pay on Arrival)'
                  : confirmedOrder.paymentStatus === 'awaiting_verification'
                  ? 'Bank/Raast Transfer (Awaiting Verification)'
                  : 'Gateway Pending Confirmation'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A19E95]">Total Payable</p>
              <p className="mt-1 font-mono font-semibold text-[#F5F2EB] tabular-nums">
                {formatPKR(confirmedOrder.totalAmount)}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2 text-sm text-[#A19E95]">
            <p>
              <strong className="text-[#F5F2EB]">Delivery To:</strong>{' '}
              {confirmedOrder.deliveryAddress}, {confirmedOrder.city}
            </p>
            <p>
              <strong className="text-[#F5F2EB]">Contact:</strong>{' '}
              <span className="font-mono">{confirmedOrder.customerPhone}</span> ·{' '}
              {confirmedOrder.customerEmail}
            </p>
          </div>

          <ul className="mt-6 divide-y divide-white/10 border border-white/10 bg-[#09090B]">
            {confirmedOrder.items.map((item, idx) => (
              <li
                key={`${item.productId}-${idx}`}
                className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-[#F5F2EB]">{item.productName}</p>
                  <p className="text-xs text-[#A19E95]">
                    Size: {item.size} · Colour: {item.color} · Qty: {item.quantity}
                  </p>
                </div>
                <span className="font-mono text-sm tabular-nums text-[#D4AF37]">
                  {formatPKR(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={whatsappConfirmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 min-h-[46px] items-center justify-center gap-2 bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#09090B] hover:bg-[#E2C25B]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Send Order on WhatsApp ({BUSINESS_INFO.phoneDisplay})</span>
            </a>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="min-h-[46px] border border-white/15 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#F5F2EB] hover:border-[#D4AF37]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#F5F2EB]">
          No Items Ready for Checkout
        </h1>
        <p className="mt-2 text-sm text-[#A19E95]">
          Please add a dress to your shopping bag before checking out.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 bg-[#D4AF37] px-6 py-3 text-xs font-semibold text-[#09090B]"
        >
          Browse Collections
        </button>
      </main>
    );
  }

  const directCartWhatsappUrl = buildWhatsAppUrl(
    buildCartWhatsAppMessage({
      items: cart,
      subtotal: cartSubtotal,
      shippingFee,
      total: cartTotal,
      customerName,
      customerPhone,
      deliveryAddress,
      city,
    })
  );

  const onlineWalletUnconfigured =
    (paymentMethod === 'jazzcash' && !paymentConfig.jazzcashMerchantConfigured) ||
    (paymentMethod === 'easypaisa' && !paymentConfig.easypaisaMerchantConfigured) ||
    (paymentMethod === 'card_gateway' && !paymentConfig.cardGatewayConfigured);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
          Secure Pakistani Checkout
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#F5F2EB]">
          Delivery &amp; Payment
        </h1>
      </div>

      <form
        onSubmit={handleSubmitOrder}
        className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12"
      >
        <div className="space-y-8 lg:col-span-7">
          {/* Customer Delivery Details */}
          <section className="border border-white/10 bg-[#111114] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              1. Customer &amp; Delivery Address
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A19E95]">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g., Ayesha Khan"
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A19E95]">
                  Mobile Number (Pakistan) *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="03XXXXXXXXX"
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 font-mono text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A19E95]">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A19E95]">
                  City *
                </label>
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
                  <option value="Other Pakistan City">Other City in Pakistan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A19E95]">
                  Postal Code (Optional)
                </label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="e.g., 50700"
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 font-mono text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A19E95]">
                  Complete Delivery Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House #, Street, Sector / Mohalla, Landmark"
                  className="mt-1.5 w-full border border-white/15 bg-[#09090B] px-4 py-2.5 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A19E95]">
                  Tailoring / Delivery Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Call before delivery, sleeve length preference"
                  className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Pakistani Payment Methods (Honest Gateway Handling) */}
          <section className="border border-white/10 bg-[#111114] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              2. Payment Method (Pakistan)
            </h2>
            <p className="mt-1 text-xs text-[#A19E95]">
              Select your preferred payment option. Online gateways require verified merchant configuration and never simulate payment confirmation.
            </p>

            <div className="mt-5 space-y-3">
              {/* Cash on Delivery */}
              {paymentConfig.codEnabled && (
                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#D4AF37] bg-[#16161B]'
                      : 'border-white/10 bg-[#09090B]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#D4AF37]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F2EB]">
                      <Truck className="h-4 w-4 text-[#D4AF37]" />
                      <span>Cash on Delivery (COD)</span>
                    </div>
                    <p className="mt-1 text-xs text-[#A19E95]">
                      Pay in Pakistani Rupees upon doorstep delivery anywhere in Pakistan.
                    </p>
                  </div>
                </label>
              )}

              {/* Bank / Raast IBAN Transfer */}
              {paymentConfig.bankTransferEnabled && (
                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                    paymentMethod === 'bank_transfer'
                      ? 'border-[#D4AF37] bg-[#16161B]'
                      : 'border-white/10 bg-[#09090B]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'bank_transfer'}
                    onChange={() => setPaymentMethod('bank_transfer')}
                    className="mt-1 accent-[#D4AF37]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F2EB]">
                      <Landmark className="h-4 w-4 text-[#D4AF37]" />
                      <span>Bank Transfer / Raast IBAN (Manual Verification)</span>
                    </div>
                    <p className="mt-1 text-xs text-[#A19E95]">
                      Transfer to {paymentConfig.bankName} ({paymentConfig.accountTitle}) · IBAN: {paymentConfig.iban} · Raast ID: {paymentConfig.raastId}. Orders remain Awaiting Verification until our team confirms receipt.
                    </p>

                    {paymentMethod === 'bank_transfer' && (
                      <div className="mt-3">
                        <label className="block text-xs font-medium text-[#D4AF37]">
                          Enter Your Transaction Reference ID (TID) *
                        </label>
                        <input
                          type="text"
                          value={paymentReference}
                          onChange={(e) => setPaymentReference(e.target.value)}
                          placeholder="e.g., RAAST-94827165"
                          className="mt-1.5 w-full min-h-[40px] border border-white/15 bg-[#09090B] px-3 font-mono text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </label>
              )}

              {/* JazzCash Gateway */}
              <label
                className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                  paymentMethod === 'jazzcash'
                    ? 'border-[#D4AF37] bg-[#16161B]'
                    : 'border-white/10 bg-[#09090B]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'jazzcash'}
                  onChange={() => setPaymentMethod('jazzcash')}
                  className="mt-1 accent-[#D4AF37]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F2EB]">
                      <Smartphone className="h-4 w-4 text-[#D4AF37]" />
                      <span>JazzCash Online Gateway</span>
                    </div>
                    <span className="text-xs text-[#A19E95]">
                      {paymentConfig.jazzcashMerchantConfigured
                        ? 'Gateway Configured'
                        : 'Requires Merchant Credentials'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A19E95]">
                    {paymentConfig.jazzcashMerchantConfigured
                      ? 'Proceed to JazzCash verified merchant checkout.'
                      : 'Online JazzCash API credentials are not configured on the server yet. Choose Cash on Delivery, Raast Transfer, or WhatsApp Order.'}
                  </p>
                </div>
              </label>

              {/* Easypaisa Gateway */}
              <label
                className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                  paymentMethod === 'easypaisa'
                    ? 'border-[#D4AF37] bg-[#16161B]'
                    : 'border-white/10 bg-[#09090B]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'easypaisa'}
                  onChange={() => setPaymentMethod('easypaisa')}
                  className="mt-1 accent-[#D4AF37]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F2EB]">
                      <Smartphone className="h-4 w-4 text-[#D4AF37]" />
                      <span>Easypaisa Online Gateway</span>
                    </div>
                    <span className="text-xs text-[#A19E95]">
                      {paymentConfig.easypaisaMerchantConfigured
                        ? 'Gateway Configured'
                        : 'Requires Merchant Credentials'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A19E95]">
                    {paymentConfig.easypaisaMerchantConfigured
                      ? 'Proceed to Easypaisa verified merchant checkout.'
                      : 'Online Easypaisa API credentials are not configured on the server yet. Choose Cash on Delivery, Raast Transfer, or WhatsApp Order.'}
                  </p>
                </div>
              </label>

              {/* Card Gateway (Safepay / PayFast Pakistan) */}
              <label
                className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                  paymentMethod === 'card_gateway'
                    ? 'border-[#D4AF37] bg-[#16161B]'
                    : 'border-white/10 bg-[#09090B]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'card_gateway'}
                  onChange={() => setPaymentMethod('card_gateway')}
                  className="mt-1 accent-[#D4AF37]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F2EB]">
                      <CreditCard className="h-4 w-4 text-[#D4AF37]" />
                      <span>Debit / Credit Card (Safepay / PayFast Pakistan)</span>
                    </div>
                    <span className="text-xs text-[#A19E95]">
                      {paymentConfig.cardGatewayConfigured
                        ? 'Gateway Configured'
                        : 'Requires API Key'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A19E95]">
                    {paymentConfig.cardGatewayConfigured
                      ? 'Visa, Mastercard & UnionPay Pakistan checkout ready.'
                      : 'Card gateway API keys are not configured on the server yet.'}
                  </p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Order Review & Submit */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 border border-white/10 bg-[#111114] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              Order Summary
            </h2>

            <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
              {cart.map((item) => (
                <li
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#F5F2EB]">{item.name}</p>
                    <p className="text-xs text-[#A19E95]">
                      {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono text-sm tabular-nums text-[#F5F2EB]">
                    {formatPKR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-5 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#A19E95]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#F5F2EB]">
                  {formatPKR(cartSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#A19E95]">
                <span>Delivery ({city})</span>
                <span className="font-mono tabular-nums text-[#F5F2EB]">
                  {shippingFee === 0 ? 'Complimentary' : formatPKR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-semibold">
                <span>Total Amount</span>
                <span className="font-mono tabular-nums text-[#D4AF37]">
                  {formatPKR(cartTotal)}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="mt-6 space-y-3">
              <button
                type="submit"
                disabled={submitting || onlineWalletUnconfigured}
                className="w-full min-h-[48px] bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#09090B] transition-colors hover:bg-[#E2C25B] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {submitting
                  ? 'Confirming Order...'
                  : onlineWalletUnconfigured
                  ? 'Selected Gateway Requires Server Setup'
                  : 'Place Order'}
              </button>

              <a
                href={directCartWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full min-h-[44px] items-center justify-center gap-2 border border-[#D4AF37]/40 px-5 py-3 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Order via WhatsApp (03427491618)</span>
              </a>
            </div>
          </div>
        </aside>
      </form>
    </main>
  );
}
