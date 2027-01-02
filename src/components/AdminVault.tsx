import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Copy,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  PackageCheck,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  auth,
  DEFAULT_ADMIN_EMAILS,
  googleProvider,
  isAuthorizedAdminEmail,
  isFirebaseConfigured,
} from '../lib/firebase';
import {
  removeInquiry,
  removePricingTier,
  removeReview,
  removeTrackingItem,
  removeWork,
  resetLocalDemoData,
  savePricingTier,
  saveSiteConfig,
  saveTrackingItem,
  saveWork,
  seedFirestoreFromCurrentData,
  subscribeAllTracking,
  subscribeInquiries,
  subscribeReviews,
  subscribeWorks,
  updateInquiryStatus,
  updateReview,
} from '../lib/store';
import { compressImageFile } from '../lib/imageUtils';
import { formatPriceDisplay } from '../lib/priceUtils';
import {
  ALL_SERVICE_CATEGORIES,
  TRACKING_STAGES,
  type InquiryItem,
  type PricingTier,
  type ReviewItem,
  type ServiceCategory,
  type ServiceItem,
  type SiteConfig,
  type TrackingItem,
  type WorkItem,
} from '../types';

interface AdminVaultProps {
  config: SiteConfig;
  pricing: PricingTier[];
  onClose: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

type AdminTab = 'brand' | 'works' | 'pricing' | 'contact' | 'reviews' | 'inquiries' | 'tracking' | 'team';

const STAGE_PROGRESS = [10, 25, 45, 70, 88, 100];

function generateTrackingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(8);
  crypto.getRandomValues(buf);
  const seg1 = Array.from(buf.slice(0, 4), (b) => chars[b % chars.length]).join('');
  const seg2 = Array.from(buf.slice(4, 8), (b) => chars[b % chars.length]).join('');
  return `VYS-${seg1}-${seg2}`;
}

const EMPTY_WORK: Omit<WorkItem, 'id'> = {
  title: '',
  category: 'Photography',
  description: '',
  imageUrl: '/media/crimson-daisy.webp',
  videoUrl: '',
  mediaType: 'image',
  aspect: 'landscape',
  year: new Date().getFullYear().toString(),
  client: '',
  location: 'Kolkata',
  featured: false,
  visible: true,
  order: 99,
};

const EMPTY_TIER: Omit<PricingTier, 'id'> = {
  name: '',
  tagline: '',
  price: 9999,
  unit: 'per project',
  serviceCategory: 'Photography',
  features: ['Deliverable 1', 'Deliverable 2'],
  highlighted: false,
  visible: true,
  order: 10,
};

