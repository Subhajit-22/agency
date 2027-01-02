import { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { GrainOverlay } from './components/GrainOverlay';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { WorksSection } from './components/WorksSection';
import { PricingSection } from './components/PricingSection';
import { ReviewsSection } from './components/ReviewsSection';
import { TrackingSection } from './components/TrackingSection';
import { Footer } from './components/Footer';
import { AdminVault } from './components/AdminVault';
import {
  subscribePricing,
  subscribeReviews,
  subscribeSiteConfig,
  subscribeWorks,
} from './lib/store';
import { isFirebaseConfigured } from './lib/firebase';
import { SEED_PRICING, SEED_REVIEWS, SEED_SITE_CONFIG, SEED_WORKS } from './data/seedData';
import type { PricingTier, ReviewItem, ServiceCategory, SiteConfig, WorkItem } from './types';

function isVaultPath(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/vault' || path === '/admin' || window.location.hash === '#/vault';
}

export function App() {
  const [config, setConfig] = useState<SiteConfig>(SEED_SITE_CONFIG);
  const [works, setWorks] = useState<WorkItem[]>(SEED_WORKS);
  const [pricing, setPricing] = useState<PricingTier[]>(SEED_PRICING);
  const [reviews, setReviews] = useState<ReviewItem[]>(isFirebaseConfigured ? [] : SEED_REVIEWS);

  const [showVault, setShowVault] = useState<boolean>(isVaultPath);
  const [activeSection, setActiveSection] = useState<'work' | 'pricing' | 'reviews' | 'tracking'>('work');
  const [preselectedService, setPreselectedService] = useState<ServiceCategory | null>(null);
  const [externalVideoTrigger, setExternalVideoTrigger] = useState<WorkItem | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3800);
  }, []);

  // Real-time public subscriptions (Firestore when configured, local fallback otherwise)
  useEffect(() => {
    const u1 = subscribeSiteConfig(setConfig);
    const u2 = subscribeWorks(false, setWorks);
    const u3 = subscribePricing(false, setPricing);
    const u4 = subscribeReviews(false, setReviews);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  // Dynamic page title sync
  useEffect(() => {
    document.title = `${config.brandName}${config.brandSuffix} — ${config.tagline}`;
  }, [config.brandName, config.brandSuffix, config.tagline]);

  // Global deterrent against right-click / drag-saving images
  useEffect(() => {
    const blockImgContext = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'IMG' || target.closest('[data-protect-media="true"]')) {
        e.preventDefault();
      }
    };
    const blockImgDrag = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'IMG') e.preventDefault();
    };
    document.addEventListener('contextmenu', blockImgContext);
    document.addEventListener('dragstart', blockImgDrag);
    return () => {
      document.removeEventListener('contextmenu', blockImgContext);
      document.removeEventListener('dragstart', blockImgDrag);
    };
  }, []);

  // Lenis buttery smooth scrolling on public site
  useEffect(() => {
    if (showVault) return;
    const lenis = new Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [showVault]);

  // Secret keyboard shortcut (Ctrl+Shift+A) & browser back/forward for hidden Vault
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openVault();
      }
    };
    const onPop = () => setShowVault(isVaultPath());
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  // Active section spy for floating nav pill
  useEffect(() => {
    if (showVault) return;
    const onScroll = () => {
      const y = window.scrollY + 260;
      const trk = document.getElementById('tracking');
      const rev = document.getElementById('reviews');
      const pri = document.getElementById('pricing');
      if (trk && y >= trk.offsetTop) setActiveSection('tracking');
      else if (rev && y >= rev.offsetTop) setActiveSection('reviews');
      else if (pri && y >= pri.offsetTop) setActiveSection('pricing');
      else setActiveSection('work');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [showVault]);

  // Smooth jump straight to #tracking if visitor opens a shared tracking link (?track=...)
  useEffect(() => {
    if (showVault) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('track')) {
      window.setTimeout(() => {
        document.getElementById('tracking')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 350);
    }
  }, [showVault]);

  const openVault = () => {
    if (window.location.pathname !== '/vault') {
      window.history.pushState({}, '', '/vault');
    }
    setShowVault(true);
    window.scrollTo({ top: 0 });
  };

  const closeVault = () => {
    window.history.pushState({}, '', '/');
    setShowVault(false);
    window.scrollTo({ top: 0 });
  };

  const scrollTo = (id: 'work' | 'pricing' | 'reviews' | 'tracking' | 'contact') => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBookService = (srv: ServiceCategory) => {
    setPreselectedService(srv);
    scrollTo('contact');
  };

  const handleOpenShowreel = () => {
    const firstVideo = works.find((w) => w.mediaType === 'video' && w.videoUrl);
    if (firstVideo) {
      setExternalVideoTrigger(firstVideo);
      scrollTo('work');
    } else {
      scrollTo('work');
    }
  };

  return (
    <div className="relative min-h-screen bg-[#EFE6D8] text-[#0D0B0A]">
      <GrainOverlay />
      {!showVault && <CustomCursor />}

      {showVault ? (
        <AdminVault
          config={config}
          pricing={pricing}
          onClose={closeVault}
          onNotify={notify}
        />
      ) : (
        <>
          <Navbar config={config} activeSection={activeSection} onNavigate={scrollTo} />
          <main>
            <HeroSection
              config={config}
              onExploreWork={() => scrollTo('work')}
              onViewPricing={() => scrollTo('pricing')}
              onOpenShowreel={handleOpenShowreel}
            />
            <WorksSection
              config={config}
              works={works}
              reviews={reviews}
              onBookService={handleBookService}
              externalVideoTrigger={externalVideoTrigger}
              onClearExternalVideo={() => setExternalVideoTrigger(null)}
            />
            <PricingSection
              config={config}
              tiers={pricing}
              preselectedService={preselectedService}
              onNotify={notify}
            />
            <ReviewsSection config={config} reviews={reviews} onNotify={notify} />
            <TrackingSection config={config} />
          </main>
          <Footer
            config={config}
            onNavigate={scrollTo}
            onSecretVaultTrigger={openVault}
          />
        </>
      )}

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className={`fixed bottom-6 right-6 z-[100] flex items-center gap-2.5 rounded-full border-2 px-5 py-3 text-xs font-semibold shadow-editorial-lg ${
              toast.type === 'error'
                ? 'border-[#DE4A64] bg-[#0D0B0A] text-[#F7F2EA]'
                : 'border-[#0D0B0A] bg-[#C22F4A] text-[#F7F2EA]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 text-[#DE4A64]" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
