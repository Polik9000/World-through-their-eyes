import { describe, expect, it } from 'vitest'
import { en } from '../../src/i18n/en'
import { cs } from '../../src/i18n/cs'

describe('localisation', () => {
  it('Czech translates every interface key', () => {
    const missing = Object.keys(en).filter((k) => !(k in cs))
    expect(missing).toEqual([])
  })
  it('Czech defines no keys that English lacks', () => {
    expect(Object.keys(cs).filter((k) => !(k in en))).toEqual([])
  })
  it('placeholders survive translation', () => {
    for (const [k, v] of Object.entries(cs)) { const e = (en as Record<string, string>)[k]; expect((v as string).match(/\{\w+\}/g)?.sort() ?? []).toEqual(e.match(/\{\w+\}/g)?.sort() ?? []) }
  })
})
