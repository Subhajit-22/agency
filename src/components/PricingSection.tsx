import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  Calculator,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  ALL_SERVICE_CATEGORIES,
  type PricingTier,
  type ServiceCategory,
  type SiteConfig,
} from '../types';
import { submitPublicInquiry } from '../lib/store';
import { formatPriceDisplay, formatRangeTotal, parsePriceRange } from '../lib/priceUtils';

interface PricingSectionProps {
  config: SiteConfig;
  tiers: PricingTier[];
  preselectedService: ServiceCategory | null;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function PricingSection({
  config,
  tiers,
  preselectedService,
  onNotify,
}: PricingSectionProps) {
  // Dynamically synced with live config.services edited/added in Vault (supports single prices & hyphen ranges like ₹100-500!)
  const estimatorItems = useMemo(
    () =>
      (config.services || []).map((srv) => ({
        id: srv.id,
        name: srv.title,
        range: parsePriceRange(srv.startingPrice),
        displayPrice: formatPriceDisplay(srv.startingPrice, config.currencySymbol),
        unit: srv.turnaround || srv.shortTag,
      })),
    [config.services, config.currencySymbol]
  );

  const [selectedServices, setSelectedServices] = useState<string[]>(() =>
    (config.services || []).slice(0, 2).map((s) => s.title)
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState<string>(preselectedService || 'Photography');
  const [budget, setBudget] = useState('₹10,000 – ₹25,000');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Drop any service names that were deleted or renamed in Admin Vault
  useEffect(() => {
    const validNames = new Set<string>(estimatorItems.map((i) => i.name));
    setSelectedServices((prev) => {
      const next = prev.filter((name) => validNames.has(name));
      return next.length === prev.length ? prev : next;
    });
  }, [estimatorItems]);

  // Sync external preselection smoothly when user clicks "Book this service"
  if (preselectedService && service !== preselectedService && !message) {
    setService(preselectedService);
  }

  const estimateRange = useMemo(() => {
    return estimatorItems
      .filter((i) => selectedServices.includes(i.name))
      .reduce(
        (acc, i) => ({ min: acc.min + i.range.min, max: acc.max + i.range.max }),
        { min: 0, max: 0 }
      );
  }, [estimatorItems, selectedServices]);

  const hasDiscount = selectedServices.length >= 3;
  const finalMin = hasDiscount ? Math.round(estimateRange.min * 0.9) : estimateRange.min;
  const finalMax = hasDiscount ? Math.round(estimateRange.max * 0.9) : estimateRange.max;
  const formattedEstimate = formatRangeTotal(finalMin, finalMax, config.currencySymbol);

  const toggleScope = (srv: string) => {
    setSelectedServices((prev) =>
      prev.includes(srv) ? prev.filter((s) => s !== srv) : [...prev, srv]
    );
  };

  const applyEstimateToForm = () => {
    if (selectedServices.length === 0) return;
    setService(selectedServices.join(' + '));
    setBudget(formattedEstimate);
    setMessage(
      `Hi ${config.brandName} team! I'd like to book: ${selectedServices.join(
        ', '
      )}. Estimated bundle: ${formattedEstimate}.`
    );
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectTier = (tier: PricingTier) => {
    const label = formatPriceDisplay(tier.price, config.currencySymbol);
    setService(tier.name);
    setBudget(`${label} (${tier.unit})`);
    setMessage(`Interested in the "${tier.name}" package (${tier.serviceCategory}).`);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 5) {
      onNotify('Please complete your name, valid email, and project brief.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      // 1. Save to Firestore / Admin Vault private inquiries inbox
      await submitPublicInquiry({ name, email, phone, service, budget, message });

      // 2. Dispatch project brief via Vercel serverless endpoint (/api/send-brief)
      //    (Replaces dead formsubmit.co DNS; sends straight to vyshual.service@gmail.com!)
      const recipientEmail = config.contact.email || 'vyshual.service@gmail.com';
      let emailDelivered = false;
      try {
        const res = await fetch('/api/send-brief', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || 'Not provided',
            service,
            budget,
            message: message.trim(),
            website: honeypot,
          }),
        });
        const data = await res.json().catch(() => ({}));
        emailDelivered = Boolean(res.ok && data.ok);
      } catch (mailErr) {
        console.warn('Serverless email dispatch fallback:', mailErr);
      }

      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      onNotify(
        emailDelivered
          ? `Brief delivered directly to ${recipientEmail}! We'll reply shortly.`
          : `Brief saved to our studio inbox! For instant reply, email ${recipientEmail} or call us.`,
        'success'
      );
    } catch (err) {
      console.error(err);
      onNotify(
        `Could not send inquiry. Please email ${config.contact.email} or call us directly.`,
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const cleanWa = config.contact.whatsapp.replace(/[^\d]/g, '');

  return (
    <section
      id="pricing"
      className="relative scroll-mt-20 overflow-hidden bg-[#0D0B0A] py-20 text-[#EFE6D8] sm:py-28"
    >
      <div className="bg-editorial-grid-dark pointer-events-none absolute inset-0 opacity-70" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-[520px] w-[520px] rounded-full bg-[#C22F4A]/18 blur-[130px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Section header */}
        <div className="mb-14 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DE4A64]">
              02 / Investment &amp; Booking
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.0] tracking-[-0.035em] text-[#F7F2EA] sm:text-5xl lg:text-6xl">
              Clear pricing.{' '}
              <span className="font-serif font-normal italic text-[#DE4A64]">Zero guesswork.</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#EFE6D8]/75 sm:text-base">
            Pick a studio-crafted package below, or build a custom bundle with instant 10%
            multi-service savings.
          </p>
        </div>

        {/* Pricing Tier Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {tiers.map((tier, idx) => (
            <motion.div
              key={tier.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.08, duration: 0.5 }}
              className={`relative flex flex-col justify-between rounded-[2rem] border-2 p-6 transition-all duration-300 hover:-translate-y-1.5 ${
                tier.highlighted
                  ? 'border-[#DE4A64] bg-[#C22F4A] text-[#F7F2EA] shadow-rose-glow'
                  : 'border-[#EFE6D8]/15 bg-[#161211] text-[#EFE6D8] shadow-editorial hover:border-[#DE4A64]/60'
              }`}
            >
              {tier.highlighted && (
                <div className="absolute -top-3.5 left-6 inline-flex items-center gap-1.5 rounded-full border-2 border-[#0D0B0A] bg-[#EFE6D8] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0D0B0A]">
                  <Sparkles className="h-3 w-3 text-[#C22F4A]" /> Most Popular
                </div>
              )}

              <div>
                <p
                  className={`font-mono text-[10px] uppercase tracking-[0.16em] ${
                    tier.highlighted ? 'text-[#F7F2EA]/85' : 'text-[#DE4A64]'
                  }`}
                >
                  {tier.serviceCategory}
                </p>
                <h3 className="mt-2 font-display text-2xl font-extrabold tracking-tight">
                  {tier.name}
                </h3>
                <p
                  className={`mt-1.5 text-sm ${
                    tier.highlighted ? 'text-[#F7F2EA]/85' : 'text-[#EFE6D8]/65'
                  }`}
                >
                  {tier.tagline}
                </p>

                <div className="my-6 border-y border-current/15 py-5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                      {formatPriceDisplay(tier.price, config.currencySymbol)}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] opacity-75">
                    {tier.unit}
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          tier.highlighted
                            ? 'bg-[#0D0B0A] text-[#F7F2EA]'
                            : 'bg-[#C22F4A] text-[#F7F2EA]'
                        }`}
                      >
                        <Check className="h-2.5 w-2.5" />
                      </span>
                      <span className={tier.highlighted ? 'text-[#F7F2EA]' : 'text-[#EFE6D8]/85'}>
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleSelectTier(tier)}
                className={`mt-8 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-bold uppercase tracking-[0.14em] transition-all ${
                  tier.highlighted
                    ? 'bg-[#0D0B0A] text-[#F7F2EA] hover:bg-[#EFE6D8] hover:text-[#0D0B0A]'
                    : 'bg-[#EFE6D8] text-[#0D0B0A] hover:bg-[#C22F4A] hover:text-[#F7F2EA]'
                }`}
              >
                Choose Package <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </div>

        {/* Interactive Custom Scope Estimator */}
        <div className="mt-12 rounded-[2rem] border-2 border-[#EFE6D8]/15 bg-[#161211]/95 p-6 shadow-editorial-lg sm:p-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#C22F4A] text-[#F7F2EA]">
                  <Calculator className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold tracking-tight text-[#F7F2EA]">
                    Build Your Custom Bundle
                  </h3>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#DE4A64]">
                    Pick 3+ services to unlock 10% combo savings
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {estimatorItems.map((item) => {
                  const selected = selectedServices.includes(item.name);
                  return (
                    <button
                      key={item.id || item.name}
                      type="button"
                      onClick={() => toggleScope(item.name)}
                      className={`flex items-center gap-2 rounded-full border-2 px-4 py-2.5 text-xs font-semibold transition-all ${
                        selected
                          ? 'border-[#C22F4A] bg-[#C22F4A] text-[#F7F2EA] shadow-rose-glow'
                          : 'border-[#EFE6D8]/18 bg-[#231D1B] text-[#EFE6D8]/80 hover:border-[#EFE6D8]/45'
                      }`}
                    >
                      <span>{selected ? '✓' : '+'}</span>
                      <span>{item.name}</span>
                      <span className="font-mono text-[10px] opacity-75">
                        {item.displayPrice}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col items-start justify-between rounded-2xl border border-[#EFE6D8]/15 bg-[#0D0B0A] p-5 lg:col-span-4">
              <div className="w-full">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#EFE6D8]/55">
                  Estimated Project Total
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="font-display text-3xl font-extrabold text-[#F7F2EA] sm:text-4xl">
                    {formattedEstimate}
                  </span>
                  {hasDiscount && (
                    <span className="rounded-full bg-[#C22F4A]/25 px-2 py-0.5 font-mono text-[10px] font-bold text-[#DE4A64]">
                      -10% SAVED
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#EFE6D8]/55">
                  {selectedServices.length} service{selectedServices.length === 1 ? '' : 's'} selected
                </p>
              </div>
              <button
                type="button"
                onClick={applyEstimateToForm}
                disabled={selectedServices.length === 0}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#C22F4A] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA] transition hover:bg-[#DE4A64] disabled:opacity-40"
              >
                Lock In This Quote <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* ─── 2B. CONTACT DETAILS + INQUIRY FORM ─── */}
        <div
          id="contact"
          className="mt-16 grid scroll-mt-24 grid-cols-1 gap-8 border-t border-[#EFE6D8]/15 pt-16 lg:grid-cols-12"
        >
          {/* Left: Direct contact cards */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-5">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DE4A64]">
                Direct Channels
              </p>
              <h3 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#F7F2EA] sm:text-4xl">
                Let&apos;s make something{' '}
                <span className="font-serif font-normal italic text-[#DE4A64]">unforgettable.</span>
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#EFE6D8]/75">
                {config.contact.bookingNote}
              </p>
            </div>

            <div className="space-y-3">
              <a
                href={`mailto:${config.contact.email}`}
                className="group flex items-center justify-between rounded-2xl border border-[#EFE6D8]/15 bg-[#161211] p-4 transition hover:border-[#C22F4A]"
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C22F4A]/20 text-[#DE4A64] group-hover:bg-[#C22F4A] group-hover:text-[#F7F2EA]">
                    <Mail className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/55">
                      Email Studio
                    </p>
                    <p className="font-medium text-[#F7F2EA]">{config.contact.email}</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#EFE6D8]/40 group-hover:text-[#DE4A64]" />
              </a>

              <div className="rounded-2xl border border-[#EFE6D8]/15 bg-[#161211] p-4">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C22F4A]/20 text-[#DE4A64]">
                    <Phone className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/55">
                      Call Direct ({(config.contact.phones?.length ? config.contact.phones : [config.contact.phone]).length} Lines)
                    </p>
                    <p className="text-xs text-[#EFE6D8]/70">Tap any number to call instantly</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(config.contact.phones && config.contact.phones.length > 0
                    ? config.contact.phones
                    : [config.contact.phone]
                  ).map((num) => (
                    <a
                      key={num}
                      href={`tel:${num.replace(/\s+/g, '')}`}
                      className="rounded-full border border-[#EFE6D8]/18 bg-[#0D0B0A] px-3 py-1.5 font-mono text-xs font-medium text-[#F7F2EA] transition hover:border-[#C22F4A] hover:bg-[#C22F4A]"
                    >
                      {num}
                    </a>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#EFE6D8]/15 bg-[#161211] p-4">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C22F4A]/20 text-[#DE4A64]">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/55">
                      WhatsApp Fast Track (
                      {
                        Array.from(
                          new Set(
                            [
                              ...(config.contact.phones && config.contact.phones.length > 0
                                ? config.contact.phones
                                : []),
                              config.contact.whatsapp,
                              config.contact.phone,
                            ].filter(Boolean)
                          )
                        ).length
                      }{' '}
                      Lines)
                    </p>
                    <p className="text-xs text-[#EFE6D8]/70">Tap any number to open WhatsApp chat</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Array.from(
                    new Set(
                      [
                        ...(config.contact.phones && config.contact.phones.length > 0
                          ? config.contact.phones
                          : []),
                        config.contact.whatsapp,
                        config.contact.phone,
                      ].filter(Boolean)
                    )
                  ).map((num) => {
                    const waDigits = num.replace(/[^\d]/g, '') || cleanWa;
                    const greeting = encodeURIComponent(
                      `Hi ${config.brandName} team! I'd like to discuss a project.`
                    );
                    return (
                      <a
                        key={`wa-${num}`}
                        href={`https://wa.me/${waDigits}?text=${greeting}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#EFE6D8]/18 bg-[#0D0B0A] px-3 py-1.5 font-mono text-xs font-medium text-[#F7F2EA] transition hover:border-[#C22F4A] hover:bg-[#C22F4A]"
                      >
                        {num}
                        <ArrowUpRight className="h-3 w-3 opacity-60" />
                      </a>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href={`https://instagram.com/${config.contact.instagram.replace(/^@/, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-2xl border border-[#EFE6D8]/15 bg-[#161211] p-4 transition hover:border-[#C22F4A]"
                >
                  <Instagram className="h-5 w-5 text-[#DE4A64]" />
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#EFE6D8]/55">
                      Instagram
                    </p>
                    <p className="text-sm font-medium text-[#F7F2EA]">
                      {config.contact.instagram}
                    </p>
                  </div>
                </a>
                <div className="flex items-center gap-3 rounded-2xl border border-[#EFE6D8]/15 bg-[#161211] p-4">
                  <MapPin className="h-5 w-5 shrink-0 text-[#DE4A64]" />
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#EFE6D8]/55">
                      Based In
                    </p>
                    <p className="text-sm font-medium text-[#F7F2EA]">{config.contact.location}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Booking Inquiry Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-[2rem] border-2 border-[#0D0B0A] bg-[#EFE6D8] p-6 text-[#0D0B0A] shadow-brutal-rose sm:p-8 lg:col-span-7"
          >
            <h4 className="font-display text-2xl font-extrabold tracking-tight">
              Send a Project Brief
            </h4>
            <p className="mt-1 text-sm text-[#6B5E57]">
              Tell us what you&apos;re shooting, designing, or editing — we&apos;ll reply with a clear
              game plan.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                  Your Name *
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Riya Sharma"
                  className="w-full rounded-xl border-2 border-[#0D0B0A]/15 bg-[#F7F2EA] px-4 py-3 text-sm outline-none transition focus:border-[#C22F4A]"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                  Email Address *
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@brand.com"
                  className="w-full rounded-xl border-2 border-[#0D0B0A]/15 bg-[#F7F2EA] px-4 py-3 text-sm outline-none transition focus:border-[#C22F4A]"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                  Phone / WhatsApp
                </span>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full rounded-xl border-2 border-[#0D0B0A]/15 bg-[#F7F2EA] px-4 py-3 text-sm outline-none transition focus:border-[#C22F4A]"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                  Service / Package
                </span>
                <select
                  value={
                    ALL_SERVICE_CATEGORIES.includes(service as ServiceCategory) ? service : 'Custom'
                  }
                  onChange={(e) => setService(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#0D0B0A]/15 bg-[#F7F2EA] px-4 py-3 text-sm outline-none transition focus:border-[#C22F4A]"
                >
                  {ALL_SERVICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="Custom">{service || 'Custom Bundle'}</option>
                </select>
              </label>
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                Estimated Budget
              </span>
              <input
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-xl border-2 border-[#0D0B0A]/15 bg-[#F7F2EA] px-4 py-3 text-sm outline-none transition focus:border-[#C22F4A]"
              />
            </label>

            <label className="mt-4 block">
              <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                Project Details *
              </span>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share dates, shoot location, deliverables, or links to inspiration..."
                className="w-full resize-none rounded-xl border-2 border-[#0D0B0A]/15 bg-[#F7F2EA] px-4 py-3 text-sm outline-none transition focus:border-[#C22F4A]"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#0D0B0A] px-6 py-4 text-xs font-bold uppercase tracking-[0.16em] text-[#F7F2EA] shadow-editorial transition hover:-translate-y-0.5 hover:bg-[#C22F4A] hover:shadow-rose-glow disabled:opacity-50"
            >
              {submitting ? 'Sending Brief...' : 'Send Project Brief'}
              <Send className="h-3.5 w-3.5" />
            </button>
            {/* Anti-spam honeypot field — visually hidden from real users */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />
          </form>
        </div>
      </div>
    </section>
  );
}
