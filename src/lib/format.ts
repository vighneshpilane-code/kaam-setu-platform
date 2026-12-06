import type { LocaleCode } from "@/lib/types";

const INTL_LOCALE_MAP: Record<LocaleCode, string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
};

/**
 * Formats currency in Indian numbering style (e.g., ₹1,25,000 or ₹1.25 lakh).
 */
export function formatInr(amount: number, locale: LocaleCode = "en", compact = false): string {
  const intlLocale = INTL_LOCALE_MAP[locale] ?? "en-IN";
  if (compact && Math.abs(amount) >= 100_000) {
    const lakhs = amount / 100_000;
    const crores = amount / 10_000_000;
    if (Math.abs(crores) >= 1) {
      return `₹${new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 }).format(crores)} Cr`;
    }
    return `₹${new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 }).format(lakhs)} L`;
  }
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateLocalized(iso: string, locale: LocaleCode = "en"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatRelativeTimeLocalized(iso: string, locale: LocaleCode = "en"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffSec = Math.round((date.getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(INTL_LOCALE_MAP[locale], { numeric: "auto" });
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  return rtf.format(Math.round(diffSec / 86400), "day");
}

export function pluralizeJobs(count: number, locale: LocaleCode = "en"): string {
  const pr = new Intl.PluralRules(INTL_LOCALE_MAP[locale]);
  const rule = pr.select(count);
  if (locale === "hi") return `${count} काम`;
  if (locale === "mr") return `${count} कामे`;
  return rule === "one" ? `${count} job` : `${count} jobs`;
}

/**
 * Sorts strings alphabetically respecting Devanagari & English collation.
 */
export function sortLocalizedStrings(items: string[], locale: LocaleCode = "hi"): string[] {
  const collator = new Intl.Collator(INTL_LOCALE_MAP[locale], { sensitivity: "base" });
  return [...items].sort((a, b) => collator.compare(a, b));
}
