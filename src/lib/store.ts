import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import {
  SEED_PRICING,
  SEED_REVIEWS,
  SEED_SITE_CONFIG,
  SEED_WORKS,
} from '../data/seedData';
import type {
  InquiryItem,
  PricingTier,
  ReviewItem,
  SiteConfig,
  TrackingItem,
  WorkItem,
} from '../types';

const KEYS = {
  config: 'vyshual_agency_config_v2',
  works: 'vyshual_agency_works_v2',
  pricing: 'vyshual_agency_pricing_v2',
  reviews: 'vyshual_agency_reviews_v2',
  inquiries: 'vyshual_agency_inquiries_v2',
  tracking: 'vyshual_agency_tracking_v1',
};

const localListeners = new Set<() => void>();

function notifyLocal() {
  localListeners.forEach((fn) => fn());
}

export function subscribeLocal(fn: () => void): () => void {
  localListeners.add(fn);
  return () => {
    localListeners.delete(fn);
  };
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    notifyLocal();
  } catch (err) {
    console.warn('Local storage write failed:', err);
  }
}

export function getLocalSnapshot() {
  return {
    config: readLocal<SiteConfig>(KEYS.config, SEED_SITE_CONFIG),
    works: readLocal<WorkItem[]>(KEYS.works, SEED_WORKS),
    pricing: readLocal<PricingTier[]>(KEYS.pricing, SEED_PRICING),
    reviews: readLocal<ReviewItem[]>(KEYS.reviews, SEED_REVIEWS),
    inquiries: readLocal<InquiryItem[]>(KEYS.inquiries, []),
  };
}

export function resetLocalDemoData() {
  writeLocal(KEYS.config, SEED_SITE_CONFIG);
  writeLocal(KEYS.works, SEED_WORKS);
  writeLocal(KEYS.pricing, SEED_PRICING);
  writeLocal(KEYS.reviews, SEED_REVIEWS);
  writeLocal(KEYS.inquiries, []);
}

/* ────────────────── FIRESTORE REAL-TIME SUBSCRIPTIONS ────────────────── */

export function subscribeSiteConfig(cb: (config: SiteConfig) => void): () => void {
  if (!isFirebaseConfigured || !db) {
    cb(readLocal<SiteConfig>(KEYS.config, SEED_SITE_CONFIG));
    return subscribeLocal(() => cb(readLocal<SiteConfig>(KEYS.config, SEED_SITE_CONFIG)));
  }

  return onSnapshot(
    doc(db, 'siteConfig', 'main'),
    (snap) => {
      if (snap.exists()) {
        cb({ ...SEED_SITE_CONFIG, ...(snap.data() as Partial<SiteConfig>) });
      } else {
        cb(SEED_SITE_CONFIG);
      }
    },
    (err) => {
      console.warn('siteConfig snapshot fallback:', err.message);
      cb(SEED_SITE_CONFIG);
    }
  );
}

export function subscribeWorks(
  includeHidden: boolean,
  cb: (works: WorkItem[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => {
      const list = readLocal<WorkItem[]>(KEYS.works, SEED_WORKS)
        .filter((w) => includeHidden || w.visible)
        .sort((a, b) => a.order - b.order);
      cb(list);
    };
    emit();
    return subscribeLocal(emit);
  }

  // Matches Firestore security rules: public reads MUST filter visible == true
  const q = includeHidden
    ? query(collection(db, 'works'), orderBy('order', 'asc'))
    : query(collection(db, 'works'), where('visible', '==', true), orderBy('order', 'asc'));

  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty && !includeHidden) {
        cb(SEED_WORKS.filter((w) => w.visible));
        return;
      }
      const list = snap.docs.map((d) => ({
        ...(d.data() as Omit<WorkItem, 'id'>),
        id: d.id,
      }));
      cb(list);
    },
    (err) => {
      console.warn('works snapshot fallback:', err.message);
      cb(SEED_WORKS.filter((w) => includeHidden || w.visible));
    }
  );
}

