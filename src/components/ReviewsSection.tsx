import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BadgeCheck, MessageSquarePlus, Quote, Star } from 'lucide-react';
import {
  ALL_SERVICE_CATEGORIES,
  type ReviewItem,
  type SiteConfig,
} from '../types';
import { submitPublicReview } from '../lib/store';

interface ReviewsSectionProps {
  config: SiteConfig;
  reviews: ReviewItem[];
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function ReviewsSection({ config, reviews, onNotify }: ReviewsSectionProps) {
  const [authorName, setAuthorName] = useState('');
  const [role, setRole] = useState('');
  const [service, setService] = useState<string>('Photography');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return '5.0';
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authorName.trim().length < 2 || comment.trim().length < 10) {
      onNotify('Please share your name and at least a brief sentence (10+ chars).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitPublicReview({
        authorName,
        role,
        service,
        rating,
        comment,
        autoPublish: config.autoPublishReviews,
      });
      setAuthorName('');
      setRole('');
      setComment('');
      setRating(5);
      onNotify(
        config.autoPublishReviews
          ? 'Thank you! Your review is live.'
          : 'Thank you! Your review was submitted for quick approval.',
        'success'
      );
    } catch (err) {
      console.error(err);
      onNotify('Could not post review right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="relative scroll-mt-20 bg-[#E3D5BF] py-20 sm:py-28">
      <div className="bg-editorial-grid pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Header + Score Pill */}
        <div className="mb-14 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C22F4A]">
              03 / Public Reviews &amp; Client Love
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.0] tracking-[-0.035em] text-[#0D0B0A] sm:text-5xl lg:text-6xl">
              Words from the{' '}
              <span className="font-serif font-normal italic text-[#C22F4A]">people we shot for.</span>
            </h2>
          </div>

          <div className="flex items-center gap-5 self-start rounded-[1.75rem] border-2 border-[#0D0B0A] bg-[#0D0B0A] px-6 py-4 text-[#F7F2EA] shadow-brutal-rose lg:self-auto">
            <span className="font-display text-4xl font-extrabold tracking-tight text-[#DE4A64] sm:text-5xl">
              {averageRating}
            </span>
            <div>
              <div className="flex items-center gap-0.5 text-[#DE4A64]">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/70">
                {reviews.length} Verified &amp; Public Reviews
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Public Review Submission Form */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleSubmit}
              className="sticky top-24 rounded-[2rem] border-2 border-[#0D0B0A] bg-[#F7F2EA] p-6 text-[#0D0B0A] shadow-brutal sm:p-8"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C22F4A] text-[#F7F2EA]">
                  <MessageSquarePlus className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-extrabold tracking-tight">
                    Leave a Public Review
                  </h3>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B5E57]">
                    No sign-up needed · Share your experience
                  </p>
                </div>
              </div>

              {/* Interactive star picker */}
              <div className="mt-6">
                <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                  Your Rating
                </span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= (hoverRating || rating);
                    return (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="transition-transform hover:scale-125"
                      >
                        <Star
                          className={`h-8 w-8 transition-colors ${
                            active
                              ? 'fill-[#C22F4A] text-[#C22F4A]'
                              : 'fill-transparent text-[#0D0B0A]/25'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 font-mono text-xs font-bold text-[#C22F4A]">
                    {rating}.0 / 5.0
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                    Your Name *
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl border-2 border-[#0D0B0A]/15 bg-[#EFE6D8]/70 px-4 py-3 text-sm outline-none transition focus:border-[#C22F4A] focus:bg-[#F7F2EA]"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                      Role / Brand
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl border-2 border-[#0D0B0A]/15 bg-[#EFE6D8]/70 px-4 py-3 text-sm outline-none transition focus:border-[#C22F4A] focus:bg-[#F7F2EA]"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                      Service Used
                    </span>
                    <select
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#0D0B0A]/15 bg-[#EFE6D8]/70 px-3 py-3 text-sm outline-none transition focus:border-[#C22F4A] focus:bg-[#F7F2EA]"
                    >
                      {ALL_SERVICE_CATEGORIES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#231D1B]">
                    Your Review *
                  </span>
                  <textarea
                    rows={4}
                    required
                    minLength={10}
                    maxLength={1200}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="What did we create together and how did it feel?"
                    className="w-full resize-none rounded-xl border-2 border-[#0D0B0A]/15 bg-[#EFE6D8]/70 px-4 py-3 text-sm outline-none transition focus:border-[#C22F4A] focus:bg-[#F7F2EA]"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#C22F4A] px-6 py-4 text-xs font-bold uppercase tracking-[0.16em] text-[#F7F2EA] shadow-rose-glow transition hover:-translate-y-0.5 hover:bg-[#0D0B0A] disabled:opacity-50"
              >
                {submitting ? 'Publishing...' : 'Post Review'}
              </button>
            </form>
          </div>

          {/* Right: Reviews Feed */}
          <div className="grid grid-cols-1 content-start gap-5 sm:grid-cols-2 lg:col-span-7">
            {reviews.map((rev, idx) => (
              <motion.article
                key={rev.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.06, duration: 0.45 }}
                className={`relative flex flex-col justify-between rounded-[1.75rem] border-2 border-[#0D0B0A] p-6 transition-all duration-300 hover:-translate-y-1 ${
                  rev.featured
                    ? 'bg-[#0D0B0A] text-[#EFE6D8] shadow-brutal-rose'
                    : 'bg-[#F7F2EA] text-[#0D0B0A] shadow-editorial'
                }`}
              >
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-[#C22F4A]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating
                              ? rev.featured
                                ? 'fill-[#DE4A64] text-[#DE4A64]'
                                : 'fill-[#C22F4A] text-[#C22F4A]'
                              : 'opacity-25'
                          }`}
                        />
                      ))}
                    </div>
                    <Quote
                      className={`h-5 w-5 ${
                        rev.featured ? 'text-[#DE4A64]/60' : 'text-[#0D0B0A]/20'
                      }`}
                    />
                  </div>

                  <p
                    className={`text-sm leading-relaxed sm:text-[15px] ${
                      rev.featured ? 'text-[#EFE6D8]/90' : 'text-[#231D1B]'
                    }`}
                  >
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex items-end justify-between gap-3 border-t border-current/12 pt-4">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-display text-base font-bold tracking-tight">
                        {rev.authorName}
                      </p>
                      {rev.verified && (
                        <BadgeCheck
                          className={`h-4 w-4 ${
                            rev.featured ? 'text-[#DE4A64]' : 'text-[#C22F4A]'
                          }`}
                        />
                      )}
                    </div>
                    <p className="text-xs opacity-65">{rev.role || 'Client'}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] ${
                      rev.featured
                        ? 'bg-[#C22F4A]/25 text-[#DE4A64]'
                        : 'bg-[#0D0B0A]/8 text-[#0D0B0A]/75'
                    }`}
                  >
                    {rev.service}
                  </span>
                </div>
              </motion.article>
            ))}

            {reviews.length === 0 && (
              <div className="col-span-full rounded-[1.75rem] border-2 border-dashed border-[#0D0B0A]/25 bg-[#F7F2EA]/60 p-10 text-center">
                <p className="font-display text-xl font-bold text-[#0D0B0A]">
                  Be the first to drop a review!
                </p>
                <p className="mt-1 text-sm text-[#6B5E57]">
                  Your feedback appears right here for everyone to see.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
