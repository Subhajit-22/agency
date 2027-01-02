import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Film,
  MapPin,
  Play,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ALL_SERVICE_CATEGORIES,
  type ReviewItem,
  type ServiceCategory,
  type SiteConfig,
  type WorkItem,
} from '../types';
import { getEmbedVideoUrl, isDirectVideoFile } from '../lib/imageUtils';

/** Fisher-Yates shuffle returning a new array with zero duplicates */
function shuffleItems<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface WorksSectionProps {
  config: SiteConfig;
  works: WorkItem[];
  reviews: ReviewItem[];
  onBookService: (service: ServiceCategory) => void;
  externalVideoTrigger: WorkItem | null;
  onClearExternalVideo: () => void;
}

export function WorksSection({
  config,
  works,
  reviews,
  onBookService,
  externalVideoTrigger,
  onClearExternalVideo,
}: WorksSectionProps) {
  const liveRatingValue = useMemo(() => {
    if (!reviews || reviews.length === 0) return '5.0/5';
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return `${(sum / reviews.length).toFixed(1)}/5`;
  }, [reviews]);

  const liveStats = useMemo(
    () =>
      config.stats.map((s) =>
        /rating/i.test(s.label) ? { ...s, value: liveRatingValue } : s
      ),
    [config.stats, liveRatingValue]
  );
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | ServiceCategory>('ALL');
  const [lightboxWork, setLightboxWork] = useState<WorkItem | null>(null);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [showAllOverride, setShowAllOverride] = useState(false);

  const activeService = config.services[activeServiceIdx] || config.services[0];

  // Maintain a stable per-session random order so every unique photo appears once with zero repeats
  const shuffleOrderRef = useRef<Map<string, number>>(new Map());
  const uniqueRandomizedWorks = useMemo(() => {
    const seenUrls = new Set<string>();
    const deduped: WorkItem[] = [];
    for (const w of works) {
      const key = `${w.mediaType}:${w.imageUrl}`;
      if (w.mediaType === 'image' && seenUrls.has(w.imageUrl)) continue;
      if (seenUrls.has(key)) continue;
      seenUrls.add(w.imageUrl);
      seenUrls.add(key);
      deduped.push(w);
    }

    // Assign random rank once per id per visit so updates don't cause jarring re-shuffles
    const missing = deduped.filter((w) => !shuffleOrderRef.current.has(w.id));
    if (missing.length > 0) {
      const shuffled = shuffleItems(missing);
      shuffled.forEach((w) => {
        shuffleOrderRef.current.set(w.id, Math.random());
      });
    }

    return [...deduped].sort(
      (a, b) =>
        (shuffleOrderRef.current.get(a.id) ?? 0) - (shuffleOrderRef.current.get(b.id) ?? 0)
    );
  }, [works]);

  const visibleWorks = useMemo(() => {
    const filtered =
      selectedCategory === 'ALL'
        ? uniqueRandomizedWorks
        : uniqueRandomizedWorks.filter((w) => w.category === selectedCategory);
    if (showAllOverride || selectedCategory !== 'ALL') {
      return filtered;
    }
    return filtered.slice(0, Math.max(1, config.maxWorksDisplayed));
  }, [uniqueRandomizedWorks, selectedCategory, showAllOverride, config.maxWorksDisplayed]);

  const totalMatches = useMemo(
    () =>
      selectedCategory === 'ALL'
        ? uniqueRandomizedWorks.length
        : uniqueRandomizedWorks.filter((w) => w.category === selectedCategory).length,
    [uniqueRandomizedWorks, selectedCategory]
  );

  useEffect(() => {
    if (externalVideoTrigger) {
      setLightboxWork(externalVideoTrigger);
      onClearExternalVideo();
    }
  }, [externalVideoTrigger, onClearExternalVideo]);

  useEffect(() => {
    if (!lightboxWork) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxWork(null);
      if (e.key === 'ArrowRight') stepLightbox(1);
      if (e.key === 'ArrowLeft') stepLightbox(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Cycle continuously through ALL unique pictures & videos without stopping until closed
  const lightboxPool = uniqueRandomizedWorks.length > 0 ? uniqueRandomizedWorks : works;

  const stepLightbox = (delta: 1 | -1) => {
    if (!lightboxWork || lightboxPool.length === 0) return;
    setSlideDir(delta);
    const idx = lightboxPool.findIndex((w) => w.id === lightboxWork.id);
    const safeIdx = idx === -1 ? 0 : idx;
    const next = (safeIdx + delta + lightboxPool.length) % lightboxPool.length;
    setLightboxWork(lightboxPool[next]);
  };

  const lightboxIndex = lightboxWork
    ? Math.max(
        0,
        lightboxPool.findIndex((w) => w.id === lightboxWork.id)
      )
    : 0;

  const embedUrl = lightboxWork?.mediaType === 'video' ? getEmbedVideoUrl(lightboxWork.videoUrl) : null;

  return (
    <section id="work" className="relative scroll-mt-20 bg-[#EFE6D8] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* ─── 1A. AGENCY BRIEF MANIFESTO ─── */}
        <div className="grid grid-cols-1 gap-10 border-b border-[#0D0B0A]/15 pb-16 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C22F4A]">
              01 / The Agency &amp; Craft
            </p>
            <h2 className="font-display text-3xl font-extrabold leading-[1.02] tracking-[-0.035em] text-[#0D0B0A] sm:text-5xl">
              {config.aboutHeading}
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#231D1B]/85 sm:text-lg">
              {config.aboutBody}
            </p>
          </div>

          {/* Floating tactile stat blocks */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-5">
            {liveStats.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ delay: idx * 0.08, duration: 0.55 }}
                className={`rounded-2xl border-2 border-[#0D0B0A] p-5 transition-transform duration-300 hover:-translate-y-1 ${
                  idx === 1
                    ? 'bg-[#C22F4A] text-[#F7F2EA] shadow-brutal'
                    : idx === 2
                      ? 'bg-[#0D0B0A] text-[#EFE6D8] shadow-brutal-rose'
                      : 'bg-[#F7F2EA] text-[#0D0B0A] shadow-editorial'
                }`}
              >
                <p className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {stat.value}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] opacity-75">
                  {stat.label}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* ─── 1B. INTERACTIVE 6-SERVICE EXPLORER (Shiprocket-style interactivity) ─── */}
        <div className="py-16 sm:py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C22F4A]">
                What We Do · 06 Core Services
              </p>
              <h3 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.03em] text-[#0D0B0A] sm:text-4xl">
                Every frame. Every pixel.{' '}
                <span className="font-serif font-normal italic text-[#C22F4A]">One studio.</span>
              </h3>
            </div>
            <p className="max-w-xs font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B5E57]">
              Select a discipline to inspect deliverables &amp; turnaround
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left interactive selector list */}
            <div className="flex flex-col gap-2.5 lg:col-span-5">
              {config.services.map((srv, idx) => {
                const isActive = idx === activeServiceIdx;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => setActiveServiceIdx(idx)}
                    className={`group flex items-center justify-between rounded-2xl border-2 px-5 py-4 text-left transition-all duration-300 ${
                      isActive
                        ? 'translate-x-1 border-[#0D0B0A] bg-[#0D0B0A] text-[#F7F2EA] shadow-brutal-rose'
                        : 'border-[#0D0B0A]/12 bg-[#F7F2EA]/80 text-[#0D0B0A] hover:border-[#0D0B0A]/40 hover:bg-[#F7F2EA]'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`font-mono text-xs font-bold ${
                          isActive ? 'text-[#DE4A64]' : 'text-[#C22F4A]'
                        }`}
                      >
                        {srv.index}
                      </span>
                      <div>
                        <p className="font-display text-lg font-bold tracking-tight">{srv.title}</p>
                        <p
                          className={`font-mono text-[10px] uppercase tracking-[0.14em] ${
                            isActive ? 'text-[#EFE6D8]/65' : 'text-[#6B5E57]'
                          }`}
                        >
                          {srv.shortTag}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                        isActive
                          ? 'bg-[#C22F4A] text-[#F7F2EA]'
                          : 'bg-[#EFE6D8] text-[#0D0B0A] group-hover:bg-[#0D0B0A] group-hover:text-[#F7F2EA]'
                      }`}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right morphing preview showcase card */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeService.id}
                  initial={{ opacity: 0, y: 16, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.99 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="grid h-full grid-cols-1 overflow-hidden rounded-[2rem] border-2 border-[#0D0B0A] bg-[#0D0B0A] text-[#F7F2EA] shadow-editorial-lg sm:grid-cols-12"
                >
                  <div
                    data-protect-media="true"
                    onContextMenu={(e) => e.preventDefault()}
                    className="relative aspect-[4/3] overflow-hidden sm:col-span-5 sm:aspect-auto"
                  >
                    <img
                      src={activeService.sampleImage}
                      alt={activeService.title}
                      draggable={false}
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                    {/* Invisible shield blocks save-as / drag-saving */}
                    <div
                      aria-hidden="true"
                      onContextMenu={(e) => e.preventDefault()}
                      className="absolute inset-0 z-10"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0B0A]/65 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#0D0B0A]/40" />
                    <div className="pointer-events-none absolute bottom-4 left-4 z-20 rounded-xl border border-[#F7F2EA]/20 bg-[#0D0B0A]/75 px-3 py-2 backdrop-blur-md">
                      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#DE4A64]">
                        {activeService.metricLabel}
                      </p>
                      <p className="font-display text-xl font-extrabold text-[#F7F2EA]">
                        {activeService.metricValue}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-8">
                    <div>
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#C22F4A]/20 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#DE4A64]">
                          Service {activeService.index}
                        </span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#EFE6D8]/70">
                          {activeService.turnaround}
                        </span>
                      </div>

                      <h4 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                        {activeService.title}
                      </h4>
                      <p className="mt-3 text-sm leading-relaxed text-[#EFE6D8]/80 sm:text-base">
                        {activeService.description}
                      </p>

                      <ul className="mt-6 space-y-2.5">
                        {activeService.deliverables.map((del) => (
                          <li key={del} className="flex items-center gap-2.5 text-sm text-[#EFE6D8]/90">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C22F4A] text-[#F7F2EA]">
                              <Check className="h-3 w-3" />
                            </span>
                            {del}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#EFE6D8]/15 pt-5">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#EFE6D8]/55">
                          Starting From
                        </p>
                        <p className="font-display text-2xl font-extrabold text-[#EFE6D8]">
                          {activeService.startingPrice}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onBookService(activeService.title)}
                        className="inline-flex items-center gap-2 rounded-full bg-[#C22F4A] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA] shadow-rose-glow transition hover:-translate-y-0.5 hover:bg-[#DE4A64]"
                      >
                        Book {activeService.title}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* ─── 1C. FILTERABLE SELECTED WORKS PORTFOLIO ─── */}
        <div className="border-t border-[#0D0B0A]/15 pt-16 sm:pt-20">
          <div className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C22F4A]">
                Curated Archive · {totalMatches} Pieces
              </p>
              <h3 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] text-[#0D0B0A] sm:text-5xl">
                Selected{' '}
                <span className="font-serif font-normal italic text-[#C22F4A]">Works.</span>
              </h3>
            </div>

            {/* Category filter pills */}
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {(['ALL', ...ALL_SERVICE_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setShowAllOverride(false);
                    }}
                    className={`shrink-0 rounded-full border-2 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] transition-all ${
                      active
                        ? 'border-[#0D0B0A] bg-[#0D0B0A] text-[#F7F2EA] shadow-brutal-rose'
                        : 'border-[#0D0B0A]/15 bg-[#F7F2EA] text-[#0D0B0A]/80 hover:border-[#C22F4A] hover:text-[#C22F4A]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editorial Asymmetric Grid */}
          <motion.div
            layout
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {visibleWorks.map((work, idx) => {
                const isWide = work.featured && idx % 5 === 0 && selectedCategory === 'ALL';
                return (
                  <motion.article
                    key={work.id}
                    layout
                    initial={{ opacity: 0, y: 24, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    onClick={() => setLightboxWork(work)}
                    data-cursor={work.mediaType === 'video' ? 'PLAY' : 'VIEW'}
                    className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-[1.75rem] border-2 border-[#0D0B0A] bg-[#0D0B0A] text-[#F7F2EA] shadow-editorial transition-all duration-300 hover:-translate-y-1.5 hover:shadow-editorial-lg ${
                      isWide ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div
                      data-protect-media="true"
                      onContextMenu={(e) => e.preventDefault()}
                      className="relative h-[320px] w-full overflow-hidden sm:h-[360px] lg:h-[380px]"
                    >
                      <img
                        src={work.imageUrl}
                        alt={work.title}
                        loading="lazy"
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      {/* Transparent shield prevents right-click Save Image / drag download */}
                      <div
                        aria-hidden="true"
                        onContextMenu={(e) => e.preventDefault()}
                        className="absolute inset-0 z-10"
                      />
                      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#0D0B0A]/78 via-transparent to-transparent" />

                      {/* Category pill */}
                      <div className="pointer-events-none absolute left-4 top-4 z-20 flex items-center gap-2">
                        <span className="rounded-full border border-[#F7F2EA]/20 bg-[#0D0B0A]/70 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EFE6D8] backdrop-blur-md">
                          {work.category}
                        </span>
                        {work.mediaType === 'video' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#C22F4A] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F7F2EA]">
                            <Film className="h-3 w-3" /> FILM
                          </span>
                        )}
                      </div>

                      {work.mediaType === 'video' && (
                        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                          <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#F7F2EA]/60 bg-[#C22F4A]/90 text-[#F7F2EA] shadow-rose-glow transition-transform duration-300 group-hover:scale-110">
                            <Play className="ml-1 h-6 w-6 fill-current" />
                          </span>
                        </div>
                      )}

                      {/* Hover caption overlay */}
                      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 p-5 sm:p-6">
                        <div className="flex items-end justify-between gap-4">
                          <div>
                            <h4 className="font-display text-xl font-bold leading-tight tracking-tight text-[#F7F2EA] sm:text-2xl">
                              {work.title}
                            </h4>
                            <p className="mt-1 line-clamp-2 text-xs text-[#EFE6D8]/80 sm:text-sm">
                              {work.description}
                            </p>
                          </div>
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F7F2EA]/25 bg-[#F7F2EA]/10 text-[#F7F2EA] backdrop-blur transition-all group-hover:rotate-45 group-hover:border-[#C22F4A] group-hover:bg-[#C22F4A]">
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                        </div>
                        <div className="mt-3 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                          <span>{work.client}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-[#DE4A64]" />
                            {work.location}
                          </span>
                          <span>•</span>
                          <span>{work.year}</span>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>

          {/* Show More toggle if total exceeds admin display count */}
          {selectedCategory === 'ALL' && uniqueRandomizedWorks.length > config.maxWorksDisplayed && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={() => setShowAllOverride((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#0D0B0A] bg-[#F7F2EA] px-8 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0D0B0A] shadow-brutal transition hover:-translate-y-0.5 hover:bg-[#C22F4A] hover:text-[#F7F2EA]"
              >
                {showAllOverride
                  ? 'Show Featured Selection'
                  : `View Full Archive (${uniqueRandomizedWorks.length} Unique Works)`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ─── FULL-SCREEN CINEMA LIGHTBOX (loops seamlessly through ALL photos & videos until × is clicked) ─── */}
      <AnimatePresence>
        {lightboxWork && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-[#090807]/96 p-4 sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-[#EFE6D8]/20 bg-[#120F0E] text-[#F7F2EA] shadow-editorial-lg"
            >
              {/* Counter + Protected badge */}
              <div className="pointer-events-none absolute left-4 top-4 z-30 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE6D8]/20 bg-[#090807]/85 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EFE6D8]">
                  <ShieldCheck className="h-3 w-3 text-[#DE4A64]" />
                  {lightboxWork.mediaType === 'video' ? 'Video Stream' : 'Original HD'}
                </span>
                <span className="rounded-full border border-[#DE4A64]/40 bg-[#C22F4A]/90 px-3 py-1.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#F7F2EA]">
                  {String(lightboxIndex + 1).padStart(2, '0')} /{' '}
                  {String(lightboxPool.length).padStart(2, '0')}
                </span>
              </div>

              {/* Close button (only exit control besides Escape) */}
              <button
                type="button"
                onClick={() => setLightboxWork(null)}
                aria-label="Close lightbox"
                className="absolute right-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-[#EFE6D8]/25 bg-[#0D0B0A]/90 text-[#F7F2EA] transition hover:scale-105 hover:bg-[#C22F4A]"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="relative flex h-[62vh] min-h-[280px] w-full items-center justify-center overflow-hidden bg-[#090807] sm:h-[66vh] sm:min-h-[420px]">
                <AnimatePresence mode="wait" custom={slideDir}>
                  <motion.div
                    key={lightboxWork.id}
                    custom={slideDir}
                    initial={{ opacity: 0, x: slideDir * 64, scale: 0.97 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -slideDir * 64, scale: 0.97 }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    className="flex h-full w-full items-center justify-center"
                  >
                    {lightboxWork.mediaType === 'video' && lightboxWork.videoUrl ? (
                      isDirectVideoFile(lightboxWork.videoUrl) ? (
                        <video
                          src={lightboxWork.videoUrl}
                          controls
                          autoPlay
                          className="max-h-full w-full object-contain"
                        />
                      ) : embedUrl ? (
                        <iframe
                          src={embedUrl}
                          title={lightboxWork.title}
                          allow="autoplay; fullscreen"
                          className="aspect-video max-h-full w-full max-w-[92%] border-0 rounded-xl"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-4 p-8 text-center">
                          <img
                            src={lightboxWork.imageUrl}
                            alt={lightboxWork.title}
                            draggable={false}
                            className="max-h-[45vh] rounded-xl object-contain"
                          />
                          {/^https?:\/\//i.test(lightboxWork.videoUrl) && (
                            <a
                              href={lightboxWork.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-full bg-[#C22F4A] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA]"
                            >
                              Open Video Link <ArrowUpRight className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      )
                    ) : (
                      <div
                        data-protect-media="true"
                        onContextMenu={(e) => e.preventDefault()}
                        className="relative flex h-full w-full items-center justify-center select-none px-14 py-2 sm:px-20"
                      >
                        <img
                          src={lightboxWork.imageUrl}
                          alt={lightboxWork.title}
                          draggable={false}
                          className="max-h-full max-w-full rounded-xl object-contain"
                        />
                        {/* Invisible shield deters right-click save / drag-out downloads */}
                        <div
                          aria-hidden="true"
                          onContextMenu={(e) => e.preventDefault()}
                          className="absolute inset-0 z-10"
                        />
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Prev / Next arrows sit strictly ABOVE protective shield (z-30) */}
                {lightboxPool.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        stepLightbox(-1);
                      }}
                      aria-label="Previous work"
                      className="absolute left-3 top-1/2 z-30 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#EFE6D8]/25 bg-[#0D0B0A]/85 text-[#F7F2EA] shadow-editorial transition hover:scale-110 hover:border-[#DE4A64] hover:bg-[#C22F4A] sm:left-4"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        stepLightbox(1);
                      }}
                      aria-label="Next work"
                      className="absolute right-3 top-1/2 z-30 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#EFE6D8]/25 bg-[#0D0B0A]/85 text-[#F7F2EA] shadow-editorial transition hover:scale-110 hover:border-[#DE4A64] hover:bg-[#C22F4A] sm:right-4"
                    >
                      <ArrowRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EFE6D8]/12 p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`cap-${lightboxWork.id}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="min-w-0 flex-1"
                  >
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#DE4A64]">
                      {lightboxWork.category} · {lightboxWork.location} · {lightboxWork.year}
                    </span>
                    <h4 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
                      {lightboxWork.title}
                    </h4>
                    <p className="mt-1 max-w-2xl text-sm text-[#EFE6D8]/75">
                      {lightboxWork.description}
                    </p>
                  </motion.div>
                </AnimatePresence>
                <button
                  type="button"
                  onClick={() => {
                    const cat = lightboxWork.category;
                    setLightboxWork(null);
                    onBookService(cat);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#C22F4A] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA] transition hover:bg-[#DE4A64]"
                >
                  Book Similar Project <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
