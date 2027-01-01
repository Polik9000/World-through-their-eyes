import definitions from '../../data/settlement/modern-horizons.json'
import type { Loaded } from './data'
import { isRole } from './roles'
import { canonicalPoint, inAnyRing, isLand, isleAt, type Pos } from './settlement'
import { isValidYear, MIN_YEAR, MAX_YEAR } from './years'

export const choiceKey = 'wtte-analytics-v1'
const lifetime = 180 * 86400000
const path = '/World-through-their-eyes/'
export type Consent = 'pending' | 'allow' | 'deny' | 'blocked' | 'unavailable'
type Feature = 'globe' | 'compare' | 'worldview' | 'gallery' | 'journey'
const regions = new Map(definitions.flatMap(r => r.areas.map(id => [id, r.id.slice('horizon-'.length)] as const)))

// Use the atlas' existing land mask and continent groups. Never guess across a boundary.
export function continent({ settlement, land }: Pick<Loaded, 'settlement' | 'land'>, point: Pos) {
  const pos = canonicalPoint(point)
  const island = isleAt(settlement, pos)
  if (island) return regions.get(island.areaId)
  if (!isLand(land, pos)) return
  if (pos.lat < -60) return 'antarctica'
  const matches = new Set(settlement.areas.filter(a => inAnyRing([a.polygon], pos)).map(a => regions.get(a.id)))
  if (matches.size === 1) return [...matches][0]
}

export function period(year: number) {
  if (!isValidYear(year) || year < MIN_YEAR || year > MAX_YEAR) return
  if (year < 0) return 'bce'
  if (year < 500) return '1-499'
  if (year < 1500) return '500-1499'
  if (year < 1800) return '1500-1799'
  if (year < 1900) return '1800-1899'
  if (year < 2000) return '1900-1999'
  return '2000-plus'
}

export function createAnalytics(site?: string) {
  const seen = new Set<string>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let disabled = false
  function status(): Consent {
    if (!site || !/^[a-z0-9][a-z0-9-]{0,48}[a-z0-9]$/.test(site) ||
        location.origin !== 'https://polik9000.github.io' ||
        (location.pathname !== path && location.pathname !== path + 'index.html')) return 'unavailable'
    const blocked = navigator.doNotTrack === '1' || ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)
    if (disabled) return 'unavailable'
    try {
      const raw = localStorage.getItem(choiceKey)
      if (blocked) {
        // Turning a privacy signal off later must not revive an old grant.
        if (raw?.startsWith('allow:')) localStorage.removeItem(choiceKey)
        return 'blocked'
      }
      if (!raw) return 'pending'
      const match = /^(allow|deny):(\d+)$/.exec(raw)
      const age = Date.now() - Number(match?.[2])
      if (match && age >= 0 && age < lifetime) return match[1] as 'allow' | 'deny'
      localStorage.removeItem(choiceKey)
      return 'pending'
    } catch { return 'unavailable' }
  }

  // Check again on every send, including after a delay or withdrawal in another tab.
  function send(name = path) {
    if (status() !== 'allow' || seen.has(name)) return
    if (name !== 'link-copied') seen.add(name)
    const params = new URLSearchParams({ p: name, rnd: String(Date.now()) })
    if (name !== path) params.set('e', '1')
    void fetch(`https://${site}.goatcounter.com/count?${params}`, {
      mode: 'no-cors', referrerPolicy: 'no-referrer', credentials: 'omit',
      cache: 'no-store',
    }).catch(() => { /* An offline or blocked counter must never affect the map. */ })
  }
  function cancel() { clearTimeout(timer) }
  return {
    status, cancel,
    choose(choice: 'allow' | 'deny') {
      cancel()
      const current = status()
      if (current === 'unavailable' || current === 'blocked') return
      try {
        if (choice === 'deny') localStorage.removeItem(choiceKey)
        localStorage.setItem(choiceKey, choice + ':' + Date.now())
      } catch { disabled = true }
    },
    visit() { send() },
    feature(name: Feature) { send('use-' + name) },
    copied() { send('link-copied') },
    role(id: string) { if (isRole(id)) send('role-' + id) },
    place(data: Loaded, point: Pos) {
      if (status() !== 'allow') return
      const region = continent(data, point)
      if (region) send('continent-' + region)
    },
    year(year: number) {
      cancel()
      if (status() !== 'allow') return
      const group = period(year)
      if (group) timer = setTimeout(() => send('period-' + group), 800)
    },
  }
}

export const analytics = createAnalytics(import.meta.env.PROD ? import.meta.env.VITE_GOATCOUNTER_SITE : undefined)