export function AdminVault({ config, pricing, onClose, onNotify }: AdminVaultProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(!isFirebaseConfigured);
  const [sandboxUnlocked, setSandboxUnlocked] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('brand');

  const [draftConfig, setDraftConfig] = useState<SiteConfig>(config);
  const [adminWorks, setAdminWorks] = useState<WorkItem[]>([]);
  const [adminReviews, setAdminReviews] = useState<ReviewItem[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [trackingItems, setTrackingItems] = useState<TrackingItem[]>([]);

  const [showTrackModal, setShowTrackModal] = useState(false);
  const [trackDraft, setTrackDraft] = useState<Omit<TrackingItem, 'createdAt' | 'updatedAt'>>({
    trackingCode: '',
    clientName: '',
    projectTitle: '',
    service: 'Photography',
    stageIndex: 0,
    progress: 10,
    eta: '',
    assignedLead: '',
    latestNote: 'Project booked and brief received.',
    deliveryUrl: '',
    updates: [],
  });
  const [quickNoteMap, setQuickNoteMap] = useState<Record<string, string>>({});

  const [editingWork, setEditingWork] = useState<WorkItem | null>(null);
  const [workForm, setWorkForm] = useState<Omit<WorkItem, 'id'>>(EMPTY_WORK);
  const [showWorkModal, setShowWorkModal] = useState(false);

  const [editingTier, setEditingTier] = useState<PricingTier | null>(null);
  const [tierForm, setTierForm] = useState<Omit<PricingTier, 'id'>>(EMPTY_TIER);
  const [tierFeaturesText, setTierFeaturesText] = useState('');
  const [showTierModal, setShowTierModal] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !isAuthorizedAdminEmail(nextUser.email)) {
        await signOut(auth!);
        setUser(null);
        setAuthError(
          `Access denied for ${nextUser.email}. Only the 5 authorized Gmail accounts may enter.`
        );
      } else {
        setUser(nextUser);
        setAuthError('');
      }
      setAuthChecked(true);
    });
    return () => unsub();
  }, []);

  const isAuthenticated = isFirebaseConfigured
    ? Boolean(user && isAuthorizedAdminEmail(user.email))
    : sandboxUnlocked;

  useEffect(() => {
    if (!isAuthenticated) return;
    const u1 = subscribeWorks(true, setAdminWorks);
    const u2 = subscribeReviews(true, setAdminReviews);
    const u3 = subscribeInquiries(setInquiries);
    const u4 = subscribeAllTracking(setTrackingItems);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [isAuthenticated]);

  const handleGoogleLogin = async () => {
    if (!auth || !googleProvider) return;
    setAuthError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedAdminEmail(result.user.email)) {
        await signOut(auth);
        setAuthError(
          `Access denied for ${result.user.email}. This Gmail is not in the 5-admin whitelist.`
        );
        return;
      }
      onNotify(`Welcome back, ${result.user.displayName || result.user.email}!`, 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      setAuthError(message);
    }
  };

  const handleSignOut = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    setSandboxUnlocked(false);
    onNotify('Signed out of Studio Vault.', 'success');
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      // Strip allowedAdminEmails before saving publicly readable siteConfig doc
      const safeConfig: SiteConfig = {
        ...draftConfig,
        allowedAdminEmails: [],
        maxWorksDisplayed: Math.max(1, Math.min(50, Number(draftConfig.maxWorksDisplayed) || 12)),
      };
      await saveSiteConfig(safeConfig);
      onNotify('Live site settings saved!', 'success');
    } catch (err) {
      console.error(err);
      onNotify('Failed to save settings. Check Firestore rules.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (
    file: File | undefined,
    onDone: (compressedDataUrl: string) => void
  ) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await compressImageFile(file, 1400, 0.78);
      onDone(url);
      onNotify('Image compressed & ready to save.', 'success');
    } catch (err) {
      console.error(err);
      onNotify('Could not process that image file.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const openNewWork = () => {
    setEditingWork(null);
    setWorkForm({ ...EMPTY_WORK, order: adminWorks.length + 1 });
    setShowWorkModal(true);
  };

  const openEditWork = (work: WorkItem) => {
    const { id: _id, ...rest } = work;
    setEditingWork(work);
    setWorkForm(rest);
    setShowWorkModal(true);
  };

  const handleSaveWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workForm.title.trim()) {
      onNotify('Please give this work a title.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveWork(workForm, editingWork?.id);
      setShowWorkModal(false);
      onNotify(editingWork ? 'Work updated.' : 'New work published!', 'success');
    } catch (err) {
      console.error(err);
      onNotify('Could not save work item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openNewTier = () => {
    setEditingTier(null);
    setTierForm({ ...EMPTY_TIER, order: pricing.length + 1 });
    setTierFeaturesText(EMPTY_TIER.features.join('\n'));
    setShowTierModal(true);
  };

  const openEditTier = (tier: PricingTier) => {
    const { id: _id, ...rest } = tier;
    setEditingTier(tier);
    setTierForm(rest);
    setTierFeaturesText(tier.features.join('\n'));
    setShowTierModal(true);
  };

  const handleSaveTier = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const features = tierFeaturesText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      await savePricingTier({ ...tierForm, features }, editingTier?.id);
      setShowTierModal(false);
      onNotify(editingTier ? 'Package updated.' : 'New package created!', 'success');
    } catch (err) {
      console.error(err);
      onNotify('Could not save pricing package.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedFirestore = async () => {
    if (!isFirebaseConfigured) {
      resetLocalDemoData();
      onNotify('Local preview data reset to starter defaults.', 'success');
      return;
    }
    setSaving(true);
    try {
      await seedFirestoreFromCurrentData();
      onNotify('Starter works, pricing & reviews seeded into Firestore!', 'success');
    } catch (err) {
      console.error('Seed error:', err);
      const detail = err instanceof Error ? err.message : 'Unknown error';
      onNotify(`Seeding failed: ${detail}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0D0B0A] text-[#EFE6D8]">
        <div className="font-mono text-xs uppercase tracking-[0.2em]">Verifying Vault Access...</div>
      </div>
    );
  }

  /* ────────────────── GATEWAY LOGIN SCREEN ────────────────── */
  if (!isAuthenticated) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0D0B0A] p-4 text-[#EFE6D8]">
        <div className="bg-editorial-grid-dark pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#C22F4A]/20 blur-[130px]" />

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="relative w-full max-w-md rounded-[2rem] border-2 border-[#EFE6D8]/15 bg-[#161211]/95 p-8 shadow-editorial-lg backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={onClose}
            className="mb-6 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#EFE6D8]/60 transition hover:text-[#DE4A64]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Site
          </button>

          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C22F4A] text-[#F7F2EA] shadow-rose-glow">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#DE4A64]">
                Restricted · 5 Gmail Slots
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-tight">
                {config.brandName} Studio Vault
              </h1>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#EFE6D8]/75">
            Master content control for the studio team. Sign in with one of the{' '}
            <strong className="text-[#F7F2EA]">5 authorized Gmail addresses</strong> to edit works,
            copy, pricing, contacts, and reviews.
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-[#DE4A64]/60 bg-[#C22F4A]/18 p-3.5 text-xs text-[#F7F2EA]">
              {authError}
            </div>
          )}

          {isFirebaseConfigured ? (
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="mt-6 flex w-full items-center justify-center gap-3 rounded-full bg-[#EFE6D8] px-6 py-4 text-xs font-bold uppercase tracking-[0.14em] text-[#0D0B0A] transition hover:-translate-y-0.5 hover:bg-[#C22F4A] hover:text-[#F7F2EA]"
            >
              <ShieldCheck className="h-4 w-4" />
              Continue with Authorized Gmail
            </button>
          ) : (
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] p-4 text-xs leading-relaxed text-[#EFE6D8]/75">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#DE4A64]">
                  Firebase Env Not Connected Yet
                </p>
                <p className="mt-1.5">
                  Add your Firebase keys to <code className="text-[#F7F2EA]">.env</code> (or Vercel
                  Environment Variables) to enable live 5-Gmail Google Sign-In. Meanwhile, you can
                  preview the full Admin Vault locally right now.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSandboxUnlocked(true);
                  onNotify('Opened Vault in Local Preview Mode.', 'success');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C22F4A] px-6 py-4 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA] shadow-rose-glow transition hover:bg-[#DE4A64]"
              >
                <LayoutDashboard className="h-4 w-4" />
                Enter Vault Preview (Local Mode)
              </button>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  /* ────────────────── MASTER CMS DASHBOARD ────────────────── */
  const TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'brand', label: 'Brand & Copy', icon: Sparkles },
    { id: 'works', label: 'Works Gallery', icon: ImageIcon, badge: adminWorks.length },
    { id: 'pricing', label: 'Pricing Tiers', icon: Tag, badge: pricing.length },
    { id: 'contact', label: 'Contact & Services', icon: Mail },
    {
      id: 'reviews',
      label: 'Reviews',
      icon: MessageSquare,
      badge: adminReviews.filter((r) => !r.approved).length || adminReviews.length,
    },
    {
      id: 'inquiries',
      label: 'Inquiries',
      icon: Inbox,
      badge: inquiries.filter((i) => i.status === 'new').length || undefined,
    },
    { id: 'tracking', label: 'Tracking', icon: PackageCheck, badge: trackingItems.length || undefined },
    { id: 'team', label: 'Access & DB', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[#0D0B0A] text-[#EFE6D8]">
      {/* Top Vault Header */}
      <header className="sticky top-0 z-30 border-b border-[#EFE6D8]/12 bg-[#0D0B0A]/92 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE6D8]/20 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8] transition hover:border-[#C22F4A] hover:text-[#DE4A64]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Live Site
            </button>
            <div>
              <p className="font-display text-lg font-extrabold tracking-tight">
                {config.brandName} Master Vault
              </p>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#DE4A64]">
                {isFirebaseConfigured
                  ? `Connected · ${user?.email}`
                  : 'Local Preview Mode (Changes saved in browser)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(activeTab === 'brand' || activeTab === 'contact') && (
              <button
                type="button"
                onClick={handleSaveConfig}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C22F4A] px-5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#F7F2EA] shadow-rose-glow transition hover:bg-[#DE4A64] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE6D8]/20 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#EFE6D8]/80 transition hover:bg-[#231D1B]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="no-scrollbar mx-auto mt-3 flex max-w-7xl gap-1.5 overflow-x-auto pb-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#EFE6D8] text-[#0D0B0A]'
                    : 'bg-[#161211] text-[#EFE6D8]/75 hover:bg-[#231D1B] hover:text-[#F7F2EA]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
                {typeof t.badge === 'number' && t.badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                      active ? 'bg-[#C22F4A] text-[#F7F2EA]' : 'bg-[#C22F4A]/30 text-[#DE4A64]'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
        {/* ─── TAB 1: BRAND & COPY ─── */}
        {activeTab === 'brand' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 rounded-3xl border border-[#EFE6D8]/12 bg-[#161211] p-6 lg:col-span-7">
              <h2 className="font-display text-xl font-bold">Hero &amp; Agency Copy</h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block sm:col-span-2">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                    Agency Name
                  </span>
                  <input
                    value={draftConfig.brandName}
                    onChange={(e) => setDraftConfig({ ...draftConfig, brandName: e.target.value })}
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                    Mark / Suffix
                  </span>
                  <input
                    value={draftConfig.brandSuffix}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, brandSuffix: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                  Hero Eyebrow Label
                </span>
                <input
                  value={draftConfig.heroEyebrow}
                  onChange={(e) => setDraftConfig({ ...draftConfig, heroEyebrow: e.target.value })}
                  className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                    Headline Line 1
                  </span>
                  <input
                    value={draftConfig.heroHeadlineLine1}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, heroHeadlineLine1: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                    Headline Line 2
                  </span>
                  <input
                    value={draftConfig.heroHeadlineLine2}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, heroHeadlineLine2: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#DE4A64]">
                    Rose Italic Accent
                  </span>
                  <input
                    value={draftConfig.heroHeadlineAccent}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, heroHeadlineAccent: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#C22F4A]/50 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#DE4A64]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                  Hero Subheadline
                </span>
                <textarea
                  rows={2}
                  value={draftConfig.heroSubheadline}
                  onChange={(e) =>
                    setDraftConfig({ ...draftConfig, heroSubheadline: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                  Agency About Heading
                </span>
                <input
                  value={draftConfig.aboutHeading}
                  onChange={(e) => setDraftConfig({ ...draftConfig, aboutHeading: e.target.value })}
                  className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                  Agency Description
                </span>
                <textarea
                  rows={4}
                  value={draftConfig.aboutBody}
                  onChange={(e) => setDraftConfig({ ...draftConfig, aboutBody: e.target.value })}
                  className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                />
              </label>
            </div>

            <div className="space-y-5 lg:col-span-5">
              {/* Display Controls */}
              <div className="rounded-3xl border border-[#C22F4A]/40 bg-[#161211] p-6">
                <h3 className="font-display text-lg font-bold text-[#F7F2EA]">
                  Gallery Display Controls
                </h3>
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/65">
                      Images Shown Initially on Homepage
                    </span>
                    <span className="rounded-full bg-[#C22F4A] px-3 py-0.5 font-mono text-sm font-bold text-[#F7F2EA]">
                      {draftConfig.maxWorksDisplayed}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={30}
                    value={draftConfig.maxWorksDisplayed}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        maxWorksDisplayed: Number(e.target.value),
                      })
                    }
                    className="mt-3 w-full accent-[#C22F4A]"
                  />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                      Currency Symbol
                    </span>
                    <input
                      value={draftConfig.currencySymbol}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, currencySymbol: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-sm outline-none focus:border-[#C22F4A]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2.5 text-xs">
                    <input
                      type="checkbox"
                      checked={draftConfig.autoPublishReviews}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, autoPublishReviews: e.target.checked })
                      }
                      className="accent-[#C22F4A]"
                    />
                    <span>Auto-publish reviews</span>
                  </label>
                </div>
              </div>

              {/* Hero Images */}
              <div className="rounded-3xl border border-[#EFE6D8]/12 bg-[#161211] p-6">
                <h3 className="font-display text-lg font-bold">Featured Hero Frames</h3>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <img
                      src={draftConfig.heroImage}
                      alt="Main hero"
                      className="aspect-[3/4] w-full rounded-xl object-cover"
                    />
                    <label className="mt-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#EFE6D8]/20 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] hover:border-[#C22F4A]">
                      <Upload className="h-3 w-3" /> Main Frame
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(e.target.files?.[0], (url) =>
                            setDraftConfig((c) => ({ ...c, heroImage: url }))
                          )
                        }
                      />
                    </label>
                  </div>
                  <div>
                    <img
                      src={draftConfig.heroSecondaryImage}
                      alt="Secondary hero"
                      className="aspect-[3/4] w-full rounded-xl object-cover"
                    />
                    <label className="mt-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#EFE6D8]/20 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] hover:border-[#C22F4A]">
                      <Upload className="h-3 w-3" /> Sub Frame
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(e.target.files?.[0], (url) =>
                            setDraftConfig((c) => ({ ...c, heroSecondaryImage: url }))
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Ticker Words */}
              <div className="rounded-3xl border border-[#EFE6D8]/12 bg-[#161211] p-6">
                <h3 className="font-display text-lg font-bold">Ticker Ribbon Items</h3>
                <p className="mt-1 text-xs text-[#EFE6D8]/55">Comma-separated words</p>
                <textarea
                  rows={2}
                  value={draftConfig.tickerItems.join(', ')}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      tickerItems: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs outline-none focus:border-[#C22F4A]"
                />
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 2: WORKS GALLERY ─── */}
        {activeTab === 'works' && (
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold">Portfolio Works</h2>
                <p className="text-sm text-[#EFE6D8]/65">
                  Add photos or video links, reorder items, toggle visibility, or star featured
                  frames. Homepage initially shows{' '}
                  <strong className="text-[#DE4A64]">{config.maxWorksDisplayed}</strong> items.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewWork}
                className="inline-flex items-center gap-2 rounded-full bg-[#C22F4A] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA] shadow-rose-glow hover:bg-[#DE4A64]"
              >
                <Plus className="h-4 w-4" /> Add Work
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {adminWorks.map((w) => (
                <div
                  key={w.id}
                  className={`flex flex-col overflow-hidden rounded-2xl border bg-[#161211] ${
                    w.visible ? 'border-[#EFE6D8]/15' : 'border-dashed border-[#DE4A64]/40 opacity-65'
                  }`}
                >
                  <div className="relative aspect-[16/10] bg-[#0D0B0A]">
                    <img src={w.imageUrl} alt={w.title} className="h-full w-full object-cover" />
                    <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                      <span className="rounded-full bg-[#0D0B0A]/80 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em]">
                        #{w.order} · {w.category}
                      </span>
                      {w.mediaType === 'video' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#C22F4A] px-2 py-0.5 font-mono text-[9px] font-bold">
                          <Film className="h-2.5 w-2.5" /> VIDEO
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="font-display text-base font-bold">{w.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-[#EFE6D8]/60">{w.description}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EFE6D8]/10 pt-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          title="Toggle Visible"
                          onClick={async () => {
                            const { id: _id, ...rest } = w;
                            await saveWork({ ...rest, visible: !w.visible }, w.id);
                            onNotify(w.visible ? 'Hidden from public.' : 'Made visible.', 'success');
                          }}
                          className={`rounded-lg border p-1.5 text-xs ${
                            w.visible
                              ? 'border-[#EFE6D8]/20 text-[#EFE6D8]'
                              : 'border-[#DE4A64] text-[#DE4A64]'
                          }`}
                        >
                          {w.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          title="Toggle Featured"
                          onClick={async () => {
                            const { id: _id, ...rest } = w;
                            await saveWork({ ...rest, featured: !w.featured }, w.id);
                          }}
                          className={`rounded-lg border p-1.5 text-xs ${
                            w.featured
                              ? 'border-[#DE4A64] bg-[#C22F4A]/25 text-[#DE4A64]'
                              : 'border-[#EFE6D8]/20 text-[#EFE6D8]/50'
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditWork(w)}
                          className="rounded-lg bg-[#EFE6D8] px-3 py-1.5 text-xs font-bold text-[#0D0B0A] hover:bg-[#C22F4A] hover:text-[#F7F2EA]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await removeWork(w.id);
                            onNotify('Work deleted.', 'success');
                          }}
                          className="rounded-lg border border-[#EFE6D8]/20 p-1.5 text-[#DE4A64] hover:bg-[#C22F4A]/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── TAB 3: PRICING TIERS ─── */}
        {activeTab === 'pricing' && (
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold">Pricing Packages</h2>
                <p className="text-sm text-[#EFE6D8]/65">
                  Update rates, deliverables, or add seasonal packages instantly.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewTier}
                className="inline-flex items-center gap-2 rounded-full bg-[#C22F4A] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA]"
              >
                <Plus className="h-4 w-4" /> New Package
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {pricing.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-3xl border p-6 ${
                    t.highlighted
                      ? 'border-[#C22F4A] bg-[#C22F4A]/15'
                      : 'border-[#EFE6D8]/15 bg-[#161211]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#DE4A64]">
                        #{t.order} · {t.serviceCategory}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold">{t.name}</h3>
                      <p className="mt-1 text-xs text-[#EFE6D8]/65">{t.tagline}</p>
                    </div>
                    <p className="font-display text-2xl font-extrabold">
                      {formatPriceDisplay(t.price, config.currencySymbol)}
                    </p>
                  </div>
                  <ul className="mt-4 space-y-1 text-xs text-[#EFE6D8]/80">
                    {t.features.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                  <div className="mt-5 flex items-center justify-between border-t border-[#EFE6D8]/10 pt-3">
                    <span className="font-mono text-[10px] uppercase text-[#EFE6D8]/55">
                      {t.visible ? 'Visible' : 'Hidden'} {t.highlighted ? '· Highlighted' : ''}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditTier(t)}
                        className="rounded-lg bg-[#EFE6D8] px-3 py-1.5 text-xs font-bold text-[#0D0B0A]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await removePricingTier(t.id);
                          onNotify('Package removed.', 'success');
                        }}
                        className="rounded-lg border border-[#EFE6D8]/20 p-1.5 text-[#DE4A64]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── TAB 4: CONTACT & SERVICES ─── */}
        {activeTab === 'contact' && (
          <div className="space-y-6">
            <div className="rounded-3xl border border-[#EFE6D8]/12 bg-[#161211] p-6">
              <h2 className="font-display text-xl font-bold">Contact Details</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(
                  [
                    ['email', 'Studio Email'],
                    ['phone', 'Phone Number'],
                    ['whatsapp', 'WhatsApp Number'],
                    ['instagram', 'Instagram Handle'],
                    ['location', 'City / Location'],
                    ['availability', 'Availability Status'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block">
                    <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                      {label}
                    </span>
                    <input
                      value={draftConfig.contact[key]}
                      onChange={(e) =>
                        setDraftConfig({
                          ...draftConfig,
                          contact: { ...draftConfig.contact, [key]: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                    />
                  </label>
                ))}
              </div>
              <label className="mt-4 block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                  All Contact Numbers (one per line, include +91)
                </span>
                <textarea
                  rows={4}
                  value={(draftConfig.contact.phones || [draftConfig.contact.phone]).join('\n')}
                  onChange={(e) => {
                    const list = e.target.value
                      .split('\n')
                      .map((p) => p.trim())
                      .filter(Boolean);
                    setDraftConfig({
                      ...draftConfig,
                      contact: {
                        ...draftConfig.contact,
                        phones: list,
                        phone: list[0] || draftConfig.contact.phone,
                      },
                    });
                  }}
                  className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#C22F4A]"
                />
              </label>
              <label className="mt-4 block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/60">
                  Booking Response Note
                </span>
                <input
                  value={draftConfig.contact.bookingNote}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      contact: { ...draftConfig.contact, bookingNote: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3.5 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                />
              </label>
            </div>

            <div className="rounded-3xl border border-[#EFE6D8]/12 bg-[#161211] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold">
                    Services Editor (Auto-syncs Custom Bundle Pricing)
                  </h2>
                  <p className="mt-0.5 text-xs text-[#EFE6D8]/60">
                    Any service added, renamed, or repriced here updates the Bundle Estimator live after saving.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextNum = draftConfig.services.length + 1;
                    const newSrv: ServiceItem = {
                      id: `srv-${Date.now()}`,
                      index: String(nextNum).padStart(2, '0'),
                      title: 'New Service' as ServiceCategory,
                      shortTag: 'CUSTOM SERVICE',
                      description: 'Describe what this service delivers.',
                      deliverables: ['Deliverable 1', 'Deliverable 2'],
                      turnaround: '3–5 Days',
                      startingPrice: '₹5,000',
                      sampleImage: '/media/crimson-daisy.webp',
                      metricLabel: 'Turnaround',
                      metricValue: 'Fast',
                    };
                    setDraftConfig({
                      ...draftConfig,
                      services: [...draftConfig.services, newSrv],
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C22F4A] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#F7F2EA] hover:bg-[#DE4A64]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Service
                </button>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {draftConfig.services.map((srv, idx) => (
                  <div
                    key={srv.id}
                    className="space-y-3 rounded-2xl border border-[#EFE6D8]/12 bg-[#0D0B0A] p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#DE4A64]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <input
                        value={srv.title}
                        onChange={(e) => {
                          const services = [...draftConfig.services];
                          services[idx] = { ...srv, title: e.target.value as ServiceCategory };
                          setDraftConfig({ ...draftConfig, services });
                        }}
                        placeholder="Service name"
                        className="min-w-0 flex-1 rounded-lg border border-[#EFE6D8]/15 bg-[#161211] px-2.5 py-1.5 font-display text-sm font-bold text-[#F7F2EA] outline-none focus:border-[#C22F4A]"
                      />
                      <input
                        value={srv.startingPrice}
                        onChange={(e) => {
                          const services = [...draftConfig.services];
                          services[idx] = { ...srv, startingPrice: e.target.value };
                          setDraftConfig({ ...draftConfig, services });
                        }}
                        placeholder="₹5,000"
                        className="w-24 rounded-lg border border-[#EFE6D8]/20 bg-[#161211] px-2.5 py-1.5 text-right font-mono text-xs text-[#DE4A64]"
                      />
                      {draftConfig.services.length > 1 && (
                        <button
                          type="button"
                          title="Remove service"
                          onClick={() => {
                            const next = draftConfig.services
                              .filter((_, i) => i !== idx)
                              .map((s, i) => ({ ...s, index: String(i + 1).padStart(2, '0') }));
                            setDraftConfig({ ...draftConfig, services: next });
                          }}
                          className="rounded-lg border border-[#EFE6D8]/15 p-1.5 text-[#DE4A64] hover:bg-[#C22F4A]/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      value={srv.description}
                      onChange={(e) => {
                        const services = [...draftConfig.services];
                        services[idx] = { ...srv, description: e.target.value };
                        setDraftConfig({ ...draftConfig, services });
                      }}
                      className="w-full rounded-lg border border-[#EFE6D8]/15 bg-[#161211] px-3 py-2 text-xs outline-none focus:border-[#C22F4A]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder="Turnaround"
                        value={srv.turnaround}
                        onChange={(e) => {
                          const services = [...draftConfig.services];
                          services[idx] = { ...srv, turnaround: e.target.value };
                          setDraftConfig({ ...draftConfig, services });
                        }}
                        className="rounded-lg border border-[#EFE6D8]/15 bg-[#161211] px-2.5 py-1.5 text-xs"
                      />
                      <input
                        placeholder="Metric value"
                        value={srv.metricValue}
                        onChange={(e) => {
                          const services = [...draftConfig.services];
                          services[idx] = { ...srv, metricValue: e.target.value };
                          setDraftConfig({ ...draftConfig, services });
                        }}
                        className="rounded-lg border border-[#EFE6D8]/15 bg-[#161211] px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 5: REVIEWS MODERATION ─── */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-extrabold">Public Reviews Moderation</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {adminReviews.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-2xl border p-5 ${
                    r.approved
                      ? 'border-[#EFE6D8]/15 bg-[#161211]'
                      : 'border-[#DE4A64] bg-[#C22F4A]/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-bold">
                        {r.authorName}{' '}
                        <span className="font-mono text-xs text-[#DE4A64]">· {r.rating}★</span>
                      </p>
                      <p className="text-xs text-[#EFE6D8]/55">
                        {r.role || 'Client'} · {r.service}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#0D0B0A] px-2.5 py-1 font-mono text-[9px] uppercase text-[#EFE6D8]/75">
                      {r.approved ? 'Live' : 'Pending'}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[#EFE6D8]/85">&ldquo;{r.comment}&rdquo;</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EFE6D8]/10 pt-3">
                    <button
                      type="button"
                      onClick={() => updateReview(r.id, { approved: !r.approved })}
                      className="inline-flex items-center gap-1 rounded-full bg-[#EFE6D8] px-3 py-1 text-xs font-bold text-[#0D0B0A]"
                    >
                      <Check className="h-3 w-3" /> {r.approved ? 'Hide' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReview(r.id, { verified: !r.verified })}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${
                        r.verified
                          ? 'border-[#C22F4A] bg-[#C22F4A] text-[#F7F2EA]'
                          : 'border-[#EFE6D8]/20 text-[#EFE6D8]/75'
                      }`}
                    >
                      <BadgeCheck className="h-3 w-3" /> Verified
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReview(r.id, { featured: !r.featured })}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${
                        r.featured
                          ? 'border-[#DE4A64] text-[#DE4A64]'
                          : 'border-[#EFE6D8]/20 text-[#EFE6D8]/75'
                      }`}
                    >
                      <Star className="h-3 w-3" /> Feature
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await removeReview(r.id);
                        onNotify('Review deleted.', 'success');
                      }}
                      className="ml-auto rounded-lg border border-[#EFE6D8]/15 p-1.5 text-[#DE4A64] hover:bg-[#C22F4A]/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── TAB 6: INQUIRIES INBOX ─── */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-extrabold">Client Inquiries Inbox</h2>
            {inquiries.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#EFE6D8]/20 bg-[#161211] p-10 text-center text-sm text-[#EFE6D8]/60">
                No project inquiries yet. Submissions from the Contact form appear privately here.
              </div>
            ) : (
              <div className="space-y-3">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="rounded-2xl border border-[#EFE6D8]/15 bg-[#161211] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-lg font-bold">{inq.name}</p>
                        <p className="font-mono text-xs text-[#DE4A64]">
                          {inq.email} {inq.phone ? `· ${inq.phone}` : ''}
                        </p>
                        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/55">
                          {inq.service} · Budget: {inq.budget || 'Not specified'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            updateInquiryStatus(inq.id, e.target.value as InquiryItem['status'])
                          }
                          className="rounded-full border border-[#EFE6D8]/20 bg-[#0D0B0A] px-3 py-1.5 font-mono text-[10px] uppercase"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="booked">Booked</option>
                          <option value="archived">Archived</option>
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            await removeInquiry(inq.id);
                            onNotify('Inquiry removed.', 'success');
                          }}
                          className="rounded-lg border border-[#EFE6D8]/15 p-1.5 text-[#DE4A64]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-3 rounded-xl bg-[#0D0B0A] p-3.5 text-sm text-[#EFE6D8]/85">
                      {inq.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 7: CLIENT PROJECT TRACKING ─── */}
        {activeTab === 'tracking' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold">Client Project Tracking</h2>
                <p className="text-sm text-[#EFE6D8]/65">
                  Each client sees <strong>only</strong> their own project using their random private Tracking ID.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTrackDraft({
                    trackingCode: generateTrackingCode(),
                    clientName: '',
                    projectTitle: '',
                    service: draftConfig.services[0]?.title || 'Photography',
                    stageIndex: 0,
                    progress: STAGE_PROGRESS[0],
                    eta: '',
                    assignedLead: '',
                    latestNote: 'Project booked and brief received.',
                    deliveryUrl: '',
                    updates: [],
                  });
                  setShowTrackModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#C22F4A] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA] shadow-rose-glow hover:bg-[#DE4A64]"
              >
                <Plus className="h-4 w-4" /> New Tracked Project
              </button>
            </div>

            {trackingItems.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#EFE6D8]/20 bg-[#161211] p-10 text-center text-sm text-[#EFE6D8]/60">
                No tracked projects yet. Create one to generate a shareable Tracking ID &amp; live link for your client.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {trackingItems.map((item) => {
                  const shareUrl = `${window.location.origin}/?track=${encodeURIComponent(item.trackingCode)}#tracking`;
                  return (
                    <div
                      key={item.trackingCode}
                      className="rounded-3xl border border-[#EFE6D8]/15 bg-[#161211] p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#C22F4A] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em]">
                              {item.trackingCode}
                            </span>
                            <span className="font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                              {item.service} · {item.progress}%
                            </span>
                          </div>
                          <h3 className="mt-2 font-display text-lg font-bold">{item.projectTitle}</h3>
                          <p className="text-xs text-[#EFE6D8]/65">
                            Client: {item.clientName} {item.eta ? `· ETA: ${item.eta}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            title="Copy client tracking link"
                            onClick={async () => {
                              await navigator.clipboard?.writeText(shareUrl);
                              onNotify(`Copied tracking link for ${item.trackingCode}!`, 'success');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EFE6D8] px-2.5 py-1.5 text-[10px] font-bold text-[#0D0B0A] hover:bg-[#C22F4A] hover:text-[#F7F2EA]"
                          >
                            <Copy className="h-3 w-3" /> Share Link
                          </button>
                          <a
                            href={shareUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-[#EFE6D8]/20 p-1.5 text-[#EFE6D8] hover:border-[#DE4A64]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            title="Delete tracking"
                            onClick={async () => {
                              await removeTrackingItem(item.trackingCode);
                              onNotify(`Removed ${item.trackingCode}.`, 'success');
                            }}
                            className="rounded-lg border border-[#EFE6D8]/20 p-1.5 text-[#DE4A64] hover:bg-[#C22F4A]/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* One-click stage stepper */}
                      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                        {TRACKING_STAGES.map((stage, idx) => (
                          <button
                            key={stage}
                            type="button"
                            onClick={async () => {
                              const nextNote = (quickNoteMap[item.trackingCode] || '').trim() || `Moved to ${stage}.`;
                              const nextUpdates = [
                                {
                                  stage,
                                  note: nextNote,
                                  timestamp: new Date().toISOString(),
                                },
                                ...(item.updates || []),
                              ].slice(0, 40);
                              await saveTrackingItem({
                                ...item,
                                stageIndex: idx,
                                progress: STAGE_PROGRESS[idx],
                                latestNote: nextNote,
                                updates: nextUpdates,
                              });
                              setQuickNoteMap((m) => ({ ...m, [item.trackingCode]: '' }));
                              onNotify(`${item.trackingCode} → ${stage} (${STAGE_PROGRESS[idx]}%)`, 'success');
                            }}
                            className={`rounded-lg border px-1.5 py-1.5 text-center font-mono text-[9px] font-bold transition ${
                              item.stageIndex === idx
                                ? 'border-[#DE4A64] bg-[#C22F4A] text-[#F7F2EA]'
                                : idx < item.stageIndex
                                  ? 'border-[#EFE6D8]/25 bg-[#0D0B0A] text-[#EFE6D8]'
                                  : 'border-[#EFE6D8]/10 bg-[#0D0B0A]/50 text-[#EFE6D8]/45 hover:border-[#EFE6D8]/30'
                            }`}
                          >
                            0{idx + 1}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          value={quickNoteMap[item.trackingCode] || ''}
                          onChange={(e) =>
                            setQuickNoteMap((m) => ({ ...m, [item.trackingCode]: e.target.value }))
                          }
                          placeholder="Post live update note for client..."
                          className="flex-1 rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs outline-none focus:border-[#C22F4A]"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const note = (quickNoteMap[item.trackingCode] || '').trim();
                            if (!note) return;
                            const stage = TRACKING_STAGES[item.stageIndex] || 'Update';
                            await saveTrackingItem({
                              ...item,
                              latestNote: note,
                              updates: [
                                { stage, note, timestamp: new Date().toISOString() },
                                ...(item.updates || []),
                              ].slice(0, 40),
                            });
                            setQuickNoteMap((m) => ({ ...m, [item.trackingCode]: '' }));
                            onNotify('Client update posted!', 'success');
                          }}
                          className="rounded-xl bg-[#EFE6D8] px-4 py-2 text-xs font-bold text-[#0D0B0A] hover:bg-[#C22F4A] hover:text-[#F7F2EA]"
                        >
                          Post Note
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const { createdAt: _c, updatedAt: _u, ...rest } = item;
                            setTrackDraft(rest);
                            setShowTrackModal(true);
                          }}
                          className="rounded-full border border-[#EFE6D8]/20 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] hover:border-[#DE4A64]"
                        >
                          Edit ETA / Delivery Link
                        </button>
                        <span className="truncate font-mono text-[10px] text-[#EFE6D8]/45">
                          {item.latestNote}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 8: ACCESS & DATABASE ─── */}
        {activeTab === 'team' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-[#EFE6D8]/15 bg-[#161211] p-6">
              <h2 className="font-display text-xl font-bold">5 Authorized Admin Gmail Slots</h2>
              <p className="mt-1.5 text-sm text-[#EFE6D8]/65">
                Security is enforced both in the app and at the Firestore database layer inside{' '}
                <code className="text-[#DE4A64]">firestore.rules</code>.
              </p>
              <ul className="mt-4 space-y-2">
                {DEFAULT_ADMIN_EMAILS.map((email, idx) => (
                  <li
                    key={email}
                    className="flex items-center justify-between rounded-xl border border-[#EFE6D8]/12 bg-[#0D0B0A] px-4 py-3 font-mono text-xs"
                  >
                    <span>
                      <span className="mr-3 text-[#DE4A64]">0{idx + 1}</span>
                      {email}
                    </span>
                    <span className="rounded-full bg-[#C22F4A]/20 px-2 py-0.5 text-[9px] uppercase text-[#DE4A64]">
                      Admin
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-[#EFE6D8]/55">
                To swap any Gmail slot permanently, update{' '}
                <code className="text-[#F7F2EA]">VITE_ADMIN_EMAILS</code> in Vercel /{' '}
                <code className="text-[#F7F2EA]">.env</code> AND mirror the exact 5 lowercase emails
                inside <code className="text-[#F7F2EA]">firestore.rules</code>.
              </p>
            </div>

            <div className="space-y-4 rounded-3xl border border-[#EFE6D8]/15 bg-[#161211] p-6">
              <div className="flex items-center gap-2.5">
                <Database className="h-5 w-5 text-[#DE4A64]" />
                <h2 className="font-display text-xl font-bold">Database Utilities</h2>
              </div>
              <p className="text-sm text-[#EFE6D8]/70">
                Status:{' '}
                <strong className={isFirebaseConfigured ? 'text-emerald-400' : 'text-[#DE4A64]'}>
                  {isFirebaseConfigured ? 'Live Firebase Firestore' : 'Local Preview Storage'}
                </strong>
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={handleSeedFirestore}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C22F4A] px-5 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA] shadow-rose-glow transition hover:bg-[#DE4A64] disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" />
                {isFirebaseConfigured
                  ? 'Seed Starter Portfolio & Pricing to Firestore'
                  : 'Reset Local Preview Data'}
              </button>
              <div className="rounded-xl border border-[#EFE6D8]/10 bg-[#0D0B0A] p-4 text-xs leading-relaxed text-[#EFE6D8]/65">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#DE4A64]">
                  Secret Access Reminder
                </p>
                <p className="mt-1">
                  This panel is intentionally hidden from the public site. Open it anytime via{' '}
                  <code className="text-[#F7F2EA]">/vault</code>, pressing{' '}
                  <code className="text-[#F7F2EA]">Ctrl + Shift + A</code>, or triple-clicking the
                  agency wordmark in the footer.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ─── WORK ADD/EDIT MODAL ─── */}
      {showWorkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0B0A]/85 p-4 backdrop-blur-md">
          <form
            onSubmit={handleSaveWork}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#EFE6D8]/20 bg-[#161211] p-6 shadow-editorial-lg"
          >
            <h3 className="font-display text-2xl font-bold">
              {editingWork ? 'Edit Work' : 'Add New Work'}
            </h3>
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                    Title *
                  </span>
                  <input
                    required
                    value={workForm.title}
                    onChange={(e) => setWorkForm({ ...workForm, title: e.target.value })}
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2.5 text-sm outline-none focus:border-[#C22F4A]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                    Category
                  </span>
                  <select
                    value={workForm.category}
                    onChange={(e) =>
                      setWorkForm({ ...workForm, category: e.target.value as ServiceCategory })
                    }
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2.5 text-sm"
                  >
                    {ALL_SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                  Description
                </span>
                <textarea
                  rows={2}
                  value={workForm.description}
                  onChange={(e) => setWorkForm({ ...workForm, description: e.target.value })}
                  className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-sm outline-none focus:border-[#C22F4A]"
                />
              </label>

              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                    Media Type
                  </span>
                  <select
                    value={workForm.mediaType}
                    onChange={(e) =>
                      setWorkForm({ ...workForm, mediaType: e.target.value as 'image' | 'video' })
                    }
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-2.5 py-2 text-sm"
                  >
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                    Aspect
                  </span>
                  <select
                    value={workForm.aspect}
                    onChange={(e) =>
                      setWorkForm({
                        ...workForm,
                        aspect: e.target.value as WorkItem['aspect'],
                      })
                    }
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-2.5 py-2 text-sm"
                  >
                    <option value="landscape">Landscape</option>
                    <option value="portrait">Portrait</option>
                    <option value="wide">Wide</option>
                    <option value="square">Square</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                    Order #
                  </span>
                  <input
                    type="number"
                    value={workForm.order}
                    onChange={(e) => setWorkForm({ ...workForm, order: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <span className="block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                  Cover Image (URL or Upload)
                </span>
                <div className="flex gap-2">
                  <input
                    value={workForm.imageUrl}
                    onChange={(e) => setWorkForm({ ...workForm, imageUrl: e.target.value })}
                    placeholder="https://... or /media/..."
                    className="flex-1 rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EFE6D8] px-3 py-2 text-xs font-bold text-[#0D0B0A]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImage ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(e.target.files?.[0], (url) =>
                          setWorkForm((f) => ({ ...f, imageUrl: url }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              {workForm.mediaType === 'video' && (
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#DE4A64]">
                    Video Link (Google Drive / YouTube / Vimeo / MP4)
                  </span>
                  <input
                    value={workForm.videoUrl || ''}
                    onChange={(e) => setWorkForm({ ...workForm, videoUrl: e.target.value })}
                    placeholder="https://drive.google.com/file/d/.../view"
                    className="w-full rounded-xl border border-[#C22F4A]/50 bg-[#0D0B0A] px-3 py-2 text-xs"
                  />
                </label>
              )}

              <div className="grid grid-cols-3 gap-3">
                <input
                  placeholder="Client"
                  value={workForm.client}
                  onChange={(e) => setWorkForm({ ...workForm, client: e.target.value })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
                />
                <input
                  placeholder="Location"
                  value={workForm.location}
                  onChange={(e) => setWorkForm({ ...workForm, location: e.target.value })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
                />
                <input
                  placeholder="Year"
                  value={workForm.year}
                  onChange={(e) => setWorkForm({ ...workForm, year: e.target.value })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
                />
              </div>

              <div className="flex gap-5 pt-1 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={workForm.visible}
                    onChange={(e) => setWorkForm({ ...workForm, visible: e.target.checked })}
                    className="accent-[#C22F4A]"
                  />
                  Visible publicly
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={workForm.featured}
                    onChange={(e) => setWorkForm({ ...workForm, featured: e.target.checked })}
                    className="accent-[#C22F4A]"
                  />
                  Featured wide card
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowWorkModal(false)}
                className="rounded-full border border-[#EFE6D8]/20 px-5 py-2.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#C22F4A] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#F7F2EA]"
              >
                {saving ? 'Saving...' : 'Save Work'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── PRICING ADD/EDIT MODAL ─── */}
      {showTierModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0B0A]/85 p-4 backdrop-blur-md">
          <form
            onSubmit={handleSaveTier}
            className="w-full max-w-lg rounded-3xl border border-[#EFE6D8]/20 bg-[#161211] p-6 shadow-editorial-lg"
          >
            <h3 className="font-display text-2xl font-bold">
              {editingTier ? 'Edit Package' : 'New Package'}
            </h3>
            <div className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Package name"
                  value={tierForm.name}
                  onChange={(e) => setTierForm({ ...tierForm, name: e.target.value })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2.5 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Price (e.g. 4999 or 100-500)"
                  value={String(tierForm.price)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTierForm({
                      ...tierForm,
                      price: /^\d+$/.test(val.trim()) ? Number(val.trim()) : val,
                    });
                  }}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2.5 text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Unit (e.g. per project)"
                  value={tierForm.unit}
                  onChange={(e) => setTierForm({ ...tierForm, unit: e.target.value })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="Order"
                  value={tierForm.order}
                  onChange={(e) => setTierForm({ ...tierForm, order: Number(e.target.value) })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
                />
              </div>
              <input
                placeholder="Category label"
                value={tierForm.serviceCategory}
                onChange={(e) => setTierForm({ ...tierForm, serviceCategory: e.target.value })}
                className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
              />
              <input
                placeholder="Short tagline"
                value={tierForm.tagline}
                onChange={(e) => setTierForm({ ...tierForm, tagline: e.target.value })}
                className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
              />
              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                  Features (one per line)
                </span>
                <textarea
                  rows={5}
                  value={tierFeaturesText}
                  onChange={(e) => setTierFeaturesText(e.target.value)}
                  className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
                />
              </label>
              <div className="flex gap-5 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tierForm.highlighted}
                    onChange={(e) => setTierForm({ ...tierForm, highlighted: e.target.checked })}
                    className="accent-[#C22F4A]"
                  />
                  Highlight (Rose Card)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tierForm.visible}
                    onChange={(e) => setTierForm({ ...tierForm, visible: e.target.checked })}
                    className="accent-[#C22F4A]"
                  />
                  Visible
                </label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTierModal(false)}
                className="rounded-full border border-[#EFE6D8]/20 px-5 py-2.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#C22F4A] px-6 py-2.5 text-xs font-bold uppercase text-[#F7F2EA]"
              >
                Save Package
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── TRACKED PROJECT CREATE/EDIT MODAL ─── */}
      {showTrackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0B0A]/85 p-4 backdrop-blur-md">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!trackDraft.trackingCode.trim() || !trackDraft.clientName.trim() || !trackDraft.projectTitle.trim()) {
                onNotify('Tracking ID, Client Name, and Project Title are required.', 'error');
                return;
              }
              setSaving(true);
              try {
                const stageName = TRACKING_STAGES[trackDraft.stageIndex] || TRACKING_STAGES[0];
                const updates =
                  trackDraft.updates && trackDraft.updates.length > 0
                    ? trackDraft.updates
                    : [
                        {
                          stage: stageName,
                          note: trackDraft.latestNote || 'Project booked and initialized.',
                          timestamp: new Date().toISOString(),
                        },
                      ];
                await saveTrackingItem({
                  ...trackDraft,
                  updates,
                });
                setShowTrackModal(false);
                onNotify(`Saved tracking ${trackDraft.trackingCode}!`, 'success');
              } catch (err) {
                console.error(err);
                const msg = err instanceof Error ? err.message : 'Failed to save tracking item.';
                onNotify(`Tracking error: ${msg}`, 'error');
              } finally {
                setSaving(false);
              }
            }}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#EFE6D8]/20 bg-[#161211] p-6 shadow-editorial-lg"
          >
            <h3 className="font-display text-2xl font-bold">Tracked Client Project</h3>
            <div className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#DE4A64]">
                    Tracking ID *
                  </span>
                  <input
                    required
                    value={trackDraft.trackingCode}
                    onChange={(e) =>
                      setTrackDraft({ ...trackDraft, trackingCode: e.target.value.toUpperCase() })
                    }
                    className="w-full rounded-xl border border-[#C22F4A]/50 bg-[#0D0B0A] px-3 py-2.5 font-mono text-xs uppercase"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                    Service
                  </span>
                  <input
                    required
                    value={trackDraft.service}
                    onChange={(e) => setTrackDraft({ ...trackDraft, service: e.target.value })}
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2.5 text-sm"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Client name *"
                  value={trackDraft.clientName}
                  onChange={(e) => setTrackDraft({ ...trackDraft, clientName: e.target.value })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2.5 text-sm"
                />
                <input
                  required
                  placeholder="Project title *"
                  value={trackDraft.projectTitle}
                  onChange={(e) => setTrackDraft({ ...trackDraft, projectTitle: e.target.value })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                    Current Stage
                  </span>
                  <select
                    value={trackDraft.stageIndex}
                    onChange={(e) => {
                      const idx = Number(e.target.value);
                      setTrackDraft({
                        ...trackDraft,
                        stageIndex: idx,
                        progress: STAGE_PROGRESS[idx] ?? 50,
                      });
                    }}
                    className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-2.5 py-2 text-xs"
                  >
                    {TRACKING_STAGES.map((st, idx) => (
                      <option key={st} value={idx}>
                        0{idx + 1}. {st}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-[#EFE6D8]/60">
                    Progress ({trackDraft.progress}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={trackDraft.progress}
                    onChange={(e) =>
                      setTrackDraft({ ...trackDraft, progress: Number(e.target.value) })
                    }
                    className="mt-2.5 w-full accent-[#C22F4A]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="ETA (e.g. 12 Jan 2027)"
                  value={trackDraft.eta}
                  onChange={(e) => setTrackDraft({ ...trackDraft, eta: e.target.value })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
                />
                <input
                  placeholder="Assigned Lead"
                  value={trackDraft.assignedLead}
                  onChange={(e) => setTrackDraft({ ...trackDraft, assignedLead: e.target.value })}
                  className="rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
                />
              </div>
              <input
                placeholder="Delivery link (https://drive.google.com/...)"
                value={trackDraft.deliveryUrl}
                onChange={(e) => setTrackDraft({ ...trackDraft, deliveryUrl: e.target.value })}
                className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Latest status note shown to client..."
                value={trackDraft.latestNote}
                onChange={(e) => setTrackDraft({ ...trackDraft, latestNote: e.target.value })}
                className="w-full rounded-xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTrackModal(false)}
                className="rounded-full border border-[#EFE6D8]/20 px-5 py-2.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#C22F4A] px-6 py-2.5 text-xs font-bold uppercase text-[#F7F2EA]"
              >
                {saving ? 'Saving...' : 'Save Tracking'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
