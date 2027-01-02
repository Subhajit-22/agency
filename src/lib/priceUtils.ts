export interface PriceRange {
  min: number;
  max: number;
  isRange: boolean;
}

/** Parses single prices ("6500", "₹6,500") or ranges ("100-500", "₹5,000 – ₹12,000"). */
export function parsePriceRange(raw: number | string | undefined | null): PriceRange {
  if (typeof raw === 'number') {
    const n = Number.isFinite(raw) && raw >= 0 ? Math.round(raw) : 0;
    return { min: n, max: n, isRange: false };
  }
  const str = String(raw || '').trim();
  if (!str) return { min: 0, max: 0, isRange: false };

  // Split on hyphen (-), en-dash (–), or em-dash (—)
  const parts = str.split(/\s*[-–—]\s*/).filter(Boolean);
  if (parts.length >= 2) {
    const a = Number.parseInt(parts[0].replace(/[^\d]/g, ''), 10);
    const b = Number.parseInt(parts[1].replace(/[^\d]/g, ''), 10);
    const min = Number.isFinite(a) ? a : 0;
    const max = Number.isFinite(b) ? b : min;
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    return { min: lo, max: hi, isRange: lo !== hi };
  }

  const single = Number.parseInt(str.replace(/[^\d]/g, ''), 10);
  const val = Number.isFinite(single) && single >= 0 ? single : 0;
  return { min: val, max: val, isRange: false };
}

/** Formats a stored price (number or range string) without doubling the currency symbol. */
export function formatPriceDisplay(raw: number | string, symbol = '₹'): string {
  if (typeof raw === 'number') {
    return `${symbol}${raw.toLocaleString('en-IN')}`;
  }
  const str = String(raw || '').trim();
  if (!str) return `${symbol}0`;

  // If it's a pure numeric string, format with en-IN commas
  if (/^\d+$/.test(str)) {
    return `${symbol}${Number(str).toLocaleString('en-IN')}`;
  }

  // Normalize range with en-IN commas when clean digits-hyphen-digits (e.g. "100-500" -> "₹100–500")
  const clean = str.replace(/^[₹$€£]\s*/, '');
  const rangeMatch = clean.match(/^([\d,]+)\s*([-–—])\s*[₹$€£]?\s*([\d,]+)$/);
  if (rangeMatch) {
    const a = Number(rangeMatch[1].replace(/,/g, ''));
    const b = Number(rangeMatch[3].replace(/,/g, ''));
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return `${symbol}${a.toLocaleString('en-IN')} – ${b.toLocaleString('en-IN')}`;
    }
  }

  return str.startsWith(symbol) ? str : `${symbol}${clean}`;
}

/** Formats a computed min/max estimate total cleanly. */
export function formatRangeTotal(min: number, max: number, symbol = '₹'): string {
  if (min === max) return `${symbol}${min.toLocaleString('en-IN')}`;
  return `${symbol}${min.toLocaleString('en-IN')} – ${max.toLocaleString('en-IN')}`;
}
