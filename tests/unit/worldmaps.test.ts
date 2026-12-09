import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Atlas, WorldMap } from '../../src/lib/types'

const wms: WorldMap[] = JSON.parse(readFileSync('public/data/worldmaps.json', 'utf8'))
const atlas: Atlas = JSON.parse(readFileSync('public/data/atlas.json', 'utf8'))

describe('historical world representations', () => {
  it('offers at least three authentic maps, each backed by a gallery entry that is not a modern reconstruction', () => {
    expect(wms.length).toBeGreaterThanOrEqual(3)
    for (const w of wms) { const g = atlas.maps.find((m) => m.id === w.mapId); expect(g, w.id).toBeTruthy(); expect(g!.kind).not.toBe('modern_reconstruction') }
  })
  it('keeps annotations inside the image and never georeferences', () => {
    for (const w of wms) {
      expect(w.coordinateSpace.transformPolicy).toBe('none')
      for (const a of w.annotations) { expect(a.x).toBeGreaterThanOrEqual(0); expect(a.x).toBeLessThanOrEqual(1); expect(a.y).toBeGreaterThanOrEqual(0); expect(a.y).toBeLessThanOrEqual(1) }
    }
  })
  it('cites every annotation and records how it was identified', () => {
    for (const w of wms) for (const a of w.annotations) { expect(a.citations.length, a.id).toBeGreaterThan(0); expect(a.identificationNote.length, a.id).toBeGreaterThan(15) }
  })
  it('never claims a legible label without saying so, and marks cosmological maps symbolic', () => {
    expect(wms.find((w) => w.id === 'wm-hereford')!.coordinateSpace.symbolic).toBe(true)
    for (const w of wms) for (const a of w.annotations) if (a.identification === 'label_legible') expect(a.labelLegible).toBe(true)
  })
  it('keeps disputed identifications visible', () => { expect(wms.flatMap((w) => w.annotations).some((a) => a.identification === 'disputed')).toBe(true) })
  it('links only to existing features', () => { for (const w of wms) for (const a of w.annotations) if (a.featureId) expect(atlas.features.some((f) => f.id === a.featureId), a.id).toBe(true) })
})
