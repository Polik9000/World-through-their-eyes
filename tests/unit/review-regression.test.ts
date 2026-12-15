// Regression tests for the review of PR #16. Each block reproduces a defect found in the first version (it fails on e818579) and guards its fix.
import { describe, expect, it } from 'vitest'
// @ts-expect-error node builtin without types in the app tsconfig
import * as fs from 'node:fs'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
import { buildIndex, resolveKnowledge } from '../../src/lib/resolve'
import { attestationDate, buildObserver, observerFromId, localIdOf, type LocalCtx } from '../../src/lib/local'
import { activeAt, areaOf, isLand, locate, nearestHabitable, zoneOf, type Land, type Settlement } from '../../src/lib/settlement'
import type { Atlas } from '../../src/lib/types'

const raw = normalise(loadRaw()) as Record<string, unknown>
const atlas = raw as unknown as Atlas
const index = buildIndex(atlas)
const geo = JSON.parse(fs.readFileSync('public/data/geometry.json', 'utf8')) as GeoJSON.FeatureCollection
const S = JSON.parse(fs.readFileSync('public/data/settlement.json', 'utf8')) as Settlement
const land = JSON.parse(fs.readFileSync('public/data/land.json', 'utf8')) as Land
const ctx: LocalCtx = { index, S, geometry: geo }
const at = (lon: number, lat: number, y: number) => locate(S, land, { lon, lat }, y)
const memberId = (m: unknown): string => (typeof m === 'string' ? m : (m as { area: string }).area)
const recon = (o: ReturnType<typeof buildObserver>) => [...o.resolution.features.values()].filter((f) => f.status === 'reconstructed')
const firstYear = (areaId: string) => Math.min(...areaOf(S, areaId)!.phases.map((p) => p.from))

describe('1. open ocean never produces a local inhabitant', () => {
  it.each([
    ['east Polynesia, between the island groups', -130, -18, 1500], ['Hawaii rectangle, north of the islands', -157, 20.2, 1300],
    ['between Iceland and the Faroes', -15, 63.5, 1000], ['Melanesia, open Coral Sea side', 165, -10, 500], ['Fiji–Samoa sea', 172, -12, 500],
    ['central Micronesia sea', 160, 12, 1200], ['Antilles, Atlantic side', -70, 25, 1400],
  ])('%s is open sea', (_n, lon, lat, y) => { expect(at(lon, lat, y).status).toBe('ocean') })
  it('every point of every island:true rectangle is habitable only if it is an island (sweep)', () => {
    const bad: string[] = []
    for (const a of S.areas.filter((x) => x.island)) {
      const [w, s, e, n] = a.bbox
      for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) {
        const p = { lon: w + ((e - w) * i) / 24, lat: s + ((n - s) * j) / 24 }
        if (!areaPoly(a.polygon, p)) continue
        const r = locate(S, land, p, 1500)
        if (r.status === 'ok' && !isLand(land, p) && !nearIsland(p)) bad.push(`${a.id}@${p.lon.toFixed(1)},${p.lat.toFixed(1)}`)
      }
    }
    expect(bad.slice(0, 10)).toEqual([])
    // an island rectangle is mostly sea: only a small share of its grid may be habitable
    for (const a of S.areas.filter((x) => x.island && ['eastern-polynesia', 'micronesia', 'melanesia', 'western-polynesia'].includes(x.id))) {
      const [w, s, e, n] = a.bbox; let ok = 0, tot = 0
      for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) { tot++; if (locate(S, land, { lon: w + ((e - w) * i) / 24, lat: s + ((n - s) * j) / 24 }, 1500).status === 'ok') ok++ }
      expect(ok / tot, a.id).toBeLessThan(0.12)
    }
  })
  it('real islands are inhabited from their settlement date and not before', () => {
    expect(at(-171.7, -13.9, 500).status).toBe('ok') // Upolu, Samoa (missing from the coarse land mask)
    expect(at(151.8, 7.4, 1000).status).toBe('ok') // Chuuk
    expect(at(-145.6, -16.3, 1200).status).toBe('ok') // Fakarava, an atoll
    expect(at(-155.5, 19.6, 1200).status).toBe('ok') // Hawai'i island
    const early = at(-155.5, 19.6, 500); expect(early.status).toBe('uninhabited')
    expect(at(-109.35, -27.12, 500).status).toBe('uninhabited') // Rapa Nui before settlement
    expect(at(175, -38, 1000).status).toBe('uninhabited') // Aotearoa before ~1250
  })
  it('the nearest habitable place offered from open sea is a real island or shore', () => {
    const n = nearestHabitable(S, land, { lon: -130, lat: -18 }, 1500)
    expect(n).not.toBeNull()
    expect(locate(S, land, n!, 1500).status).toBe('ok')
  })
  it('map shapes of island areas are not the whole rectangle', () => {
    for (const a of S.areas.filter((x) => x.island)) {
      const f = geo.features.find((g) => g.id === `area-${a.id}`); expect(f, a.id).toBeTruthy()
      const [w, s, e, n] = a.bbox, rectArea = (e - w) * (n - s)
      expect(geoArea(f!.geometry) / rectArea, a.id).toBeLessThan(0.6)
    }
  })
})
function nearIsland(p: { lon: number; lat: number }) { return ((S as unknown as { islands?: { lon: number; lat: number; radiusKm: number }[] }).islands ?? []).some((i) => hav(p, i) <= i.radiusKm + 1) }
function hav(a: { lon: number; lat: number }, b: { lon: number; lat: number }) { const r = Math.PI / 180, dl = (b.lon - a.lon) * r, f1 = a.lat * r, f2 = b.lat * r; return 6371 * Math.acos(Math.min(1, Math.sin(f1) * Math.sin(f2) + Math.cos(f1) * Math.cos(f2) * Math.cos(dl))) }
function areaPoly(r: number[][], p: { lon: number; lat: number }) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > p.lat !== yj > p.lat && p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi) c = !c } return c }
function geoArea(g: GeoJSON.Geometry) { const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []; let t = 0; for (const p of polys) { const ring = p[0]; let a = 0; for (let i = 0; i + 1 < ring.length; i++) a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]; t += Math.abs(a) / 2 } return t }

