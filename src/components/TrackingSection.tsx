import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  PackageCheck,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { lookupTrackingByCode } from '../lib/store';
import { TRACKING_STAGES, type SiteConfig, type TrackingItem } from '../types';

interface TrackingSectionProps {
  config: SiteConfig;
}

export function TrackingSection({ config }: TrackingSectionProps) {
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackingItem | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const runLookup = async (raw: string) => {
    const clean = raw.trim().toUpperCase();
    if (clean.length < 4) {
      setErrorMsg('Enter a valid Tracking ID (e.g. VYS-2027-014).');
      setResult(null);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setHasSearched(true);
    try {
      const found = await lookupTrackingByCode(clean);
      if (!found) {
        setResult(null);
        setErrorMsg(`No active project found for "${clean}". Please check your ID with the studio.`);
      } else {
        setResult(found);
      }
    } catch (err) {
      console.error('Tracking lookup failed:', err);
      setResult(null);
      setErrorMsg('Unable to check status right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  // Auto-load when a client clicks a shared deep-link: https://vyshual.vercel.app/?track=VYS-2027-014#tracking
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const preset = params.get('track');
    if (preset) {
      setCodeInput(preset.toUpperCase());
      void runLookup(preset);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(codeInput);
  };

  return (
    <section
      id="tracking"
      className="relative scroll-mt-20 overflow-hidden bg-[#0D0B0A] py-20 text-[#EFE6D8] sm:py-28"
    >
      <div className="bg-editorial-grid-dark pointer-events-none absolute inset-0 opacity-65" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-16 h-[460px] w-[460px] rounded-full bg-[#C22F4A]/18 blur-[130px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DE4A64]">
              04 / Live Client Tracking
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.0] tracking-[-0.035em] text-[#F7F2EA] sm:text-5xl lg:text-6xl">
              Track your project{' '}
              <span className="font-serif font-normal italic text-[#DE4A64]">in real time.</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#EFE6D8]/75 sm:text-base">
            Enter the private Tracking ID shared by the {config.brandName} team to inspect shoot
            progress, editing milestones, ETA, and final delivery links.
          </p>
        </div>

        {/* Interactive Tracking Lookup Bar */}
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-3xl rounded-[2rem] border-2 border-[#EFE6D8]/18 bg-[#161211] p-3 shadow-editorial-lg sm:p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#DE4A64]" />
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter Tracking ID (e.g. VYS-2027-014)"
                className="w-full rounded-full border border-[#EFE6D8]/15 bg-[#0D0B0A] py-3.5 pl-11 pr-4 font-mono text-sm uppercase tracking-[0.12em] text-[#F7F2EA] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#EFE6D8]/40 outline-none transition focus:border-[#C22F4A]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#C22F4A] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.15em] text-[#F7F2EA] shadow-rose-glow transition hover:-translate-y-0.5 hover:bg-[#DE4A64] disabled:opacity-50"
            >
              {loading ? 'Checking...' : 'Track Status'}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
          {errorMsg && (
            <p className="mt-3 px-4 font-mono text-xs text-[#DE4A64]">{errorMsg}</p>
          )}
        </form>

        {/* Live Tracking Status Card */}
        <AnimatePresence mode="wait">
          {result ? (
            <motion.div
              key={result.trackingCode}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-[2rem] border-2 border-[#DE4A64]/45 bg-[#161211] shadow-editorial-lg"
            >
              {/* Top Summary Banner */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE6D8]/12 bg-gradient-to-r from-[#C22F4A]/22 via-[#161211] to-[#161211] p-6 sm:p-8">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-[#C22F4A] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#F7F2EA]">
                      {result.trackingCode}
                    </span>
                    <span className="rounded-full border border-[#EFE6D8]/20 bg-[#0D0B0A] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#EFE6D8]/80">
                      {result.service}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-[#F7F2EA] sm:text-3xl">
                    {result.projectTitle}
                  </h3>
                  <p className="mt-1 text-sm text-[#EFE6D8]/70">
                    Prepared for <strong className="text-[#F7F2EA]">{result.clientName}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-[#EFE6D8]/15 bg-[#0D0B0A] px-5 py-3.5">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#DE4A64]">
                      Completion
                    </p>
                    <p className="font-display text-3xl font-extrabold text-[#F7F2EA]">
                      {result.progress}%
                    </p>
                  </div>
                  <PackageCheck className="h-8 w-8 text-[#DE4A64]" />
                </div>
              </div>

              <div className="p-6 sm:p-8">
                {/* Progress Bar */}
                <div className="mb-8">
                  <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#EFE6D8]/60">
                    <span>Current Stage: {TRACKING_STAGES[result.stageIndex] || 'In Progress'}</span>
                    <span>
                      Stage {result.stageIndex + 1} / {TRACKING_STAGES.length}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#0D0B0A]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(4, result.progress)}%` }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-[#C22F4A] to-[#DE4A64]"
                    />
                  </div>
                </div>

                {/* 6-Stage Milestone Stepper */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const completed = idx < result.stageIndex;
                    const active = idx === result.stageIndex;
                    return (
                      <div
                        key={stage}
                        className={`rounded-2xl border p-3.5 transition ${
                          active
                            ? 'border-[#DE4A64] bg-[#C22F4A]/20 text-[#F7F2EA] shadow-rose-glow'
                            : completed
                              ? 'border-[#EFE6D8]/25 bg-[#0D0B0A] text-[#EFE6D8]'
                              : 'border-[#EFE6D8]/10 bg-[#0D0B0A]/50 text-[#EFE6D8]/40'
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold">0{idx + 1}</span>
                          {completed || (active && result.progress === 100) ? (
                            <CheckCircle2 className="h-4 w-4 text-[#DE4A64]" />
                          ) : active ? (
                            <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-[#DE4A64]" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 opacity-40" />
                          )}
                        </div>
                        <p className="text-xs font-semibold leading-snug">{stage}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Meta Row + Live Note + Delivery Button */}
                <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-7">
                    <div className="rounded-2xl border border-[#EFE6D8]/15 bg-[#0D0B0A] p-5">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#DE4A64]">
                        <Sparkles className="h-3.5 w-3.5" /> Latest Studio Update
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[#EFE6D8]/90 sm:text-base">
                        {result.latestNote || 'Your project is queued and moving on schedule.'}
                      </p>
                      <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#EFE6D8]/45">
                        Last updated:{' '}
                        {new Date(result.updatedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    {result.updates && result.updates.length > 0 && (
                      <div className="rounded-2xl border border-[#EFE6D8]/12 bg-[#0D0B0A]/70 p-5">
                        <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#EFE6D8]/60">
                          Activity Timeline
                        </p>
                        <ul className="space-y-3">
                          {result.updates.map((entry, idx) => (
                            <li
                              key={`${entry.timestamp}-${idx}`}
                              className="border-l-2 border-[#C22F4A]/60 pl-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-[10px] font-bold uppercase text-[#DE4A64]">
                                  {entry.stage}
                                </span>
                                <span className="font-mono text-[9px] text-[#EFE6D8]/45">
                                  {new Date(entry.timestamp).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-[#EFE6D8]/80">{entry.note}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 lg:col-span-5">
                    <div className="flex items-center gap-3 rounded-2xl border border-[#EFE6D8]/12 bg-[#0D0B0A] p-4">
                      <Calendar className="h-5 w-5 text-[#DE4A64]" />
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#EFE6D8]/50">
                          Expected Delivery
                        </p>
                        <p className="text-sm font-semibold text-[#F7F2EA]">
                          {result.eta || 'To be confirmed'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl border border-[#EFE6D8]/12 bg-[#0D0B0A] p-4">
                      <UserCheck className="h-5 w-5 text-[#DE4A64]" />
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#EFE6D8]/50">
                          Assigned Lead
                        </p>
                        <p className="text-sm font-semibold text-[#F7F2EA]">
                          {result.assignedLead || `${config.brandName} Production Team`}
                        </p>
                      </div>
                    </div>

                    {result.deliveryUrl && /^https?:\/\//i.test(result.deliveryUrl) && (
                      <a
                        href={result.deliveryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 flex items-center justify-center gap-2 rounded-2xl bg-[#C22F4A] px-5 py-4 text-xs font-bold uppercase tracking-[0.14em] text-[#F7F2EA] shadow-rose-glow transition hover:-translate-y-0.5 hover:bg-[#DE4A64]"
                      >
                        Open Delivery Files <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            !hasSearched && (
              <motion.div
                key="hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3"
              >
                {[
                  { step: '01', title: 'Private ID Only', desc: 'Your project status is locked to your unique code — no one else can browse it.' },
                  { step: '02', title: 'Live Studio Updates', desc: 'Watch every milestone move from shoot to color grade to final cut.' },
                  { step: '03', title: 'Direct Delivery Link', desc: 'Access your final Drive or frame-review link right inside this tracker.' },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-[#EFE6D8]/12 bg-[#161211]/70 p-5"
                  >
                    <span className="font-mono text-[10px] font-bold text-[#DE4A64]">
                      {item.step}
                    </span>
                    <p className="mt-1.5 font-display text-base font-bold text-[#F7F2EA]">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#EFE6D8]/60">{item.desc}</p>
                  </div>
                ))}
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
