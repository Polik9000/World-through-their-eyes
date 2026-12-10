import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
// @ts-expect-error plain ESM script modules
import { validateAtlas } from '../../scripts/lib/checks.mjs'
import type { Claim, Journey } from '../../src/lib/types'
import { buildIndex, resolveKnowledge } from '../../src/lib/resolve'
import { stopKnowledge, isRetrospective, splitAtAntimeridian, wrapLon, claimsAtStop, formatJourneyTime, isConnector, knownStopIds, positionAt, reachedStopIds, segmentLine, segmentState, stepFrom, stepTimes } from '../../src/lib/journey'

const prod = () => normalise(loadRaw())
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const errs = (d: unknown) => (validateAtlas(d) as { errors: string[] }).errors
const polo = (): Journey => prod().journeys[0]

describe('journey data', () => {
  it('passes validation', () => { expect(errs(prod())).toEqual([]) })
  it('has a chronological, continuous itinerary', () => {
    const j = polo()
    for (let i = 1; i < j.segments.length; i++) { expect(j.segments[i].from).toBe(j.segments[i - 1].to); expect(j.segments[i].departYear).toBeGreaterThanOrEqual(j.segments[i - 1].arriveYear) }
    expect(j.segments[0].departYear).toBe(j.startYear); expect(j.segments[j.segments.length - 1].arriveYear).toBe(j.endYear)
  })
  it('never presents a straight line as a documented route', () => {
    for (const s of polo().segments) { expect(s.geometry).toBeNull(); expect(isConnector(s)).toBe(true); expect(s.geometrySource.toLowerCase()).toMatch(/connector|none/) }
  })
  it('keeps presence separate from description: route-inferred stops carry no visited claim', () => {
    const d = prod(), C = new Map(d.claims.map((c: Claim) => [c.id, c]))
    for (const st of d.journeys[0].stops) {
      const kinds = st.claimIds.map((id: string) => (C.get(id) as Claim).knowledgeType)
      if (st.presence === 'route_inferred') expect(kinds).not.toContain('visited')
      if (st.presence === 'attested_present') expect(kinds).toContain('visited')
    }
  })
  it('rejects broken journeys', () => {
    const base = prod()
    const bad = (mut: (j: Journey) => void) => { const d = clone(base); mut(d.journeys[0]); return errs(d) }
    expect(bad((j) => { j.segments[3].from = 'venice' }).some((e) => /previous segment ended/.test(e))).toBe(true)
    expect(bad((j) => { j.segments[2].departYear = 1270 }).some((e) => /journey period|departs before/.test(e))).toBe(true)
    expect(bad((j) => { j.stops[0].claimIds = ['marco-polo-acre-visited-1271'] }).some((e) => /concerns feature/.test(e))).toBe(true)
    expect(bad((j) => { j.stops.find((s) => s.id === 'tabriz')!.presence = 'attested_present' }).some((e) => /needs at least one 'visited' claim/.test(e))).toBe(true)
    expect(bad((j) => { j.segments[1].citations = [] }).some((e) => /need at least one citation/.test(e))).toBe(true)
    expect(bad((j) => { j.segments[1].geometry = { type: 'LineString', coordinates: [[0, 0], [1, 1]] } }).some((e) => /geometrySource says none/.test(e))).toBe(true)
    expect(bad((j) => { j.perspectiveId = 'greek' }).length).toBeGreaterThan(0)
    expect(bad((j) => { j.stops.find((s) => s.id === 'madagascar')!.onRoute = true }).some((e) => /not on the route|must not have/.test(e))).toBe(true)
  })
})