export function subscribePricing(
  includeHidden: boolean,
  cb: (tiers: PricingTier[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => {
      const list = readLocal<PricingTier[]>(KEYS.pricing, SEED_PRICING)
        .filter((t) => includeHidden || t.visible)
        .sort((a, b) => a.order - b.order);
      cb(list);
    };
    emit();
    return subscribeLocal(emit);
  }

  const q = query(collection(db, 'pricing'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<PricingTier, 'id'>), id: d.id }))
        .filter((t) => includeHidden || t.visible);
      cb(list);
    },
    (err) => {
      console.warn('pricing snapshot fallback:', err.message);
      cb(SEED_PRICING.filter((t) => includeHidden || t.visible));
    }
  );
}

export function subscribeReviews(
  includeUnapproved: boolean,
  cb: (reviews: ReviewItem[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => {
      const list = readLocal<ReviewItem[]>(KEYS.reviews, SEED_REVIEWS)
        .filter((r) => includeUnapproved || r.approved)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      cb(list);
    };
    emit();
    return subscribeLocal(emit);
  }

  const q = includeUnapproved
    ? query(collection(db, 'reviews'), orderBy('createdAt', 'desc'))
    : query(
        collection(db, 'reviews'),
        where('approved', '==', true),
        orderBy('createdAt', 'desc')
      );

  return onSnapshot(
    q,
    (snap) => {
      // Never resurrect fake SEED_REVIEWS when live Firestore has zero approved reviews
      const list = snap.docs.map((d) => {
        const data = d.data();
        const ts =
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : typeof data.createdAt === 'string'
              ? data.createdAt
              : new Date().toISOString();
        return {
          ...(data as Omit<ReviewItem, 'id' | 'createdAt'>),
          id: d.id,
          createdAt: ts,
        };
      });
      cb(list);
    },
    (err) => {
      console.warn('reviews snapshot error:', err.message);
      cb([]);
    }
  );
}

export function subscribeInquiries(cb: (items: InquiryItem[]) => void): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => {
      cb(
        readLocal<InquiryItem[]>(KEYS.inquiries, []).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        )
      );
    };
    emit();
    return subscribeLocal(emit);
  }

  const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        const ts =
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : typeof data.createdAt === 'string'
              ? data.createdAt
              : new Date().toISOString();
        return {
          ...(data as Omit<InquiryItem, 'id' | 'createdAt'>),
          id: d.id,
          createdAt: ts,
        };
      });
      cb(list);
    },
    () => cb([])
  );
}

/* ────────────────── MUTATIONS ────────────────── */

