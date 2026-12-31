import { expect, it } from 'vitest'
import { simpleAtlas, styleResolution } from '../../src/lib/styles'
import { catalogOf } from '../../src/lib/coverage'
import { ctx, land, answer, PLACES } from '../fixtures/atlas-world'
import { figureAt, figureChangeYears } from '../../src/lib/figure'
import { buildObserver, informationTier, type LocalCtx, type Evidence } from '../../src/lib/local'
import { lifeOf, whyEnded } from '../../src/lib/knowledge/explain'
import { MODEL } from '../../src/lib/knowledge/model'
import type { Pos } from '../../src/lib/settlement'
import type { RoleId } from '../../src/lib/roles'

const classic = { ...ctx, classic: true }
const here = (pos: Pos, year: number, role: RoleId, evidence: Evidence = 'reconstruction', context: LocalCtx = classic) =>
  figureAt(context, land, pos, year, role, evidence, 'en', null, false).observer!

it('retains a local homeland name over the atlas period break with no further relay', () => {
  const pos = PLACES['Cape Town'], id = 'area-madagascar'
  const first = here(pos, 1801, 'commoner'), last = here(pos, 1830, 'commoner'), after = here(pos, 1831, 'commoner')
  expect(first.remembered.get(id)).toMatchObject({ lastYear: 1800, tier: 'hypothetical', state: 'witnesses' })
  expect(first.resolution.features.get(id)?.dimensions).toEqual(['existence'])
  expect(first.networks.some(n => n.id === 'indian-ocean')).toBe(false)
  expect(lifeOf(classic, first, id).flatMap(f => f.refs)).toContain('kn-cape-slavery')
  expect(last.remembered.has(id)).toBe(true)
  expect(after.remembered.has(id)).toBe(false)
  expect(whyEnded(classic, last, after, id).values?.n).toBe('30')
  expect(figureChangeYears(classic, land, pos, 'commoner')).toContain(1831)
  expect(buildObserver(classic, first.zone, 1801, 'commoner', 'reconstruction', 'en').remembered.size).toBe(0)
  expect(here(pos, 1801, 'commoner', 'attested').remembered.size).toBe(0)
  expect(here(pos, 1801, 'commoner', 'reconstruction', { ...classic, access: 'restricted' }).remembered.size).toBe(0)
})

it('allows a named family link in Montreal, with neither ongoing transatlantic trade nor inherited state records', () => {
  const pos = { lon: -73.57, lat: 45.5 }, id = 'area-gaul-france'
  const family = here(pos, 1764, 'commoner')
  expect(family.remembered.get(id)?.holder.zone.id).toBe('new-france')
  expect(lifeOf(classic, family, id).flatMap(f => f.refs)).toContain('kn-quebec-heritage')
  expect(here(pos, 1764, 'official').remembered.has(id)).toBe(false)
  expect(here(pos, 1794, 'commoner').remembered.has(id)).toBe(false)
  expect(figureChangeYears(classic, land, pos, 'commoner')).toContain(1794)
  const lost = { ...MODEL, losses: [{ ...MODEL.losses[0], from: 1764, targets: ['gaul-france'], site: { ...MODEL.losses[0].site!, ...pos } }] }
  expect(here(pos, 1764, 'commoner', 'reconstruction', { ...classic, model: lost }).suppressed[0]?.featureId).toBe(id)
})

it('checks the actual holder, role and area before carrying a sustained report', () => {
  const lima = { lon: -77.04, lat: -12.05 }
  expect(answer(here(lima, 1801, 'merchant'), 'iberia')).toBe('hypothetical memory')
  expect(here(lima, 1801, 'official').remembered.has('area-iberia')).toBe(false) // current letter first
  expect(here(lima, 1801, 'commoner', 'reconstruction', { ...classic, access: 'connected' }).remembered.has('area-iberia')).toBe(false)
  // The settlements outline for the early US reaches modern Toronto, a different regional model.
  expect(here({ lon: -79.38, lat: 43.65 }, 1801, 'official').remembered.size).toBe(0)
  expect(here(PLACES.Delhi, 1801, 'merchant').remembered.size).toBe(0)
})

it('uses dated, local evidence to cross the calendar boundary without extending trade networks', () => {
  const pos = { lon: 106.83, lat: -6.18 }
  for (const context of [classic, ctx]) {
    const view = (p: Pos, year: number, role: RoleId) => here(p, year, role, 'reconstruction', context)
    for (const year of [1800, 1801]) {
      const o = view(pos, year, 'merchant')
      expect(o.channels.some(c => c.id === 'batavia-arrivals')).toBe(true)
      expect(lifeOf(context, o, 'area-south-china').flatMap(f => f.refs)).toContain('kn-shimada-batavia')
    }
    const after = view(pos, 1801, 'merchant')
    expect(after.networks.some(n => n.id === 'indian-ocean')).toBe(false)
    expect(after.horizon).toBeNull()
    expect(view(pos, 1801, 'commoner').resolution.features.has('area-south-china')).toBe(false)
    expect(view({ ...pos, lon: 107.1 }, 1801, 'merchant').channels.some(c => c.id === 'batavia-arrivals')).toBe(false)
    expect(view(pos, 1821, 'merchant').channels.some(c => c.id === 'batavia-arrivals')).toBe(false)
  }
})

