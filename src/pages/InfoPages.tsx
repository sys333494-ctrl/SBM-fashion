import React, { useState } from 'react';
import { Check, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ProductImageFrame } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { BUSINESS_INFO } from '../lib/i18n.ts';
import { buildWhatsAppUrl } from '../lib/whatsapp.ts';

export function AboutPage() {
  const { navigate } = useStore();

  return (
    <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
            Sook Kalan, Gujrat · Est. Pakistan
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-[#F5F2EB] sm:text-5xl [text-wrap:balance]">
            Pakistani Heritage Woven for the Modern Woman
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#A19E95]">
            SBM FASHION was founded in Sook Kalan, Gujrat with a singular commitment: to preserve the precision of Pakistani hand-embroidery—zardozi, dabka, tilla, and marori—within silhouettes tailored for contemporary women across Pakistan.
          </p>
          <p className="mt-4 text-base leading-relaxed text-[#A19E95]">
            Every piece in our Bridal, Formal, Luxury Pret, and Swiss Lawn collections undergoes multi-stage fabric and stitching inspection before leaving our Gujrat studio.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
            <div>
              <p className="font-mono text-2xl font-semibold text-[#D4AF37]">8</p>
              <p className="mt-1 text-xs text-[#A19E95]">Curated Fashion Houses</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#D4AF37]">100%</p>
              <p className="mt-1 text-xs text-[#A19E95]">Quality-Checked Textiles</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#D4AF37]">PK</p>
              <p className="mt-1 text-xs text-[#A19E95]">Nationwide Delivery</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-8 bg-[#D4AF37] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#09090B] hover:bg-[#E2C25B]"
          >
            Explore the Collections
          </button>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[3/4] overflow-hidden border border-white/10 bg-[#111114]">
            <ProductImageFrame
              src="/src/assets/images/product_bridal_zardozi_1796923791832.jpg"
              alt="SBM FASHION Bridal Zardozi Craftsmanship"
              className="h-full w-full object-cover object-top"
            />
          </div>
        </div>
      </div>
    </main>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const whatsappUrl = buildWhatsAppUrl(
    'Assalam-o-Alaikum SBM FASHION, I have an inquiry regarding your dresses.'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setErrorMsg('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus('error');
        setErrorMsg(data.error || 'Could not send message.');
        return;
      }
      setStatus('sent');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch {
      setStatus('error');
      setErrorMsg('Network error. Please reach us directly on WhatsApp or phone.');
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
          SBM FASHION Concierge
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#F5F2EB]">
          Contact Us
        </h1>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Official Business Information */}
        <div className="space-y-6 border border-white/10 bg-[#111114] p-8 lg:col-span-5">
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            Official Studio Details
          </h2>
          <p className="text-sm text-[#A19E95]">
            Reach our team for bridal consultations, custom sizing, order updates, or nationwide delivery support.
          </p>

          <div className="space-y-4 pt-2 text-sm">
            <a
              href={BUSINESS_INFO.phoneHref}
              className="flex items-center gap-3 border border-white/10 bg-[#09090B] p-4 text-[#F5F2EB] transition-colors hover:border-[#D4AF37]"
            >
              <Phone className="h-5 w-5 text-[#D4AF37] shrink-0" />
              <div>
                <p className="text-xs text-[#A19E95]">Phone</p>
                <p className="font-mono font-semibold tabular-nums">
                  {BUSINESS_INFO.phoneDisplay}
                </p>
              </div>
            </a>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 border border-white/10 bg-[#09090B] p-4 text-[#F5F2EB] transition-colors hover:border-[#D4AF37]"
            >
              <MessageCircle className="h-5 w-5 text-[#D4AF37] shrink-0" />
              <div>
                <p className="text-xs text-[#A19E95]">WhatsApp Orders &amp; Support</p>
                <p className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                  {BUSINESS_INFO.phoneDisplay}
                </p>
              </div>
            </a>

            <a
              href={BUSINESS_INFO.emailHref}
              className="flex items-center gap-3 border border-white/10 bg-[#09090B] p-4 text-[#F5F2EB] transition-colors hover:border-[#D4AF37]"
            >
              <Mail className="h-5 w-5 text-[#D4AF37] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-[#A19E95]">Email</p>
                <p className="font-medium break-all">{BUSINESS_INFO.email}</p>
              </div>
            </a>

            <div className="flex items-start gap-3 border border-white/10 bg-[#09090B] p-4">
              <MapPin className="mt-0.5 h-5 w-5 text-[#D4AF37] shrink-0" />
              <div>
                <p className="text-xs text-[#A19E95]">Address</p>
                <p className="font-medium text-[#F5F2EB]">{BUSINESS_INFO.address}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="border border-white/10 bg-[#111114] p-8 space-y-4 lg:col-span-7"
        >
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            Send a Message
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[#A19E95]">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A19E95]">Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="03XXXXXXXXX"
                className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 font-mono text-sm text-[#F5F2EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[#A19E95]">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A19E95]">Subject</label>
              <input
                type="text"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="Bridal Appointment / Sizing / Order"
                className="mt-1.5 w-full min-h-[44px] border border-white/15 bg-[#09090B] px-4 text-sm text-[#F5F2EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A19E95]">Message *</label>
            <textarea
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              className="mt-1.5 w-full border border-white/15 bg-[#09090B] p-4 text-sm text-[#F5F2EB]"
            />
          </div>

          {status === 'error' && <p className="text-xs text-rose-400">{errorMsg}</p>}
          {status === 'sent' && (
            <p className="flex items-center gap-2 text-xs text-[#D4AF37]">
              <Check className="h-4 w-4" />
              <span>Your inquiry has been received by our Gujrat studio team.</span>
            </p>
          )}

          <button
            type="submit"
            disabled={status === 'sending'}
            className="min-h-[46px] bg-[#D4AF37] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#09090B] hover:bg-[#E2C25B]"
          >
            {status === 'sending' ? 'Sending...' : 'Send Inquiry'}
          </button>
        </form>
      </div>
    </main>
  );
}

export function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
        SBM FASHION Legal
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-[#F5F2EB]">
        Privacy Policy
      </h1>
      <div className="mt-8 space-y-6 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#A19E95]">
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            1. Information We Collect
          </h2>
          <p className="mt-2">
            When you place an order or register an account with SBM FASHION, we collect your full name, Pakistani mobile number, email address, and delivery address solely to process, verify, tailor, and dispatch your garments.
          </p>
        </section>
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            2. Payment &amp; Data Protection
          </h2>
          <p className="mt-2">
            SBM FASHION never stores raw debit or credit card numbers on our servers. Passwords are protected using salted cryptographic hashing, and order details are shared strictly with authorized courier partners for nationwide delivery across Pakistan.
          </p>
        </section>
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            3. Contact Regarding Your Data
          </h2>
          <p className="mt-2">
            To request updates or deletion of your account information, email{' '}
            <a href={BUSINESS_INFO.emailHref} className="text-[#D4AF37] hover:underline">
              {BUSINESS_INFO.email}
            </a>{' '}
            or call{' '}
            <a href={BUSINESS_INFO.phoneHref} className="font-mono text-[#D4AF37] hover:underline">
              {BUSINESS_INFO.phoneDisplay}
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}

export function ReturnPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37]">
        SBM FASHION Client Care
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-[#F5F2EB]">
        Return &amp; Exchange Policy
      </h1>
      <div className="mt-8 space-y-6 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#A19E95]">
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            1. 7-Day Size &amp; Defect Exchange
          </h2>
          <p className="mt-2">
            Unworn, unwashed garments with original SBM FASHION tags and packaging intact may be exchanged within 7 days of delivery in case of sizing mismatch or transit damage.
          </p>
        </section>
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            2. Custom Bridal &amp; Made-to-Measure Pieces
          </h2>
          <p className="mt-2">
            Made-to-measure Bridal Couture and custom-stitched ensembles are tailored specifically to your measurements and are eligible for complimentary studio alterations in Sook Kalan, Gujrat rather than cash refund.
          </p>
        </section>
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            3. Initiating an Exchange
          </h2>
          <p className="mt-2">
            Share your Order Number on WhatsApp at{' '}
            <a href={BUSINESS_INFO.phoneHref} className="font-mono text-[#D4AF37] hover:underline">
              {BUSINESS_INFO.phoneDisplay}
            </a>{' '}
            within 48 hours of receiving your parcel so our team can arrange courier pickup or alteration support.
          </p>
        </section>
      </div>
    </main>
  );
}
