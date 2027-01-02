import { useRef } from 'react';
import { ArrowUpRight, Instagram, Mail, Phone } from 'lucide-react';
import type { SiteConfig } from '../types';

interface FooterProps {
  config: SiteConfig;
  onNavigate: (id: 'work' | 'pricing' | 'reviews' | 'tracking' | 'contact') => void;
  onSecretVaultTrigger: () => void;
}

export function Footer({ config, onNavigate, onSecretVaultTrigger }: FooterProps) {
  const clickTimes = useRef<number[]>([]);

  // Hidden discreet trigger for studio team: triple-click the tiny dot/monogram in footer
  // (No visible "Admin" or "Login" text anywhere on the public page!)
  const handleDiscreetTap = () => {
    const now = Date.now();
    clickTimes.current = [...clickTimes.current.filter((t) => now - t < 1100), now];
    if (clickTimes.current.length >= 3) {
      clickTimes.current = [];
      onSecretVaultTrigger();
    }
  };

  return (
    <footer className="relative overflow-hidden bg-[#0D0B0A] text-[#EFE6D8]">
      <div className="border-t-2 border-[#C22F4A]/40">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-10 border-b border-[#EFE6D8]/12 pb-12 md:grid-cols-12">
            <div className="md:col-span-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#DE4A64]">
                {config.tagline}
              </p>
              <button
                type="button"
                onClick={handleDiscreetTap}
                className="mt-3 block text-left font-display text-[clamp(3.6rem,11vw,7.5rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.055em] text-[#F7F2EA] select-none"
              >
                {config.brandName}
                <span className="text-[#C22F4A]">{config.brandSuffix}</span>
              </button>
            </div>

            <div className="flex flex-col justify-between gap-6 md:col-span-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#EFE6D8]/45">
                  Sections
                </p>
                <ul className="mt-3 space-y-2 text-sm font-medium">
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('work')}
                      className="transition hover:text-[#DE4A64]"
                    >
                      01 — Works &amp; Agency
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('pricing')}
                      className="transition hover:text-[#DE4A64]"
                    >
                      02 — Pricing &amp; Contact
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('reviews')}
                      className="transition hover:text-[#DE4A64]"
                    >
                      03 — Client Reviews
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('tracking')}
                      className="transition hover:text-[#DE4A64]"
                    >
                      04 — Project Tracking
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-6 md:col-span-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#EFE6D8]/45">
                  Connect
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  <li>
                    <a
                      href={`mailto:${config.contact.email}`}
                      className="inline-flex items-center gap-1 transition hover:text-[#DE4A64]"
                    >
                      {config.contact.email} <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </li>
                  <li>
                    <a
                      href={`https://instagram.com/${config.contact.instagram.replace(/^@/, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 transition hover:text-[#DE4A64]"
                    >
                      {config.contact.instagram} <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </li>
                  <li className="text-[#EFE6D8]/60">{config.contact.location}</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Compact Contact Bar: Gmail · Instagram · Phone/Contact */}
          <div className="mt-8 grid grid-cols-1 gap-3 rounded-2xl border border-[#EFE6D8]/15 bg-[#161211] p-3 shadow-editorial sm:grid-cols-3 sm:gap-2 sm:p-2">
            <a
              href={`mailto:${config.contact.email}`}
              className="group flex items-center gap-3 rounded-xl px-4 py-3 transition hover:bg-[#C22F4A]/15"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#C22F4A] text-[#F7F2EA] shadow-rose-glow transition-transform group-hover:scale-105">
                <Mail className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#DE4A64]">
                  Agency Gmail
                </p>
                <p className="truncate text-sm font-semibold text-[#F7F2EA]">
                  {config.contact.email}
                </p>
              </div>
            </a>

            <a
              href={`https://instagram.com/${config.contact.instagram.replace(/^@/, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3 rounded-xl px-4 py-3 transition hover:bg-[#C22F4A]/15 sm:border-x sm:border-[#EFE6D8]/10"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFE6D8] text-[#0D0B0A] transition-colors group-hover:bg-[#C22F4A] group-hover:text-[#F7F2EA]">
                <Instagram className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#DE4A64]">
                  Instagram
                </p>
                <p className="truncate text-sm font-semibold text-[#F7F2EA]">
                  {config.contact.instagram}
                </p>
              </div>
            </a>

            <div className="flex items-start gap-3 rounded-xl px-4 py-3 sm:items-center">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EFE6D8]/25 bg-[#0D0B0A] text-[#EFE6D8]">
                <Phone className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#DE4A64]">
                  Contact · {config.contact.location}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs font-semibold text-[#F7F2EA]">
                  {(config.contact.phones && config.contact.phones.length > 0
                    ? config.contact.phones
                    : [config.contact.phone]
                  ).map((num) => (
                    <a
                      key={num}
                      href={`tel:${num.replace(/\s+/g, '')}`}
                      className="whitespace-nowrap font-mono transition hover:text-[#DE4A64]"
                    >
                      {num}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-[#EFE6D8]/45">
            <span>
              © {new Date().getFullYear()} {config.brandName}. All rights reserved.
            </span>
            <span
              onClick={handleDiscreetTap}
              className="select-none transition hover:text-[#EFE6D8]/70"
            >
              Crafted with rhythm, grain &amp; precision.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
