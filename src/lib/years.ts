/**
 * Year handling. Convention: signed integers with NO year 0 (…, -2 = 2 BCE, -1 = 1 BCE, 1 = 1 CE, 2 = 2 CE).
 * This matches historians' usage. Arithmetic across the BCE/CE boundary must go through addYears/yearsBetween.
 */
export const MIN_YEAR = -3000
export const MAX_YEAR = 2026

export function isValidYear(y: unknown): y is number {
  return typeof y === 'number' && Number.isInteger(y) && y !== 0
}

/** Astronomical year number (…, -1 -> 0 for 1 BCE, 1 -> 1): continuous, so safe for arithmetic. */
export const toAstronomical = (y: number): number => (y < 0 ? y + 1 : y)
export const fromAstronomical = (a: number): number => (a <= 0 ? a - 1 : a)

/** Number of years from a to b (b - a), correct across the BCE/CE boundary. */
export const yearsBetween = (a: number, b: number): number => toAstronomical(b) - toAstronomical(a)

/** Add n years, skipping the non-existent year 0. */
export const addYears = (y: number, n: number): number => fromAstronomical(toAstronomical(y) + n)

export const clampYear = (y: number, min = MIN_YEAR, max = MAX_YEAR): number => Math.min(max, Math.max(min, y))

let locale: 'en' | 'cs' = 'en'
/** Display language for era labels. Set once by the app shell; the default stays English so data tools and tests are unaffected. */
export const setYearLocale = (l: 'en' | 'cs') => { locale = l }
export function formatYear(y: number, opts: { era?: 'long' | 'short' } = {}): string {
  if (!isValidYear(y)) return '—'
  const bce = y < 0
  const n = Math.abs(y)
  if (locale === 'cs') return `${n} ${bce ? 'př. n. l.' : 'n. l.'}`
  return `${n} ${bce ? 'BCE' : opts.era === 'long' ? 'CE' : 'CE'}`
}

/** Parse "440 BCE", "-440", "44 bc", "1492", "1492 CE", "AD 1492", "1492 AD". Returns null if invalid or year 0. */
export function parseYear(text: string, defaultEra: 'BCE' | 'CE' = 'CE'): number | null {
  // Czech era suffixes ("př. n. l.", "př. Kr.", "n. l.") are accepted next to the English ones.
  const s = text.trim().toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').replace(/\bp[řr] ?(n ?l|kr)\b/g, 'bce').replace(/\b(n ?l|po ?kr)\b/g, 'ce').trim()
  if (!s) return null
  const m = s.match(/^(?:(ad|ce|bc|bce)\s*)?([+-]?)(\d{1,5})\s*(ad|ce|bc|bce)?$/)
  if (!m) return null
  const era1 = m[1], sign = m[2], num = parseInt(m[3], 10), era2 = m[4]
  if (era1 && era2) return null
  const era = era1 || era2
  if (num === 0) return null
  let neg = sign === '-'
  if (era === 'bc' || era === 'bce') { if (sign === '-') return null; neg = true }
  else if (era === 'ad' || era === 'ce') { if (sign === '-') return null; neg = false }
  else if (!sign && defaultEra === 'BCE') neg = true
  return neg ? -num : num
}

/** Convert a 0..1 slider position into a year (skipping year 0). */
export function sliderToYear(t: number, min = MIN_YEAR, max = MAX_YEAR): number {
  const a = Math.round(toAstronomical(min) + t * (toAstronomical(max) - toAstronomical(min)))
  return fromAstronomical(a)
}
export function yearToSlider(y: number, min = MIN_YEAR, max = MAX_YEAR): number {
  return (toAstronomical(y) - toAstronomical(min)) / (toAstronomical(max) - toAstronomical(min))
}
