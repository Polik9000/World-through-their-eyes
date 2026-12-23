import { afterEach, describe, expect, it } from 'vitest'
import { existingView } from '../../src/lib/existingView'
import { DEFAULT_STATE } from '../../src/lib/urlstate'
import { horizons } from '../../src/lib/modern'
import { setDataLocale } from '../../src/lib/l10n'
import { setYearLocale } from '../../src/lib/years'
import { msg } from '../../src/lib/messages'
import { en } from '../../src/i18n/en'
import geometry from '../../data/historical_geometry.json'
import perspectives from '../../data/perspectives.json'
import scenarios from '../../data/scenarios.json'
import sources from '../../data/sources.json'
import transmissions from '../../data/transmissions.json'
import type { Loaded } from '../../src/lib/data'

const data = { atlas: { features: [{ id: 'sigilmasa' }] }, settlement: { areas: [{ id: 'sahel' }] } } as unknown as Loaded
const at = (featureId: string | null) => ({ ...DEFAULT_STATE, featureId, comparisonSide: 'B' as const })

describe('links to places', () => {
  it('keeps documented places, modelled areas and horizons', () => {
    for (const id of [null, 'sigilmasa', 'area-sahel', `area-${horizons[0].id}`]) { const s = at(id); expect(existingView(s, data)).toBe(s) }
  })
  it('drops only the place when the atlas does not have it', () => {
    for (const id of ['sijilmasa', 'area-nowhere']) expect(existingView(at(id), data)).toEqual({ ...at(null), comparisonSide: 'A' })
  })
})

describe('engine messages', () => {
  afterEach(() => { setDataLocale('en'); setYearLocale('en') })
  it('follow the interface language and fill every placeholder', () => {
    expect(msg('smEnds', { year: 100 })).toBe('Ends in 100.')
    setDataLocale('cs')
    expect(msg('smEnds', { year: 100 })).toBe('Platí do roku 100.')
  })
})

describe('labels for dataset values', () => {
  it('exist for every value used in the data', () => {
    const keys = [
      ...transmissions.flatMap((x) => [`tx_${x.type}`, `txDir_${x.directionCertainty}`, `txRoute_${x.routeCertainty}`]),
      ...(sources as { access?: { accessible?: string } }[]).flatMap((x) => (x.access?.accessible ? [`acc_${x.access.accessible}`] : [])),
      ...perspectives.map((x) => `perType_${x.type}`),
      ...geometry.map((x) => `hg_${x.kind}`),
      ...scenarios.templates.flatMap((x) => x.assumptions.map((a) => `asm_${a.status}`)),
    ]
    expect([...new Set(keys)].filter((k) => !(k in en))).toEqual([])
  })
})
