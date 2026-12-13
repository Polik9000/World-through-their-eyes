import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import * as fs from 'node:fs'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
import { collectStrings, splitSentences, translateTree } from '../../src/lib/l10n-shared.mjs'

const raw = normalise(loadRaw()) as Record<string, unknown>
const dict = JSON.parse((fs as any).readFileSync('data/i18n/cs.json', 'utf8')) as Record<string, string>

describe('Czech dataset overlay', () => {
  it('translates every user-visible sentence of the dataset', () => {
    const found = new Set<string>()
    for (const [k, v] of Object.entries(raw)) { if (k === 'modernGeometry' || k === 'meta' || k === 'sources') continue; collectStrings(v, found) }
    const missing = [...found].filter((s) => !(s in dict)).flatMap((s) => splitSentences(s)).filter((p: string) => !(p in dict))
    expect(missing.slice(0, 5)).toEqual([])
  })
  it('never translates enum-like tokens or leaves empty translations', () => {
    for (const [en, cs] of Object.entries(dict)) {
      expect(cs.trim().length, en).toBeGreaterThan(0)
      expect(/[Ѐ-ӿ]/.test(cs), `cyrillic in: ${en}`).toBe(false)
    }
    const out = translateTree({ id: 'x', coverage: 'full', title: 'Faxian: from Chang\'an to India and Sri Lanka and home by sea (c. 399-414)' }, dict) as any
    expect(out.id).toBe('x')
    expect(out.coverage).toBe('full')
    expect(out.title).not.toMatch(/from Chang/)
  })
})
