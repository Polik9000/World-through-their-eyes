import { describe, expect, it } from 'vitest'
import { DEFAULT_STATE, decodeState, encodeState } from '../../src/lib/urlstate'

describe('URL state', () => {
  it('round-trips the journey state', () => {
    const s = { ...DEFAULT_STATE, mode: 'journey' as const, perspectiveId: 'marco-polo', year: 1275, journeyId: 'marco-polo-1271-1295', journeyT: 1275.456, journeyView: 'location' as const, journeySeg: 'ganzhou-shangdu', featureId: 'shangdu' }
    const d = decodeState(encodeState(s))
    expect(d.mode).toBe('journey'); expect(d.journeyId).toBe(s.journeyId); expect(d.journeyT).toBeCloseTo(1275.46, 2); expect(d.journeyView).toBe('location'); expect(d.journeySeg).toBe('ganzhou-shangdu'); expect(d.featureId).toBe('shangdu')
  })
  it('omits journey parameters outside journey mode, so old links stay short and valid', () => {
    expect(encodeState({ ...DEFAULT_STATE, journeyId: 'x', journeyT: 5 })).not.toMatch(/\bj=|jt=|jv=|js=/)
  })
  it('keeps Phase 2 links working', () => {
    const d = decodeState('#p=ptolemy&y=150&m=compare&b=han-china&yb=100&lk=0&lay=overlay&f=india&c=1&pos=1')
    expect(d).toMatchObject({ perspectiveId: 'ptolemy', year: 150, mode: 'compare', compareB: 'han-china', yearB: 100, linkDates: false, layout: 'overlay', featureId: 'india', includeCommunity: true, includePossible: true })
    expect(d.journeyId).toBeUndefined()
  })
  it('ignores malformed journey values', () => {
    const d = decodeState('#m=journey&jt=abc&jv=weird')
    expect(d.journeyT).toBeUndefined(); expect(d.journeyView).toBeUndefined()
    expect(decodeState('#m=bogus').mode).toBeUndefined()
  })
})

describe('URL state: historical world viewer', () => {
  it('round-trips the viewer map and annotation', () => {
    const d = decodeState(encodeState({ ...DEFAULT_STATE, worldMapId: 'wm-idrisi', worldMapAnn: 'idr-moon' }))
    expect(d.worldMapId).toBe('wm-idrisi'); expect(d.worldMapAnn).toBe('idr-moon')
  })
  it('omits viewer parameters when closed', () => { expect(encodeState(DEFAULT_STATE)).not.toMatch(/wm=|wa=/) })
})

describe('URL state: persona', () => {
  it('round-trips a persona and rejects malformed ones', async () => {
    const { encodePersona, decodePersona } = await import('../../src/lib/urlstate')
    const q = { perspectiveId: 'medieval-peasants', year: -50, includeCommunity: true, homeFeatureId: 'britain' }
    expect(decodePersona(encodePersona(q))).toEqual(q)
    expect(decodePersona('x,0,1,')).toBeNull(); expect(decodePersona('x,abc,1,')).toBeNull(); expect(decodePersona(null)).toBeNull()
    expect(decodeState(encodeState({ ...DEFAULT_STATE, persona: 'a,10,0,', personaB: 'b,20,1,' }))).toMatchObject({ persona: 'a,10,0,', personaB: 'b,20,1,' })
  })
})

describe('URL state: stories', () => {
  it('round-trips a story step and ignores bad steps', () => {
    expect(decodeState(encodeState({ ...DEFAULT_STATE, story: 'polo-seen-and-heard', storyStep: 3 }))).toMatchObject({ story: 'polo-seen-and-heard', storyStep: 3 })
    expect(decodeState('#st=x&ss=-4').storyStep).toBe(0); expect(decodeState('#st=x&ss=abc').storyStep).toBe(0)
    expect(encodeState(DEFAULT_STATE)).not.toMatch(/st=|ss=/)
  })
})

describe('malformed journey links', () => {
  it('ignores a non-finite or out-of-range jt', () => {
    expect(decodeState('#j=x&jt=NaN').journeyT).toBeUndefined()
    expect(decodeState('#j=x&jt=1e9').journeyT).toBeUndefined()
    expect(decodeState('#j=x&jt=-99999').journeyT).toBeUndefined()
    expect(decodeState('#j=x&jt=1275.5').journeyT).toBe(1275.5)
  })
})

it('requires explicit opt-in to diffusion, including shared links', () => {
  expect(encodeState(DEFAULT_STATE)).not.toContain('kd=')
  expect(decodeState('#kd=on').diffusion).toBeFalsy()
  expect(decodeState(encodeState({...DEFAULT_STATE,diffusion:true})).diffusion).toBe(true)
})
