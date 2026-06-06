/**
 * Tiny locale-aware formatters backed by the standard Intl API.
 *
 * We don't ship message catalogs yet (PRODUCT.md is English-only today)
 * but using Intl now means dates, numbers, plurals, and relative times
 * already pick up the user's browser locale without any caller-side
 * `'en-US'` hardcoding. When real i18n lands later, only the strings
 * need to flow through a translator — the formatters stay the same.
 */

// ── Plurals ─────────────────────────────────────────────────────────────────

/**
 * Format a count with the right plural form.
 *
 *   formatPlural(1, 'project', 'projects')  -> "1 project"
 *   formatPlural(3, 'project', 'projects')  -> "3 projects"
 *
 * Uses `Intl.PluralRules` so future translations can drop in plural maps
 * (e.g. Russian has 4 plural forms) without changing call sites.
 */
export function formatPlural(
  count: number,
  one: string,
  other: string,
  locale?: string,
): string {
  const rules = new Intl.PluralRules(locale);
  const cat = rules.select(count);
  // English uses "one" and "other"; other languages map to the same fallback
  // for now. Replace with a Map<PluralCategory, string> once we translate.
  const word = cat === 'one' ? one : other;
  return `${count.toLocaleString(locale)} ${word}`;
}

// ── Relative time ───────────────────────────────────────────────────────────

const RELATIVE_DIVISIONS: Array<{
  amount: number;
  unit: Intl.RelativeTimeFormatUnit;
}> = [
  { amount: 60, unit: 'second' },
  { amount: 60, unit: 'minute' },
  { amount: 24, unit: 'hour' },
  { amount: 7, unit: 'day' },
  { amount: 4.34524, unit: 'week' },
  { amount: 12, unit: 'month' },
  { amount: Number.POSITIVE_INFINITY, unit: 'year' },
];

/**
 * "2 hours ago" / "in 3 days" / "yesterday" — locale-aware.
 *
 * Beats hand-rolled `${n} hour${n>1?'s':''} ago` strings because:
 *  - It uses the user's actual locale, not 'en-US'
 *  - It picks the right unit (seconds vs minutes vs days) automatically
 *  - It handles plural rules for languages that have more than two forms
 */
export function formatRelativeTime(
  date: Date | string | number,
  locale?: string,
): string {
  const target = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  let duration = (target.getTime() - Date.now()) / 1000;
  for (const division of RELATIVE_DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      return formatter.format(Math.round(duration), division.unit);
    }
    duration /= division.amount;
  }
  return formatter.format(Math.round(duration), 'year');
}

// ── Dates ───────────────────────────────────────────────────────────────────

/**
 * "Mar 14" / "14 Mar" / "3月14日" — locale-aware short date.
 */
export function formatShortDate(
  date: Date | string | number,
  locale?: string,
): string {
  const target = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  if (Number.isNaN(target.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
  }).format(target);
}

/**
 * "March 14, 2026" — locale-aware long date for headers.
 */
export function formatLongDate(
  date: Date | string | number,
  locale?: string,
): string {
  const target = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  if (Number.isNaN(target.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(target);
}

// ── Currency / numbers ──────────────────────────────────────────────────────

/**
 * Format an amount in the project's billing currency (default USD).
 * Picks up the user's locale grouping (`1,000` vs `1.000` vs `1 000`).
 */
export function formatCurrency(
  amount: number,
  currency: string = 'USD',
  locale?: string,
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Plain integer formatting with locale-aware grouping.
 */
export function formatNumber(value: number, locale?: string): string {
  return new Intl.NumberFormat(locale).format(value);
}
