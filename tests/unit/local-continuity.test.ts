import { expect, it } from 'vitest'
import { ctx, land, answer, PLACES } from '../fixtures/atlas-world'
import { figureAt, figureChangeYears } from '../../src/lib/figure'
import { buildObserver, type LocalCtx, type Evidence } from '../../src/lib/local'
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