describe('journey playback', () => {
  const j = polo()
  it('starts and ends at the documented endpoints', () => {
    const a = positionAt(j, j.startYear - 5), b = positionAt(j, j.endYear + 5)
    expect(a.phase).toBe('before'); expect(a.stopId).toBe('venice')
    expect(b.phase).toBe('after'); expect(b.stopId).toBe('venice')
  })
  it('flags straight-line positions as approximate, and stays exact at stops', () => {
    const s = j.segments[2]
    const mid = positionAt(j, (s.departYear + s.arriveYear) / 2)
    expect(mid.phase).toBe('moving'); expect(mid.approximate).toBe(true); expect(mid.segment?.id).toBe(s.id)
    // a stop followed by a dwell (the year-long stay in Badakhshan) is an exact location, not an approximation
    const i = j.segments.findIndex((x) => x.to === 'badakhshan'), dwell = positionAt(j, (j.segments[i].arriveYear + j.segments[i + 1].departYear) / 2)
    expect(dwell.phase).toBe('at_stop'); expect(dwell.approximate).toBe(false); expect(dwell.stopId).toBe('badakhshan')
  })
  it('interpolates between the two endpoints of a connector', () => {
    const s = j.segments[0], line = segmentLine(j, s)
    const p = positionAt(j, (s.departYear + s.arriveYear) / 2)
    expect(p.coordinates[0]).toBeCloseTo((line[0][0] + line[1][0]) / 2, 3)
    expect(p.coordinates[1]).toBeCloseTo((line[0][1] + line[1][1]) / 2, 3)
  })
  it('classifies segment state and reaches stops in order', () => {
    expect(segmentState(j.segments[0], 1270)).toBe('future')
    expect(segmentState(j.segments[0], 1271.1)).toBe('current')
    expect(segmentState(j.segments[0], 1272)).toBe('done')
    expect([...reachedStopIds(j, 1271.2)]).toEqual(['venice'])
    expect(reachedStopIds(j, 1275.7).has('khanbaliq')).toBe(true)
    expect(reachedStopIds(j, 1275.7).has('quanzhou')).toBe(false)
  })
  it('steps through arrivals without skipping or looping', () => {
    const ts = stepTimes(j)
    expect(ts[0]).toBe(j.startYear)
    let t = j.startYear - 1, n = 0
    while (t < j.endYear && n++ < 100) t = stepFrom(j, t, 1)
    expect(t).toBe(j.endYear); expect(stepFrom(j, j.endYear, 1)).toBe(j.endYear); expect(stepFrom(j, j.startYear, -1)).toBe(j.startYear)
  })
  it('formats uncertain times without false precision', () => {
    expect(formatJourneyTime(1275.4, 5)).toBe('c. 1275 (±5)'); expect(formatJourneyTime(1285.2, 0.5)).toBe('c. 1285'); expect(formatJourneyTime(1295, 0)).toBe('1295')
  })
})

describe('location versus knowledge', () => {
  const d = prod(), idx = buildIndex(d), j = polo(), C = new Map<string, Claim>(d.claims.map((c: Claim) => [c.id, c]))
  it('off-route places become known only when a claim starts, not when the traveller passes by', () => {
    expect(knownStopIds(j, C, 1272).has('madagascar')).toBe(false)
    expect(knownStopIds(j, C, 1291).has('madagascar')).toBe(true)
    expect(knownStopIds(j, C, 1272).has('yangzhou')).toBe(false)
  })
  it('resolves the known world separately from the position: Tabriz is described before Polo is anywhere near the Pamirs', () => {
    const r = resolveKnowledge(idx, 'marco-polo', 1272)
    expect(r.features.get('tabriz')?.cls).toBe('reliable')
    expect(r.features.get('kashgar')).toBeUndefined()
    expect(positionAt(j, 1272).stopId === 'kerman' || positionAt(j, 1272).phase === 'moving').toBe(true)
  })
  it('marks the disputed episodes as disputed, never as secure', () => {
    for (const id of ['yangzhou', 'xiangyang']) {
      const st = j.stops.find((s) => s.id === id)!; expect(st.disputed).toBe(true)
      for (const c of claimsAtStop(j, id, C)) expect(c.confidence).toBe('disputed')
    }
  })
  it('does not count the stop as knowledge of the surrounding country', () => {
    for (const st of j.stops) for (const c of claimsAtStop(j, st.id, C)) expect(['point', 'local']).toContain(c.coverage)
  })
})