export async function saveSiteConfig(config: SiteConfig): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    writeLocal(KEYS.config, { ...config, updatedAt: new Date().toISOString() });
    return;
  }
  await setDoc(
    doc(db, 'siteConfig', 'main'),
    { ...config, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function saveWork(work: Omit<WorkItem, 'id'>, existingId?: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const list = readLocal<WorkItem[]>(KEYS.works, SEED_WORKS);
    if (existingId) {
      const next = list.map((w) => (w.id === existingId ? { ...work, id: existingId } : w));
      writeLocal(KEYS.works, next);
    } else {
      const newWork: WorkItem = {
        ...work,
        id: `work-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      writeLocal(KEYS.works, [...list, newWork]);
    }
    return;
  }

  if (existingId) {
    // Strip createdAt / updatedAt strings so Firestore rules preserve original immutable timestamp
    const { createdAt: _c, updatedAt: _u, ...cleanWork } = work as WorkItem & { updatedAt?: unknown };
    await updateDoc(doc(db, 'works', existingId), {
      ...cleanWork,
      updatedAt: serverTimestamp(),
    });
  } else {
    const { createdAt: _c, updatedAt: _u, ...cleanWork } = work as WorkItem & { updatedAt?: unknown };
    await addDoc(collection(db, 'works'), {
      ...cleanWork,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function removeWork(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const list = readLocal<WorkItem[]>(KEYS.works, SEED_WORKS);
    writeLocal(
      KEYS.works,
      list.filter((w) => w.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, 'works', id));
}

export async function savePricingTier(
  tier: Omit<PricingTier, 'id'>,
  existingId?: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const list = readLocal<PricingTier[]>(KEYS.pricing, SEED_PRICING);
    if (existingId) {
      writeLocal(
        KEYS.pricing,
        list.map((t) => (t.id === existingId ? { ...tier, id: existingId } : t))
      );
    } else {
      writeLocal(KEYS.pricing, [...list, { ...tier, id: `tier-${Date.now()}` }]);
    }
    return;
  }

  if (existingId) {
    await updateDoc(doc(db, 'pricing', existingId), { ...tier });
  } else {
    await addDoc(collection(db, 'pricing'), { ...tier });
  }
}

export async function removePricingTier(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    writeLocal(
      KEYS.pricing,
      readLocal<PricingTier[]>(KEYS.pricing, SEED_PRICING).filter((t) => t.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, 'pricing', id));
}

export async function submitPublicReview(input: {
  authorName: string;
  role: string;
  service: string;
  rating: number;
  comment: string;
  autoPublish: boolean;
}): Promise<void> {
  const payload = {
    authorName: input.authorName.trim(),
    role: input.role.trim(),
    service: input.service.trim(),
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    comment: input.comment.trim(),
    approved: input.autoPublish,
    verified: false,
    featured: false,
  };

  if (!isFirebaseConfigured || !db) {
    const list = readLocal<ReviewItem[]>(KEYS.reviews, SEED_REVIEWS);
    writeLocal(KEYS.reviews, [
      { ...payload, id: `rev-${Date.now()}`, createdAt: new Date().toISOString() },
      ...list,
    ]);
    return;
  }

  await addDoc(collection(db, 'reviews'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}

export async function updateReview(
  id: string,
  patch: Partial<Pick<ReviewItem, 'approved' | 'verified' | 'featured'>>
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const list = readLocal<ReviewItem[]>(KEYS.reviews, SEED_REVIEWS);
    writeLocal(
      KEYS.reviews,
      list.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
    return;
  }
  await updateDoc(doc(db, 'reviews', id), patch);
}

export async function removeReview(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    writeLocal(
      KEYS.reviews,
      readLocal<ReviewItem[]>(KEYS.reviews, SEED_REVIEWS).filter((r) => r.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, 'reviews', id));
}

export async function submitPublicInquiry(input: {
  name: string;
  email: string;
  phone: string;
  service: string;
  budget: string;
  message: string;
}): Promise<void> {
  const payload = {
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    service: input.service.trim(),
    budget: input.budget.trim(),
    message: input.message.trim(),
    status: 'new' as const,
  };

  if (!isFirebaseConfigured || !db) {
    const list = readLocal<InquiryItem[]>(KEYS.inquiries, []);
    writeLocal(KEYS.inquiries, [
      { ...payload, id: `inq-${Date.now()}`, createdAt: new Date().toISOString() },
      ...list,
    ]);
    return;
  }

  await addDoc(collection(db, 'inquiries'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}

export async function updateInquiryStatus(
  id: string,
  status: InquiryItem['status']
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const list = readLocal<InquiryItem[]>(KEYS.inquiries, []);
    writeLocal(
      KEYS.inquiries,
      list.map((i) => (i.id === id ? { ...i, status } : i))
    );
    return;
  }
  await updateDoc(doc(db, 'inquiries', id), { status });
}

export async function removeInquiry(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    writeLocal(
      KEYS.inquiries,
      readLocal<InquiryItem[]>(KEYS.inquiries, []).filter((i) => i.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, 'inquiries', id));
}

/** One-click idempotent seed/sync into Firestore from inside Admin Vault.
 *  Preserves existing immutable `createdAt` timestamps so re-seeding never fails rules! */
export async function seedFirestoreFromCurrentData(): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const { allowedAdminEmails: _privateEmails, ...publicConfig } = SEED_SITE_CONFIG;
  await setDoc(doc(db, 'siteConfig', 'main'), {
    ...publicConfig,
    allowedAdminEmails: [],
    updatedAt: serverTimestamp(),
  });
  for (const w of SEED_WORKS) {
    const { id, createdAt: _c, ...rest } = w;
    const ref = doc(db, 'works', id);
    const existing = await getDoc(ref);
    await setDoc(ref, {
      ...rest,
      createdAt: existing.exists() && existing.data().createdAt
        ? existing.data().createdAt
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const t of SEED_PRICING) {
    const { id, ...rest } = t;
    await setDoc(doc(db, 'pricing', id), rest);
  }
  // Intentionally do NOT re-seed sample reviews so deleted fake reviews stay deleted forever!
}

/* ────────────────── PROJECT TRACKING (PRIVACY-FIRST) ────────────────── */

function normalizeTrackingDoc(data: Record<string, unknown>, fallbackCode: string): TrackingItem {
  const toIso = (val: unknown) =>
    val && typeof (val as { toDate?: () => Date }).toDate === 'function'
      ? (val as { toDate: () => Date }).toDate().toISOString()
      : typeof val === 'string'
        ? val
        : new Date().toISOString();

  return {
    trackingCode: String(data.trackingCode || fallbackCode).toUpperCase(),
    clientName: String(data.clientName || ''),
    projectTitle: String(data.projectTitle || ''),
    service: String(data.service || ''),
    stageIndex: Math.max(0, Math.min(5, Number(data.stageIndex) || 0)),
    progress: Math.max(0, Math.min(100, Number(data.progress) || 0)),
    eta: String(data.eta || ''),
    assignedLead: String(data.assignedLead || ''),
    latestNote: String(data.latestNote || ''),
    deliveryUrl: String(data.deliveryUrl || ''),
    updates: Array.isArray(data.updates) ? (data.updates as TrackingItem['updates']) : [],
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

/** Public single-doc lookup by exact Tracking ID (never exposes other clients' projects) */
export async function lookupTrackingByCode(rawCode: string): Promise<TrackingItem | null> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!code || code.length < 4) return null;

  if (!isFirebaseConfigured || !db) {
    const list = readLocal<TrackingItem[]>(KEYS.tracking, []);
    return list.find((t) => t.trackingCode.toUpperCase() === code) || null;
  }

  const snap = await getDoc(doc(db, 'tracking', code));
  if (!snap.exists()) return null;
  return normalizeTrackingDoc(snap.data() as Record<string, unknown>, code);
}

/** Admin-only real-time list of all tracked projects */
export function subscribeAllTracking(cb: (items: TrackingItem[]) => void): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => {
      const list = readLocal<TrackingItem[]>(KEYS.tracking, []).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
      cb(list);
    };
    emit();
    return subscribeLocal(emit);
  }

  const q = query(collection(db, 'tracking'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      cb(
        snap.docs.map((d) =>
          normalizeTrackingDoc(d.data() as Record<string, unknown>, d.id)
        )
      );
    },
    (err) => {
      console.warn('tracking snapshot error:', err.message);
      cb([]);
    }
  );
}

/** Admin-only create or update a tracked project (preserves immutable createdAt) */
export async function saveTrackingItem(
  item: Omit<TrackingItem, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const code = item.trackingCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const nowIso = new Date().toISOString();
  const cleanPayload = {
    trackingCode: code,
    clientName: item.clientName.trim(),
    projectTitle: item.projectTitle.trim(),
    service: item.service.trim(),
    stageIndex: Math.max(0, Math.min(5, Math.round(item.stageIndex))),
    progress: Math.max(0, Math.min(100, Math.round(item.progress))),
    eta: item.eta.trim(),
    assignedLead: item.assignedLead.trim(),
    latestNote: item.latestNote.trim(),
    deliveryUrl: item.deliveryUrl.trim(),
    updates: (item.updates || []).slice(0, 40),
  };

  if (!isFirebaseConfigured || !db) {
    const list = readLocal<TrackingItem[]>(KEYS.tracking, []);
    const existing = list.find((t) => t.trackingCode === code);
    const nextItem: TrackingItem = {
      ...cleanPayload,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    const nextList = existing
      ? list.map((t) => (t.trackingCode === code ? nextItem : t))
      : [nextItem, ...list];
    writeLocal(KEYS.tracking, nextList);
    return;
  }

  const ref = doc(db, 'tracking', code);
  const existing = await getDoc(ref);
  await setDoc(ref, {
    ...cleanPayload,
    createdAt:
      existing.exists() && existing.data().createdAt
        ? existing.data().createdAt
        : serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function removeTrackingItem(code: string): Promise<void> {
  const cleanCode = code.trim().toUpperCase();
  if (!isFirebaseConfigured || !db) {
    writeLocal(
      KEYS.tracking,
      readLocal<TrackingItem[]>(KEYS.tracking, []).filter(
        (t) => t.trackingCode !== cleanCode
      )
    );
    return;
  }
  await deleteDoc(doc(db, 'tracking', cleanCode));
}
