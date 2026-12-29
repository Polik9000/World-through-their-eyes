import { describe, expect, it } from 'vitest'
// @ts-expect-error Node types are not required by the app
import { readFileSync } from 'node:fs'
import { locate, type Settlement } from '../../src/lib/settlement'

const settlement: Settlement = JSON.parse(readFileSync('public/data/settlement.json','utf8'))
const land = JSON.parse(readFileSync('public/data/land.json','utf8'))

describe('Ebon Atoll', () => {
  it('resolves the settlement and the lagoon without absorbing nearby open water', () => {
    const at = (lon: number, lat: number, year = 1958) => locate(settlement, land, {lon, lat}, year)
    expect(at(168.72, 4.63).status).toBe('ok')
    expect(at(168.698, 4.581).status).toBe('ok')
    expect(at(168.72, 4.63, -500)).toMatchObject({status:'uninhabited', settledFrom:-50})
    expect(at(168.72, 4.63, 500).status).toBe('ok')
    expect(at(168.82, 4.63).status).toBe('ocean')
  })
})
