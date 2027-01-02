export type ServiceCategory =
  | 'Photography'
  | 'Videography'
  | 'Video Editing'
  | 'Graphics Designing'
  | 'Logo Designing'
  | 'Reel Shoot';

export const ALL_SERVICE_CATEGORIES: ServiceCategory[] = [
  'Photography',
  'Videography',
  'Video Editing',
  'Graphics Designing',
  'Logo Designing',
  'Reel Shoot',
];

export interface ServiceItem {
  id: string;
  index: string;
  title: ServiceCategory;
  shortTag: string;
  description: string;
  deliverables: string[];
  turnaround: string;
  startingPrice: string;
  sampleImage: string;
  metricLabel: string;
  metricValue: string;
}

export interface StudioStat {
  label: string;
  value: string;
}

export interface ContactInfo {
  email: string;
  phone: string;
  phones: string[];
  whatsapp: string;
  instagram: string;
  location: string;
  availability: string;
  bookingNote: string;
}

export interface SiteConfig {
  brandName: string;
  brandSuffix: string;
  tagline: string;
  heroEyebrow: string;
  heroHeadlineLine1: string;
  heroHeadlineLine2: string;
  heroHeadlineAccent: string;
  heroSubheadline: string;
  heroImage: string;
  heroSecondaryImage: string;
  aboutHeading: string;
  aboutBody: string;
  tickerItems: string[];
  stats: StudioStat[];
  maxWorksDisplayed: number;
  autoPublishReviews: boolean;
  currencySymbol: string;
  allowedAdminEmails: string[];
  services: ServiceItem[];
  contact: ContactInfo;
  updatedAt?: string;
}

export interface WorkItem {
  id: string;
  title: string;
  category: ServiceCategory;
  description: string;
  imageUrl: string;
  videoUrl?: string;
  mediaType: 'image' | 'video';
  aspect: 'portrait' | 'landscape' | 'wide' | 'square';
  year: string;
  client: string;
  location: string;
  featured: boolean;
  visible: boolean;
  order: number;
  createdAt?: string;
}

export interface PricingTier {
  id: string;
  name: string;
  tagline: string;
  price: number | string;
  unit: string;
  serviceCategory: string;
  features: string[];
  highlighted: boolean;
  visible: boolean;
  order: number;
}

export interface ReviewItem {
  id: string;
  authorName: string;
  role: string;
  service: ServiceCategory | string;
  rating: number;
  comment: string;
  approved: boolean;
  verified: boolean;
  featured: boolean;
  createdAt: string;
}

export interface InquiryItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  budget: string;
  message: string;
  status: 'new' | 'contacted' | 'booked' | 'archived';
  createdAt: string;
}

export const TRACKING_STAGES = [
  'Booked & Briefed',
  'Pre-Production',
  'Shoot / Production',
  'Editing & Color Grade',
  'Review & Revisions',
  'Final Delivery',
] as const;

export interface TrackingUpdateEntry {
  stage: string;
  note: string;
  timestamp: string;
  author?: string;
}

export interface TrackingItem {
  trackingCode: string;
  clientName: string;
  projectTitle: string;
  service: string;
  stageIndex: number; // 0..5
  progress: number; // 0..100
  eta: string;
  assignedLead: string;
  latestNote: string;
  deliveryUrl: string;
  updates: TrackingUpdateEntry[];
  createdAt: string;
  updatedAt: string;
}