const coast = 'area-swahili-coast'
const highlands = { lon: 47.51, lat: -18.88 }
const island = [highlands, { lon: 44.28, lat: -20.28 }, { lon: 46.33, lat: -15.71 },
  { lon: 48.24, lat: -21.596 }, { lon: 43.316, lat: -22.587 }, { lon: 49.4, lat: -18.15 }, { lon: 50.105, lat: -13.809 }]

it('keeps only the Swahili coast estimate across the change of model on Madagascar', () => {
  for (const pos of island) for (const role of ['merchant', 'official', 'scholar'] as const) {
    const before = here(pos, 1799, role)
    expect(answer(before, 'swahili-coast')).toBe('hypothetical network')
    for (const year of [1800, 1801, 1831, 1861]) {
      const o = here(pos, year, role)
      expect([...o.resolution.features.keys()].sort()).toEqual(['area-madagascar', coast])
      expect(answer(o, 'swahili-coast')).toBe('hypothetical information')
      expect(o.resolution.features.get(coast)?.dimensions).toEqual(['existence'])
      if (year > 1800) expect(o.networks).toEqual([])
    }
  }
})

it('does not turn a port report into continental knowledge, a new audience, or attestation', () => {
  for (const context of [classic, ctx]) {
    const at = (role: RoleId, access: LocalCtx['access'] = 'baseline', evidence: Evidence = 'reconstruction') =>
      here(highlands, 1801, role, evidence, { ...context, access })
    const o = at('merchant')
    expect(o.horizon).toBeNull()
    expect(lifeOf(context, o, coast).flatMap(f => f.refs)).toEqual(['kn-campbell-channel', 'kn-rijke-mahajanga'])
    for (const role of ['commoner', 'traveller'] as const) {
      expect(at(role).resolution.features.has(coast)).toBe(false)
      expect(at(role, 'connected').resolution.features.has(coast)).toBe(false)
    }
    for (const role of ['official', 'scholar', 'merchant'] as const) {
      expect(at(role, 'baseline', 'attested').resolution.features.has(coast)).toBe(false)
      expect(at(role, 'restricted').channels.some(c => c.nameOnly && informationTier(c, role, 'restricted'))).toBe(false)
    }
  }
  expect(here(highlands, 1801, 'merchant', 'reconstruction', { ...classic, access: 'restricted' }).resolution.features.has(coast)).toBe(false)
})

it('ends direct support in 1861 and allows just one generation of fading local recall', () => {
  const at = (year: number) => here(highlands, year, 'merchant')
  const last = at(1891)
  expect(last.remembered.get(coast)).toMatchObject({ lastYear: 1861, age: 30, tier: 'hypothetical' })
  expect(lifeOf(classic, last, coast).flatMap(f => f.refs)).toContain('kn-campbell-channel')
  const ink = (year: number) => {
    const r = at(year).resolution
    return simpleAtlas(styleResolution(r, 'light', undefined, catalogOf(ctx.geometry)), r, 'light').get(coast)!.opacity
  }
  expect(ink(1862)).toBeGreaterThan(ink(1876))
  expect(ink(1876)).toBeGreaterThan(ink(1891))
  expect(ink(1891)).toBeGreaterThan(0)
  expect(at(1892).resolution.features.has(coast)).toBe(false)
  expect(whyEnded(classic, last, at(1892), coast).key).toBe('gapFadedGuess')
  expect(figureChangeYears(classic, land, highlands, 'merchant')).toEqual(expect.arrayContaining([1800, 1801, 1862, 1892]))
})

it('requires a cited direct link, rejects material alone, and honours local loss', () => {
  const id = 'area-nile-egypt', pos = PLACES.Rome
  const at = (year: number, model = MODEL) => here(pos, year, 'merchant', 'reconstruction', { ...classic, model })
  const kept = at(1801).remembered.get(id)!
  expect(kept).toMatchObject({ lastYear: 1800, tier: 'hypothetical', state: 'witnesses' })
  expect(at(1801).networkContacts).toEqual([])
  expect(at(1830).remembered.has(id)).toBe(true)
  expect(at(1831).resolution.features.has(id)).toBe(false)
  const basis = kept.held.primary.claim.recon!
  const changed = structuredClone(MODEL)
  const leg = changed.legs[basis.networkId!].legs[basis.legIndices![0]]
  leg.scope = 'material'
  expect(at(1801, changed).remembered.has(id)).toBe(false)
  const uncited = structuredClone(MODEL)
  delete uncited.legs[basis.networkId!].legs[basis.legIndices![0]].refs
  expect(at(1801, uncited).remembered.has(id)).toBe(false)
  const loss = { ...MODEL.losses[0], from: 1801, to: 1810, roles: undefined, targets: [id], site: { ...MODEL.losses[0].site!, ...pos, radiusKm: 1 } }
  expect(at(1801, { ...MODEL, losses: [loss] }).suppressed.map(s => s.featureId)).toContain(id)
})
