import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import type { SiteConfig } from '../types';

interface NavbarProps {
  config: SiteConfig;
  activeSection: 'work' | 'pricing' | 'reviews' | 'tracking';
  onNavigate: (id: 'work' | 'pricing' | 'reviews' | 'tracking' | 'contact') => void;
}

const NAV_ITEMS: { id: 'work' | 'pricing' | 'reviews' | 'tracking'; label: string; idx: string }[] = [
  { id: 'work', label: 'Works', idx: '01' },
  { id: 'pricing', label: 'Pricing', idx: '02' },
  { id: 'reviews', label: 'Reviews', idx: '03' },
  { id: 'tracking', label: 'Tracking', idx: '04' },
];

export function Navbar({ config, activeSection, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (id: 'work' | 'pricing' | 'reviews' | 'tracking' | 'contact') => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <>
      {/* Top kinetic rose progress ribbon */}
      <motion.div
        style={{ scaleX, transformOrigin: '0% 50%' }}
        className="fixed left-0 right-0 top-0 z-50 h-[3px] bg-gradient-to-r from-[#C22F4A] via-[#DE4A64] to-[#0D0B0A]"
      />

      <header className="fixed left-0 right-0 top-3 z-40 px-4 sm:px-6 lg:px-10">
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between rounded-full border transition-all duration-300 ${
            scrolled
              ? 'border-[#0D0B0A]/15 bg-[#0D0B0A]/92 px-4 py-2.5 text-[#F7F2EA] shadow-editorial-lg backdrop-blur-xl sm:px-6'
              : 'border-[#0D0B0A]/15 bg-[#F7F2EA]/80 px-4 py-3 text-[#0D0B0A] shadow-editorial backdrop-blur-md sm:px-6'
          }`}
        >
          {/* Brand Monogram */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group flex items-center gap-2.5 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C22F4A] font-display text-xs font-extrabold tracking-tighter text-[#F7F2EA] transition-transform duration-300 group-hover:rotate-12 group-hover:scale-105">
              {config.brandName.slice(0, 1)}
            </span>
            <span className="font-display text-base font-extrabold tracking-[-0.04em] sm:text-lg">
              {config.brandName}
              <span className="text-[#C22F4A]">{config.brandSuffix}</span>
            </span>
          </button>

          {/* Desktop 3 primary sections */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                    isActive
                      ? scrolled
                        ? 'text-[#0D0B0A]'
                        : 'text-[#F7F2EA]'
                      : scrolled
                        ? 'text-[#EFE6D8]/75 hover:text-[#F7F2EA]'
                        : 'text-[#0D0B0A]/70 hover:text-[#0D0B0A]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className={`absolute inset-0 -z-10 rounded-full ${
                        scrolled ? 'bg-[#EFE6D8]' : 'bg-[#0D0B0A]'
                      }`}
                    />
                  )}
                  <span className="mr-1.5 font-mono text-[10px] opacity-60">{item.idx}</span>
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Primary CTA (NO admin link anywhere in public UI!) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleNav('contact')}
              className="hidden items-center gap-1.5 rounded-full bg-[#C22F4A] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#F7F2EA] shadow-rose-glow transition-all hover:-translate-y-0.5 hover:bg-[#A01F37] sm:inline-flex"
            >
              Start a Project
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border md:hidden ${
                scrolled
                  ? 'border-[#EFE6D8]/20 text-[#F7F2EA]'
                  : 'border-[#0D0B0A]/20 text-[#0D0B0A]'
              }`}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-2 max-w-md rounded-3xl border border-[#0D0B0A]/15 bg-[#0D0B0A] p-4 text-[#F7F2EA] shadow-editorial-lg md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 text-left font-display text-lg font-bold tracking-tight transition ${
                    activeSection === item.id
                      ? 'bg-[#C22F4A] text-[#F7F2EA]'
                      : 'text-[#EFE6D8]/80 hover:bg-[#231D1B]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-mono text-xs opacity-60">{item.idx}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleNav('contact')}
                className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-[#EFE6D8] px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#0D0B0A]"
              >
                Book a Shoot <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </header>
    </>
  );
}