describe('2. exchange networks never include places before they were settled', () => {
  it('every member area of every network is settled when the network includes it', () => {
    const bad: string[] = []
    for (const n of S.networks) for (const k of ['core', 'extended'] as const) for (const m of n[k] as unknown[]) {
      const id = memberId(m), from = typeof m === 'object' && (m as { from?: number }).from != null ? Math.max((m as { from: number }).from, n.from) : n.from
      if (firstYear(id) > from) bad.push(`${n.id}/${k}/${id}: network member from ${from}, area settled ${firstYear(id)}`)
    }
    expect(bad).toEqual([])
  })
  it('a Samoan in 600 knows nothing of Hawaii through the Pacific network; in 1100 at most a hypothesis', () => {
    const z = zoneOf(S, (at(-171.7, -13.9, 600) as { primary: { id: string } }).primary.id)!
    const o600 = buildObserver(ctx, z, 600, 'merchant', 'reconstruction', 'en', { lon: -171.7, lat: -13.9 })
    expect(o600.resolution.features.has('area-hawaii')).toBe(false); expect(o600.resolution.features.has('area-new-zealand')).toBe(false)
    const z1100 = zoneOf(S, (at(-171.7, -13.9, 1100) as { primary: { id: string } }).primary.id)!
    const f = buildObserver(ctx, z1100, 1100, 'merchant', 'reconstruction', 'en', { lon: -171.7, lat: -13.9 }).resolution.features.get('area-hawaii')
    if (f) expect(f.tier).toBe('hypothetical')
  })
})

