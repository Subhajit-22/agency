import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Play, Sparkles } from 'lucide-react';
import { CrystalRevealImage } from './CrystalRevealImage';
import type { SiteConfig } from '../types';

interface HeroSectionProps {
  config: SiteConfig;
  onExploreWork: () => void;
  onViewPricing: () => void;
  onOpenShowreel: () => void;
}

export function HeroSection({
  config,
  onExploreWork,
  onViewPricing,
  onOpenShowreel,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const mainPhotoY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const mainPhotoRotate = useTransform(scrollYProgress, [0, 1], [-1.5, 2.5]);
  const secondaryPhotoY = useTransform(scrollYProgress, [0, 1], [0, -65]);
  const headlineY = useTransform(scrollYProgress, [0, 1], [0, 48]);

  const tickerContent = [...config.tickerItems, ...config.tickerItems];

  return (
    <section
      ref={heroRef}
      className="relative overflow-hidden bg-[#EFE6D8] pt-24 sm:pt-28 lg:pt-32"
    >
      {/* Subtle architectural grid & ambient rose glow */}
      <div className="bg-editorial-grid pointer-events-none absolute inset-0 opacity-70" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-12 h-[540px] w-[540px] rounded-full bg-[#C22F4A]/14 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 bottom-28 h-[420px] w-[420px] rounded-full bg-[#0D0B0A]/10 blur-[100px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10 lg:pb-24">
        {/* Top telemetry bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#0D0B0A]/15 pb-4"
        >
          <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#0D0B0A]/75">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#C22F4A]" />
            <span>{config.heroEyebrow}</span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#0D0B0A]/65">
            <span>{config.contact.availability}</span>
            <span className="hidden text-[#C22F4A] sm:inline">•</span>
            <span className="hidden sm:inline">{config.contact.location}</span>
          </div>
        </motion.div>

        {/* Asymmetric editorial hero split */}
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Left: Kinetic display headline */}
          <motion.div style={{ y: headlineY }} className="relative z-10 lg:col-span-7">
            <motion.h1
              initial={{ opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-[clamp(3.1rem,8.4vw,6.8rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.045em] text-[#0D0B0A]"
            >
              <span className="block">{config.heroHeadlineLine1}</span>
              <span className="block">{config.heroHeadlineLine2}</span>
              <span className="mt-1 block font-serif text-[clamp(3.5rem,9.2vw,7.4rem)] font-normal lowercase italic leading-[0.88] tracking-[-0.02em] text-[#C22F4A]">
                {config.heroHeadlineAccent}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="mt-7 max-w-xl text-base leading-relaxed text-[#231D1B]/85 sm:text-lg"
            >
              {config.heroSubheadline}
            </motion.p>

            {/* Primary CTA group */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.28 }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <button
                type="button"
                onClick={onExploreWork}
                data-cursor="WORK"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#0D0B0A] px-7 py-4 text-xs font-bold uppercase tracking-[0.16em] text-[#F7F2EA] shadow-editorial transition-all duration-300 hover:-translate-y-1 hover:bg-[#C22F4A] hover:shadow-rose-glow"
              >
                Explore Selected Work
                <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>

              <button
                type="button"
                onClick={onViewPricing}
                className="group inline-flex items-center gap-2 rounded-full border-2 border-[#0D0B0A] bg-[#F7F2EA]/70 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.15em] text-[#0D0B0A] backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-[#C22F4A] hover:text-[#C22F4A] hover:shadow-editorial"
              >
                Pricing &amp; Contact
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" />
              </button>
            </motion.div>

            {/* Discipline quick index */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.42 }}
              className="mt-10 flex flex-wrap gap-2"
            >
              {config.services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={onExploreWork}
                  className="rounded-full border border-[#0D0B0A]/15 bg-[#F7F2EA]/75 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#0D0B0A]/80 transition hover:border-[#C22F4A] hover:bg-[#C22F4A] hover:text-[#F7F2EA]"
                >
                  <span className="mr-1 text-[#C22F4A]">{s.index}</span>
                  {s.title}
                </button>
              ))}
            </motion.div>
          </motion.div>

          {/* Right: Layered tactile photo collage with scroll parallax */}
          <div className="relative mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
            <motion.div
              style={{ y: mainPhotoY, rotate: mainPhotoRotate }}
              initial={{ opacity: 0, scale: 0.92, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              onClick={onOpenShowreel}
              onContextMenu={(e) => e.preventDefault()}
              data-protect-media="true"
              data-cursor="REEL"
              className="group relative aspect-[3/4] overflow-hidden rounded-[2rem] border-2 border-[#0D0B0A] bg-[#0D0B0A] shadow-editorial-lg"
            >
              <CrystalRevealImage
                src={config.heroImage}
                alt={`${config.brandName} featured visual`}
                loading="eager"
                lensRadius={170}
                restFilterClass="saturate-[0.28] contrast-[0.98] brightness-[0.86]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0B0A]/80 via-transparent to-transparent" />

              {/* Corner badge */}
              <div className="pointer-events-none absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full border border-[#F7F2EA]/25 bg-[#0D0B0A]/70 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F7F2EA] backdrop-blur-md">
                <Sparkles className="h-3 w-3 text-[#DE4A64]" />
                Hover to Reveal · 01
              </div>

              {/* Bottom caption + play reel pill */}
              <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#EFE6D8]/75">
                    Signature Grade
                  </p>
                  <p className="font-display text-xl font-bold tracking-tight text-[#F7F2EA]">
                    Watch Showreel
                  </p>
                </div>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#C22F4A] text-[#F7F2EA] shadow-rose-glow transition-transform duration-300 group-hover:scale-110">
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </span>
              </div>
            </motion.div>

            {/* Secondary floating street frame */}
            <motion.div
              style={{ y: secondaryPhotoY }}
              initial={{ opacity: 0, x: -24, y: 20 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.9, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
              onContextMenu={(e) => e.preventDefault()}
              data-protect-media="true"
              className="absolute -bottom-6 -left-6 hidden w-48 overflow-hidden rounded-2xl border-2 border-[#0D0B0A] bg-[#0D0B0A] p-1.5 shadow-brutal-rose sm:block lg:-left-12 lg:w-56"
            >
              <div className="relative aspect-[16/11] overflow-hidden rounded-xl">
                <img
                  src={config.heroSecondaryImage}
                  alt="Street photography highlight"
                  draggable={false}
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  onContextMenu={(e) => e.preventDefault()}
                  className="absolute inset-0 z-10"
                />
              </div>
              <div className="flex items-center justify-between px-2 pb-1 pt-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#EFE6D8]">
                <span>Archive · 02</span>
                <span className="text-[#DE4A64]">35mm Look</span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Infinite obsidian & rose ticker ribbon */}
      <div className="relative z-20 -rotate-[0.6deg] scale-[1.01] border-y-2 border-[#0D0B0A] bg-[#0D0B0A] py-4 text-[#EFE6D8] shadow-editorial">
        <div className="animate-marquee flex items-center gap-8">
          {tickerContent.map((item, idx) => (
            <div key={`${item}-${idx}`} className="flex shrink-0 items-center gap-8">
              <span className="font-display text-lg font-extrabold uppercase tracking-[0.06em] sm:text-2xl">
                {item}
              </span>
              <span className="text-lg text-[#C22F4A]">✦</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
