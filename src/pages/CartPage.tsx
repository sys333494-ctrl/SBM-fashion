import React from 'react';
import { ArrowRight, MessageCircle, Minus, Plus, Trash2 } from 'lucide-react';
import { ProductImageFrame } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR, t } from '../lib/i18n.ts';
import { buildCartWhatsAppMessage, buildWhatsAppUrl } from '../lib/whatsapp.ts';

export function CartPage() {
  const {
    lang,
    cart,
    cartSubtotal,
    shippingFee,
    cartTotal,
    paymentConfig,
    updateCartQty,
    removeFromCart,
    navigate,
  } = useStore();

  const whatsappUrl = buildWhatsAppUrl(
    buildCartWhatsAppMessage({
      items: cart,
      subtotal: cartSubtotal,
      shippingFee,
      total: cartTotal,
    })
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
          SBM FASHION Bag
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#F5F2EB]">
          Your Shopping Bag
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="mt-10 border border-white/10 bg-[#111114] px-6 py-16 text-center">
          <p className="font-display text-2xl text-[#F5F2EB]">
            Your shopping bag is empty
          </p>
          <p className="mt-2 text-sm text-[#A19E95]">
            Discover signature Pakistani couture from our Gujrat atelier.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 bg-[#D4AF37] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#09090B]"
          >
            {t(lang, 'shopNow')}
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex flex-col gap-5 border border-white/10 bg-[#111114] p-5 sm:flex-row sm:items-center"
              >
                <div className="h-32 w-24 shrink-0 overflow-hidden bg-[#16161B]">
                  <ProductImageFrame
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono text-xs text-[#A19E95]">{item.sku}</p>
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${item.slug}`)}
                      className="mt-1 text-left font-display text-xl font-semibold text-[#F5F2EB] hover:text-[#D4AF37]"
                    >
                      {lang === 'ur' ? item.nameUr : item.name}
                    </button>
                    <p className="mt-1 text-xs text-[#A19E95]">
                      Size: {item.size} · Colour: {item.color}
                    </p>
                    <p className="mt-2 font-mono text-sm text-[#D4AF37] tabular-nums">
                      {formatPKR(item.price)} each
                    </p>
                  </div>

                  <div className="flex items-center gap-5">
                    <div className="flex items-center border border-white/15 bg-[#09090B]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.size, item.color, -1)
                        }
                        aria-label="Decrease quantity"
                        className="flex h-10 w-10 items-center justify-center text-[#A19E95] hover:text-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono text-sm tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.size, item.color, 1)
                        }
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Increase quantity"
                        className="flex h-10 w-10 items-center justify-center text-[#A19E95] hover:text-white disabled:opacity-30"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-base font-semibold tabular-nums text-[#F5F2EB]">
                        {formatPKR(item.price * item.quantity)}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(item.productId, item.size, item.color)
                        }
                        className="mt-1 inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4">
            <div className="border border-white/10 bg-[#111114] p-6">
              <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                Order Summary
              </h2>
              <div className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between text-[#A19E95]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-[#F5F2EB]">
                    {formatPKR(cartSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#A19E95]">
                  <span>Delivery (Pakistan)</span>
                  <span className="font-mono tabular-nums text-[#F5F2EB]">
                    {shippingFee === 0 ? 'Complimentary' : formatPKR(shippingFee)}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">
                  Free shipping on orders above{' '}
                  {formatPKR(paymentConfig.freeShippingThreshold)}.
                </p>
                <div className="flex justify-between border-t border-white/10 pt-4 text-base font-semibold">
                  <span>Total</span>
                  <span className="font-mono tabular-nums text-[#D4AF37]">
                    {formatPKR(cartTotal)}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => navigate('/checkout')}
                  className="flex w-full min-h-[46px] items-center justify-center gap-2 bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#09090B] hover:bg-[#E2C25B]"
                >
                  <span>{t(lang, 'checkout')}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full min-h-[44px] items-center justify-center gap-2 border border-[#D4AF37]/40 px-5 py-3 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{t(lang, 'orderViaWhatsapp')}</span>
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