describe('3. the knowledge of a reconstructed person depends on where the figure stands', () => {
  // a vast regional model: eastern Siberia, 3000+ km from side to side
  const sahara = (lon: number, lat = 62) => { const r = at(lon, lat, 500); if (r.status !== 'ok') throw new Error('no zone'); return r.primary }
  const ids = (o: ReturnType<typeof buildObserver>) => recon(o).map((f) => `${f.featureId}:${f.tier}`).sort()
  it('two people of the same society 1500+ km apart reconstruct different knowledge', () => {
    const w = { lon: 100, lat: 62 }, e = { lon: 150, lat: 62 }
    expect(sahara(100).id).toBe(sahara(150).id)
    const a = buildObserver(ctx, sahara(100), 500, 'commoner', 'reconstruction', 'en', w), b = buildObserver(ctx, sahara(150), 500, 'commoner', 'reconstruction', 'en', e)
    expect(ids(a)).not.toEqual(ids(b))
  })
  it('a small move does not make the picture jump', () => {
    const z = sahara(120)
    let prev = ids(buildObserver(ctx, z, 500, 'commoner', 'reconstruction', 'en', { lon: 120, lat: 62 })), maxFlip = 0
    for (let i = 1; i <= 120; i++) {
      const cur = ids(buildObserver(ctx, z, 500, 'commoner', 'reconstruction', 'en', { lon: 120 + i * 0.05, lat: 62 }))
      const flips = prev.filter((x) => !cur.includes(x)).length + cur.filter((x) => !prev.includes(x)).length
      maxFlip = Math.max(maxFlip, flips); prev = cur
    }
    expect(maxFlip).toBeLessThanOrEqual(2)
  })
})

describe('4. a historical individual is not the typical member of the profession', () => {
  it('no personally experienced or documented claim reaches a scholar or official as documented knowledge', () => {
    const bad: string[] = []
    for (const z of S.zones.filter((q) => q.documentedPerspectiveId)) {
      const y = Math.min(Math.max(Math.round((z.from + z.to) / 2), z.from), z.to) || 1
      for (const role of ['scholar', 'official', 'merchant'] as const) {
        const o = buildObserver(ctx, z, y, role, 'attested', 'en', undefined)
        for (const f of o.resolution.features.values()) if (f.status === 'documented' && /^personally_/.test(f.primary.claim.attribution)) bad.push(`${z.id}/${role}/${f.featureId}`)
      }
    }
    expect(bad.slice(0, 10)).toEqual([])
  })
  it('modelled entries carry no invented first-attestation date and no bibliographic citation as direct evidence', () => {
    const z = (at(12.5, 41.9, 100) as { primary: Parameters<typeof buildObserver>[1] }).primary
    const o = buildObserver(ctx, z, 100, 'scholar', 'reconstruction', 'en', { lon: 12.5, lat: 41.9 })
    const r = recon(o); expect(r.length).toBeGreaterThan(0)
    for (const f of r) { expect(attestationDate(f.primary.claim)).toBeNull(); expect(f.primary.claim.citations).toEqual([]) }
  })
  it('strict mode holds nothing reconstructed or individual-only', () => {
    const z = (at(12.5, 41.9, 100) as { primary: Parameters<typeof buildObserver>[1] }).primary
    const o = buildObserver(ctx, z, 100, 'scholar', 'attested', 'en', { lon: 12.5, lat: 41.9 })
    expect(recon(o)).toEqual([])
    expect(o.counts.probable + o.counts.hypothetical).toBe(0)
  })
})

describe('5. observerFromId respects the validity of the zone', () => {
  it('returns null outside the years the zone is modelled', () => {
    const z = S.zones.find((q) => !q.generic && q.from > -2000 && q.to < 1700)!
    expect(observerFromId(ctx, localIdOf(z.id), z.from - 1 === 0 ? -1 : z.from - 1, 'commoner', 'reconstruction', 'en')).toBeNull()
    expect(observerFromId(ctx, localIdOf(z.id), z.to + 1 === 0 ? 1 : z.to + 1, 'commoner', 'reconstruction', 'en')).toBeNull()
    const y = z.from === -1 ? 1 : z.from
    expect(activeAt(z, y)).toBe(true)
    expect(observerFromId(ctx, localIdOf(z.id), y, 'commoner', 'reconstruction', 'en')).not.toBeNull()
  })
})
void resolveKnowledge