describe('time-aware stop knowledge', () => {
  const d = prod(), j = polo(), C = new Map<string, Claim>(d.claims.map((c: Claim) => [c.id, c]))
  it('never shows a claim dated after the moment as acquired', () => {
    for (const st of j.stops) for (const t of [j.startYear, 1280, j.endYear]) {
      const k = stopKnowledge(j, st.id, C, t)
      for (const c of k.acquired) expect(c.firstDocumentedYear).toBeLessThanOrEqual(Math.floor(t))
      for (const c of k.later) expect(c.firstDocumentedYear).toBeGreaterThan(Math.floor(t))
      expect(k.acquired.length + k.later.length).toBe(claimsAtStop(j, st.id, C).length)
      expect(claimsAtStop(j, st.id, C, t)).toEqual(k.acquired)
    }
  })
  it('a reached stop is not known until one of its claims has started', () => {
    for (const st of j.stops.filter((x) => x.onRoute)) {
      const first = Math.min(...st.claimIds.map((id) => C.get(id)!.firstDocumentedYear))
      const k = knownStopIds(j, C, first - 1); expect(k.has(st.id)).toBe(false)
    }
  })
  it('flags retrospective testimony', () => {
    expect(isRetrospective({ retrospective: false, evidenceYear: 1300, firstDocumentedYear: 1290 } as Claim)).toBe(true)
    expect(isRetrospective({ retrospective: false, evidenceYear: 1290, firstDocumentedYear: 1290 } as Claim)).toBe(false)
  })
})

describe('antimeridian routes', () => {
  const cook = (): Journey => prod().journeys.find((x: Journey) => x.id.startsWith('james-cook'))
  it('wraps longitudes into [-180, 180)', () => { expect(wrapLon(-182)).toBeCloseTo(178); expect(wrapLon(190)).toBeCloseTo(-170); expect(wrapLon(179)).toBe(179) })
  it('splits an eastward and a westward crossing at ±180 with interpolated latitude, losing no length', () => {
    const w = splitAtAntimeridian([[-170, 0], [-190, 10]])
    expect(w).toHaveLength(2); expect(w[0][1]).toEqual([-180, 5]); expect(w[1][0]).toEqual([180, 5]); expect(w[1][1][0]).toBeCloseTo(170)
    const e = splitAtAntimeridian([[170, 0], [190, 10]])
    expect(e).toHaveLength(2); expect(e[0][1]).toEqual([180, 5]); expect(e[1][0]).toEqual([-180, 5]); expect(e[1][1][0]).toBeCloseTo(-170)
    expect(splitAtAntimeridian([[10, 0], [20, 5]])).toEqual([[[10, 0], [20, 5]]])
  })
  it('keeps every drawn piece inside the map and the pieces joined on the antimeridian for every journey', () => {
    for (const jr of prod().journeys as Journey[]) for (const sg of jr.segments) {
      const parts = splitAtAntimeridian(segmentLine(jr, sg))
      for (const part of parts) for (const [x] of part) { expect(x).toBeGreaterThanOrEqual(-180); expect(x).toBeLessThanOrEqual(180) }
      for (let i = 1; i < parts.length; i++) { const a = parts[i - 1].at(-1)!, b = parts[i][0]; expect(Math.abs(a[0])).toBe(180); expect(a[1]).toBeCloseTo(b[1]); expect(a[0]).toBe(-b[0]) }
    }
  })
  it("Cook's Pacific leg takes the short way west and is drawn in two connected pieces", () => {
    const j = cook(), sg = j.segments.find((x) => x.to === 'poverty-bay-nz')!
    const line = segmentLine(j, sg); expect(Math.abs(line[1][0] - line[0][0])).toBeLessThan(180)
    const parts = splitAtAntimeridian(line); expect(parts).toHaveLength(2)
    expect(parts[0].at(-1)![0]).toBe(-180); expect(parts[1][0][0]).toBe(180)
  })
  it('keeps the traveller inside [-180, 180] throughout the crossing and moves it continuously', () => {
    const j = cook(), sg = j.segments.find((x) => x.to === 'poverty-bay-nz')!
    let prev: number | null = null
    for (let i = 0; i <= 40; i++) {
      const p = positionAt(j, sg.departYear + (sg.arriveYear - sg.departYear) * (i / 40) * 0.999)
      expect(p.coordinates[0]).toBeGreaterThanOrEqual(-180); expect(p.coordinates[0]).toBeLessThanOrEqual(180)
      if (prev != null) { const d = Math.abs(p.coordinates[0] - prev); expect(Math.min(d, 360 - d)).toBeLessThan(15) }
      prev = p.coordinates[0]
    }
  })
  it('does not present a connector as a documented route', () => {
    for (const jr of prod().journeys as Journey[]) for (const sg of jr.segments) if (!sg.geometry) expect(isConnector(sg)).toBe(true)
  })
})
