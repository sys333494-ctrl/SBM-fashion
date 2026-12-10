import React from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { BUSINESS_INFO } from '../lib/i18n.ts';
import { buildWhatsAppUrl } from '../lib/whatsapp.ts';

export function Footer() {
  const { navigate, categories } = useStore();

  const whatsappDirectUrl = buildWhatsAppUrl(
    'Assalam-o-Alaikum SBM FASHION, I would like styling assistance with your collections.'
  );

  return (
    <footer className="border-t border-white/10 bg-[#070709] text-[#A19E95]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-2xl font-semibold tracking-[0.14em] text-[#F5F2EB] hover:text-[#D4AF37]"
            >
              SBM FASHION
            </button>
            <p className="mt-2 text-sm text-[#D4AF37]">{BUSINESS_INFO.taglineEn}</p>
            <p className="mt-3 text-sm leading-relaxed text-[#A19E95]">
              Pakistani luxury women’s couture crafted with antique gold zardozi, pure raw silk, micro-velvet, and Swiss voile lawn.
            </p>
          </div>

          {/* Categories */}
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F5F2EB]">
              Collections
            </h2>
            <ul className="mt-4 space-y-2 text-sm">
              {categories.slice(0, 8).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/shop?category=${cat.slug}`)}
                    className="transition-colors hover:text-[#D4AF37]"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Client Care & Legal */}
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F5F2EB]">
              Client Care
            </h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/account')}
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  My Account &amp; Order Tracking
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/return-policy')}
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  Return &amp; Exchange Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/privacy-policy')}
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  Owner Admin Portal
                </button>
              </li>
            </ul>
          </div>

          {/* Official Business Contact */}
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F5F2EB]">
              Gujrat Atelier
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  href={BUSINESS_INFO.phoneHref}
                  className="inline-flex items-center gap-2.5 text-[#F5F2EB] transition-colors hover:text-[#D4AF37]"
                >
                  <Phone className="h-4 w-4 text-[#D4AF37] shrink-0" />
                  <span className="font-mono tabular-nums">{BUSINESS_INFO.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={BUSINESS_INFO.emailHref}
                  className="inline-flex items-center gap-2.5 text-[#F5F2EB] transition-colors hover:text-[#D4AF37] break-all"
                >
                  <Mail className="h-4 w-4 text-[#D4AF37] shrink-0" />
                  <span>{BUSINESS_INFO.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-[#D4AF37] transition-colors hover:text-[#E2C25B]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>WhatsApp Concierge ({BUSINESS_INFO.phoneDisplay})</span>
                </a>
              </li>
              <li className="flex items-start gap-2.5 text-[#A19E95]">
                <MapPin className="mt-0.5 h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>{BUSINESS_INFO.address}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} SBM FASHION. All rights reserved.</p>
          <p>Crafted in Sook Kalan, Gujrat, Pakistan · Nationwide Delivery</p>
        </div>
      </div>
    </footer>
  );
}
