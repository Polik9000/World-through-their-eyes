// The knowledge model on the real data: the cases of tests/fixtures/history-cases.ts, and distances on the ground.
// Reasons for the rules themselves are in docs/KNOWLEDGE_DIFFUSION.md, the rules on an invented world in knowledge-graph, knowledge-memory and
// knowledge-schooling.
import { describe, expect, it } from 'vitest'
import { MODEL } from '../../src/lib/knowledge/model'
import { neighboursOf } from '../../src/lib/knowledge/neighbours'
import type { RoleId } from '../../src/lib/roles'
import { answer, anythingAbout, observe, PLACES, S } from '../fixtures/atlas-world'
import { releaseCases, ROLE, type Row } from '../fixtures/history-cases'

const list = (t: string | string[]) => (typeof t === 'string' ? t.split(' ') : t)
const label = (t: string | string[]) => (list(t).length > 8 ? `${list(t).length} regions` : list(t).join(', '))

function check([place, years, roles, targets, expected]: Row) {
  const wrong: string[] = []
  for (const year of years) for (const r of roles) {
    const o = observe(PLACES[place], year, ROLE[r])
    if (!o) { wrong.push(`${year}: nobody lives here`); continue }
    if (expected === 'no regional link') {
      for (const t of list(targets)) expect(answer(o, t)).toBe('no')
      expect(answer(o,'mecca')).toBe('hypothetical record')
      continue
    }
    if (expected === 'no') { const known = anythingAbout(o, list(targets)); if (known.length) wrong.push(`${year} ${ROLE[r]} knows ${known.join(', ')}`); continue }
    for (const t of list(targets)) { const got = answer(o, t); if (!got.startsWith(expected)) wrong.push(`${year} ${ROLE[r]} ${t}: ${got}`) }
  }
  expect(wrong).toEqual([])
}
describe.each(releaseCases)('%s', (_, rows) => {
  it.each(rows.map(r => [`${r[0]} ${r[1].join(', ')} [${r[2]}] ${label(r[3])}: ${r[4]} (${r[5]})`, r] as const))('%s', (_, row) => check(row))
})

describe('Distances are measured on the ground, by land or by sea', () => {
  const at = (lon: number, lat: number, year: number, role: RoleId) => observe({ lon, lat }, year, role)
  it('nobody in the far north knows the other side of the pole', () => {
    // The distance to a region whose outline crosses the date line used to be measured round the wrong side of the globe. People in Lapland then "lived near"
    // Arctic America, and even the documented mode gave merchants the records of Greenland.
    for (const [lon, lat] of [[26.4, 70.2], [20.4, 64.2], [10.4, 63.4]]) for (const year of [1000, 1200, 1400]) for (const role of ['commoner', 'merchant', 'traveller'] as const) {
      const o = at(lon, lat, year, role)!, strict = observe({ lon, lat }, year, role, 'attested')!
      for (const t of ['arctic-na', 'subarctic-canada', 'alaska-southwest', 'chukotka', 'pacific-northwest']) expect(answer(o, t), `${lon},${lat} ${year} ${role} ${t}`).toBe('no')
      for (const t of ['greenland', 'northeast-north-america']) expect(answer(strict, t), `${lon},${lat} ${year} ${role} ${t}`).toBe('no')
    }
  })
  it('the date line does not separate neighbours', () => {
    // 178°E belongs to north-eastern Siberia, 172°W to Chukotka, and they share a land border.
    expect(answer(at(178, 66.5, 1000, 'merchant'), 'chukotka')).toBe('probable adjacent')
    expect(answer(at(-172, 66, 1000, 'commoner'), 'chukotka')).toBe('hypothetical home')
    const next = neighboursOf(S, MODEL)
    expect(next.get('chukotka')).toContain('siberia-east')
    expect(next.get('western-polynesia')).toContain('melanesia')
    for (const [a, set] of next) for (const b of set) expect(next.get(b), `${a}–${b}`).toContain(a)
  })
  it('open sea is no neighbourhood, however close the outlines on the map are', () => {
    // New Caledonia and Australia, the Yucatan and Cuba, the Seram and Arnhem Land coasts
    for (const role of ['commoner', 'scholar', 'official'] as const) {
      expect(anythingAbout(at(165.5, -21.3, 1000, role), ['southeast-australia', 'northern-australia', 'new-zealand'])).toEqual([])
      expect(anythingAbout(at(-87.5, 21.2, 1000, role), ['greater-antilles', 'southeast-woodlands'])).toEqual([])
      expect(anythingAbout(at(136, -12.6, 1000, role), ['wallacea', 'maritime-southeast-asia', 'melanesia'])).toEqual([])
      expect(anythingAbout(at(146.6, -42, 1000, role), ['new-zealand', 'melanesia'])).toEqual([])
    }
  })
  it('a neighbour of a neighbour is not next door', () => {
    // Merchants went far, yet hearsay ends two everyday reaches beyond their own journeys.
    expect(anythingAbout(at(37.6, 55.75, 1200, 'merchant'), ['anatolia', 'iran-plateau', 'italy', 'iberia'])).toEqual([])
    expect(anythingAbout(at(-101.4, 47.3, 1200, 'merchant'), ['mid-atlantic', 'southwest', 'california-great-basin'])).toEqual([])
  })
})
