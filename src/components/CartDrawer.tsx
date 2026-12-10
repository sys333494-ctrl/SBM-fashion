import React from 'react';
import { MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR, t } from '../lib/i18n.ts';
import { buildCartWhatsAppMessage, buildWhatsAppUrl } from '../lib/whatsapp.ts';
import { ProductImageFrame } from './ProductCard.tsx';

export function CartDrawer() {
  const {
    lang,
    cart,
    cartCount,
    cartSubtotal,
    shippingFee,
    cartTotal,
    paymentConfig,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    navigate,
  } = useStore();

  if (!isCartOpen) return null;

  const whatsappUrl = buildWhatsAppUrl(
    buildCartWhatsAppMessage({
      items: cart,
      subtotal: cartSubtotal,
      shippingFee,
      total: cartTotal,
    })
  );

  const remainingForFreeShipping = Math.max(
    0,
    paymentConfig.freeShippingThreshold - cartSubtotal
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div
        className="flex-1"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />
      <aside className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0D0D10] text-[#F5F2EB]">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <h2 className="font-display text-2xl font-semibold">
              Shopping Bag
            </h2>
            <p className="text-xs text-[#A19E95] tabular-nums">
              {cartCount} {cartCount === 1 ? 'ensemble' : 'ensembles'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close shopping bag"
            className="flex h-10 w-10 items-center justify-center border border-white/15 text-[#F5F2EB] hover:border-[#D4AF37] hover:text-[#D4AF37]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="border-b border-white/10 bg-[#141418] px-6 py-3 text-xs text-[#A19E95]">
            {remainingForFreeShipping === 0 ? (
              <span className="text-[#D4AF37]">
                Your order qualifies for complimentary nationwide delivery across Pakistan.
              </span>
            ) : (
              <span>
                Add{' '}
                <strong className="font-mono text-[#F5F2EB] tabular-nums">
                  {formatPKR(remainingForFreeShipping)}
                </strong>{' '}
                more for complimentary Pakistan delivery.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-2xl text-[#F5F2EB]">
                Your bag is currently empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#A19E95]">
                Explore our Bridal, Luxury Pret, Velvet Formal, and Embroidered Lawn editions.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 bg-[#D4AF37] px-6 py-3 text-xs font-semibold tracking-wide text-[#09090B] hover:bg-[#E2C25B]"
              >
                {t(lang, 'shopNow')}
              </button>
            </div>
          ) : (
            <ul className="space-y-5">
              {cart.map((item) => (
                <li
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex gap-4 border-b border-white/10 pb-5"
                >
                  <div className="h-24 w-20 shrink-0 overflow-hidden bg-[#16161B]">
                    <ProductImageFrame
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCartOpen(false);
                            navigate(`/product/${item.slug}`);
                          }}
                          className="text-left text-sm font-semibold text-[#F5F2EB] hover:text-[#D4AF37]"
                        >
                          {lang === 'ur' ? item.nameUr : item.name}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(item.productId, item.size, item.color)
                          }
                          aria-label={`Remove ${item.name}`}
                          className="text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-[#A19E95]">
                        Size: {item.size} · Colour: {item.color}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center border border-white/15">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.productId, item.size, item.color, -1)
                          }
                          aria-label="Decrease quantity"
                          className="flex h-8 w-8 items-center justify-center text-[#A19E95] hover:text-[#F5F2EB]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.productId, item.size, item.color, 1)
                          }
                          disabled={item.quantity >= item.maxStock}
                          aria-label="Increase quantity"
                          className="flex h-8 w-8 items-center justify-center text-[#A19E95] hover:text-[#F5F2EB] disabled:opacity-30"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-medium tabular-nums text-[#D4AF37]">
                        {formatPKR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-white/10 bg-[#111114] px-6 py-5 space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#A19E95]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#F5F2EB]">
                  {formatPKR(cartSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#A19E95]">
                <span>Nationwide Delivery</span>
                <span className="font-mono tabular-nums text-[#F5F2EB]">
                  {shippingFee === 0 ? 'Complimentary' : formatPKR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-base font-semibold">
                <span>Total</span>
                <span className="font-mono tabular-nums text-[#D4AF37]">
                  {formatPKR(cartTotal)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/checkout');
                }}
                className="w-full min-h-[44px] bg-[#D4AF37] px-5 py-3 text-xs font-semibold tracking-wide text-[#09090B] hover:bg-[#E2C25B]"
              >
                {t(lang, 'checkout')}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/cart');
                  }}
                  className="min-h-[40px] border border-white/15 px-3 py-2 text-xs font-medium text-[#F5F2EB] hover:border-[#D4AF37]"
                >
                  View Full Bag
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[40px] items-center justify-center gap-1.5 border border-[#D4AF37]/40 px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
