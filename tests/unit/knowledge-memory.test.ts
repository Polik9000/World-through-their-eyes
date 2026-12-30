// What stays when a source ends: living memory, the societies that inherit it, and records. Invented world (tests/fixtures/knowledge-world.ts).
import { describe, expect, it } from 'vitest'
import type { RoleId } from '../../src/lib/roles'
import type { Claim } from '../../src/lib/types'
import { buildObserver, observerChangeYears } from '../../src/lib/local'
import type { KnowledgeModel, Loss } from '../../src/lib/knowledge/model'
import { area, both, carrier, community, contact, copy, estimate, inside, leg, lineages, model, network, random, world, zone } from '../fixtures/knowledge-world'
import { claim, persp } from '../fixtures/synthetic'

const SHIP = contact('ship', 'a', ['c'], 100, 200, { merchant: 'probable', commoner: 'hypothetical' })
/** Estimates for region c, year by year, as "strength ring" or null. */
const over = (w: ReturnType<typeof world>, role: RoleId, years: number[], at = 'a') => years.map(y => estimate(w.at(at, y, role), 'c'))
const strength = (w: ReturnType<typeof world>, role: RoleId, years: number[], at = 'a') => over(w, role, years, at).map(s => s?.split(' ')[0] ?? null)

describe('The end of a contact is not forgetting', () => {
  const w = world({ channels: [SHIP] })
  it('what was probable stays so for a generation, then turns into a guess, then the model stops', () => {
    expect(over(w, 'merchant', [99, 100, 200])).toEqual([null, 'probable information', 'probable information'])
    expect(over(w, 'merchant', [201, 230])).toEqual(['probable memory', 'probable memory'])
    expect(over(w, 'merchant', [231, 280])).toEqual(['hypothetical memory', 'hypothetical memory'])
    expect(over(w, 'merchant', [281, 400, 1800])).toEqual([null, null, null])
  })
  it('a guess is not handed down to the next generation', () => {
    expect(over(w, 'commoner', [200, 201, 230, 231, 281])).toEqual(['hypothetical information', 'hypothetical memory', 'hypothetical memory', null, null])
  })
  it('people who never had the contact have nothing to remember, neither in another occupation nor in another place', () => {
    for (const role of ['traveller', 'official', 'scholar'] as const) expect(over(w, role, [150, 210, 250])).toEqual([null, null, null])
    expect(over(w, 'merchant', [150, 210, 250], 'b')).toEqual([null, null, null])
  })
  it('says who remembers, since when, and how', () => {
    const at = (y: number) => w.at('a', y, 'merchant').remembered.get('area-c')
    expect(at(230)).toMatchObject({ lastYear: 200, age: 30, state: 'witnesses', tier: 'probable' })
    expect(at(231)).toMatchObject({ lastYear: 200, age: 31, state: 'handed_down', tier: 'hypothetical' })
    expect(w.at('a', 230, 'merchant').resolution.features.get('area-c')!.primary.claim.recon!.memory).toEqual({ lastYear: 200, state: 'witnesses', ring: 'information', zoneId: 'people-a', networkId: undefined })
  })
  it('a new contact starts the count again, a memory of a memory does not', () => {
    const twice = world({ channels: [SHIP, { ...SHIP, id: 'second', from: 260, to: 300 }] })
    expect(strength(twice, 'merchant', [259, 260, 300, 330, 331, 380, 381])).toEqual(['hypothetical', 'probable', 'probable', 'probable', 'hypothetical', 'hypothetical', null])
  })
  it('counts across the change of era without a year 0', () => {
    const bce = world({ channels: [{ ...SHIP, from: -50, to: -10 }] })
    expect(strength(bce, 'merchant', [-10, -9, -1, 1, 21, 22, 71, 72])).toEqual(['probable', 'probable', 'probable', 'probable', 'probable', 'hypothetical', 'hypothetical', null])
  })
  it('without contacts there is no memory of them: nothing in the scenario that switches them off, and nothing in "documented only"', () => {
    for (const y of [150, 210]) {
      expect(estimate(w.at('a', y, 'merchant', 'restricted'), 'c')).toBeNull()
      const strict = buildObserver(w.ctx, w.S.zones[0], y, 'merchant', 'attested', 'en', inside(w.S.areas[0]))
      expect([strict.resolution.features.size, strict.remembered.size, strict.recorded.size, strict.lineage]).toEqual([0, 0, 0, null])
    }
  })
  it('a partner in a network is remembered like any other contact, a relayed report only for a generation', () => {
    const legs = [leg('a','b'), leg('b','c')], w = world({ networks: [network('road', ['a', 'b', 'c'], 100, 200)], model: model({ legs: { road: { legs } } }) })
    const at = (y: number, to: string) => estimate(w.at('a', y, 'merchant'), to)
    expect([200, 201, 230, 231, 280, 281].map(y => at(y, 'b'))).toEqual(['probable network', 'probable memory', 'probable memory', 'hypothetical memory', 'hypothetical memory', null])
    expect([200, 201, 230, 231].map(y => at(y, 'c'))).toEqual(['hypothetical network_extended', 'hypothetical memory', 'hypothetical memory', null])
  })
})

describe('A correction or a documented loss is not turned back by memory', () => {
  const people = zone('people-a', ['a'], 1, 1000, { documentedPerspectiveId: 'synthetic-people' }), perspectives = [persp({ id: 'synthetic-people', type: 'civilization', existsFrom: 1, existsTo: 1000 })]
  const told = (o: Partial<Claim>) => world({ zones: [people], perspectives, claims: [claim({ verification: { level: 'passage_supports' }, id: 'synthetic-c', perspectiveId: 'synthetic-people', featureId: 'area-c', knowledgeType: 'mentioned', firstDocumentedYear: 100, attribution: 'community_accessible', ...o })] })
  it('a locator alone supplies neither documented knowledge nor a new memory, an inference stays weak', () => {
    const end = { persistence: 'attested_period' as const, lastAttestedYear: 200 }
    const w = told({ ...end, verification: { level:'locator_confirmed' } })
    expect(buildObserver(w.ctx, w.S.zones[0], 200, 'commoner', 'attested', 'en').resolution.features.size).toBe(0)
    expect(over(w, 'commoner', [200,201])).toEqual(['inferred',null])
    expect(over(told({ ...end, evidenceBasis:'scholarly_generalization' }), 'commoner', [200,201,231])).toEqual(['inferred','hypothetical memory',null])
  })
  it('neither a personal itinerary nor a withheld professional record creates a collective memory', () => {
    for (const attribution of ['personally_documented','personally_experienced','unsupported_assumption'] as const) {
      const w = told({ attribution, persistence:'attested_period', lastAttestedYear:200 })
      const local = w.at('a',200,'commoner')
      expect([...local.individualIds,...local.withheldIds]).toContain('area-c')
      expect(local.resolution.features.has('area-c')).toBe(false)
      const group = buildObserver(w.ctx,w.S.zones[0],200,'commoner','reconstruction','en')
      expect(group.resolution.features.get('area-c')?.tier).toBe('hypothetical')
      expect(w.at('a',201,'commoner').resolution.features.has('area-c')).toBe(false)
    }
  })
  it('a record whose attested period is over is remembered', () => {
    const w = told({ persistence: 'attested_period', lastAttestedYear: 200 })
    expect(over(w, 'commoner', [100, 200, 201, 230, 231, 280, 281])).toEqual(['documented', 'documented', 'probable memory', 'probable memory', 'hypothetical memory', 'hypothetical memory', null])
  })
  it('what people had corrected, replaced or demonstrably lost does not come back', () => {
    for (const endKind of ['corrected', 'superseded', 'knowledge_lost'] as const) expect(over(told({ validUntilYear: 200, endKind }), 'commoner', [200, 201, 250]), endKind).toEqual(['documented', null, null])
    expect(over(told({ validUntilYear: 200, endKind: 'society_ended' as Claim['endKind'] }), 'commoner', [200, 201])).toEqual(['documented', 'probable memory'])
  })
  it('a mistaken idea stays a mistake when it is only remembered', () => {
    const o = told({ knowledgeType: 'misconception', persistence: 'attested_period', lastAttestedYear: 200 }).at('a', 210, 'commoner')
    expect(o.resolution.features.get('area-c')!.primary.claim.knowledgeType).toBe('misconception')
  })
  const lost = (o: Partial<Loss>) => world({ channels: [SHIP], model: model({ losses: [{ id: 'fire', kind: 'removed', name: both('fire'), areas: ['a'], targets: ['c'], from: 220, text: both('burnt'), refs: ['kn-fire'], ...o }] }) })
  it('a documented loss ends the memory in its year, for the people and the time it names', () => {
    expect(strength(lost({}), 'merchant', [219, 220, 230, 250])).toEqual(['probable', null, null, null])
    expect(strength(lost({ to: 240 }), 'merchant', [240, 241])).toEqual([null, 'hypothetical'])
    expect(strength(lost({ roles: ['merchant'] }), 'merchant', [220])).toEqual([null])
    expect(strength(lost({ roles: ['merchant'] }), 'commoner', [220])).toEqual(['hypothetical'])
    expect(strength(lost({ areas: ['b'] }), 'merchant', [220])).toEqual(['probable'])
    expect(strength(lost({ targets: ['d'] }), 'merchant', [220])).toEqual(['probable'])
    const site = { lon: 2.5, lat: 2.5, radiusKm: 50, name: both('town') }
    expect(strength(lost({ areas: undefined, site }), 'merchant', [220])).toEqual([null])
    expect(strength(lost({ areas: undefined, site: { ...site, lat: 4.5 } }), 'merchant', [220])).toEqual(['probable'])
  })
  it('names the loss, so that the map can say what happened, and does not touch knowledge gained later', () => {
    expect(lost({}).at('a', 230, 'merchant').suppressed).toMatchObject([{ featureId: 'area-c', lastYear: 200, loss: { id: 'fire' } }])
    const again = world({ channels: [SHIP, { ...SHIP, id: 'later', from: 240, to: 250 }], model: lost({}).ctx.model })
    expect(strength(again, 'merchant', [239, 240, 251])).toEqual([null, 'probable', 'probable'])
  })
})

describe('Who inherits the memory when a society ends', () => {
  const alpha = zone('alpha', ['a'], 1, 200), beta = zone('beta', ['a'], 201, 600)
  const after = (m: Partial<KnowledgeModel>, zones = [alpha, beta], years = [201, 230, 231, 280, 281]) => strength(world({ zones, channels: [SHIP], model: model(m) }), 'merchant', years)
  it('the same people under a new rule keep it', () => {
    expect(after({ lineages: lineages({ new_rule: ['alpha>beta'] }) })).toEqual(['probable', 'probable', 'hypothetical', 'hypothetical', null])
  })
  it('limits passage to the selected audience even with a reference, including a second transition', () => {
    const links = lineages({new_rule:['alpha>beta','beta>gamma']})
    const chain = [alpha,{...beta,to:209},zone('gamma',['a'],210,600)]
    for (const allowed of [true,false]) {
      links.limits = { 'alpha>beta':{roles:allowed?['merchant']:['official'],reason:both('specific recipients')} }
      expect(after({lineages:{...links}},chain,[201,211])).toEqual(allowed?['hypothetical','hypothetical']:[null,null])
    }
  })
  it('a link without evidence cannot justify a probable memory, even inside a chain', () => {
    for (const name of ['part_of', 'new_rule']) {
      const links = lineages({[name]: ['alpha>beta','beta>gamma']}, {refs:{'alpha>beta':['test']}})
      expect(after({lineages:links},[alpha,{...beta,to:209},zone('gamma',['a'],210,600)],[209,210])).toEqual(['probable','hypothetical'])
      expect(after({lineages:{...links,refs:{}}},[alpha,beta],[201])).toEqual(['hypothetical'])
    }
  })
  it('a political successor alone does not establish a continuing community', () => {
    expect(after({}, [alpha, { ...beta, successorOf: 'alpha' }])).toEqual(['hypothetical', 'hypothetical', 'hypothetical', 'hypothetical', null])
  })
  it('a short gap cannot skip an intervening named community', () => {
    const bridge = zone('bridge', ['a'], 201, 210)
    expect(after({ lineages: lineages({ new_rule: ['alpha>beta'] }) }, [alpha, bridge, { ...beta, from:211 }], [211])).toEqual([null])
  })
  it('where language or elite changed it is never more than possible', () => {
    expect(after({ lineages: lineages({ language_shift: ['alpha>beta'] }) })).toEqual(['hypothetical', 'hypothetical', 'hypothetical', 'hypothetical', null])
  })
  it('people who came from elsewhere do not remember what others had known here', () => {
    const w = world({ zones: [alpha, beta], channels: [SHIP], model: model({ lineages: lineages({}, { newcomers: ['beta'] }) }) })
    expect(strength(w, 'merchant', [201, 250])).toEqual([null, null])
    expect(w.at('a', 201, 'merchant').lineage!.stop).toMatchObject({ kind: 'replaced', year: 201 })
  })
  it('where nobody has decided whether the people stayed, the model does not guess', () => {
    const w = world({ zones: [alpha, beta], channels: [SHIP] })
    expect(strength(w, 'merchant', [201])).toEqual([null])
    expect(w.at('a', 201, 'merchant').lineage!.stop).toMatchObject({ kind: 'unknown', year: 201 })
  })
  it('a place that stood empty has no memory of its own', () => {
    const w = world({ zones: [alpha, { ...beta, from: 270 }], channels: [SHIP], areas: [area('a', 0), area('c', 40)] })
    expect(strength(w, 'merchant', [270])).toEqual([null])
    expect(w.at('a', 270, 'merchant').lineage!.stop).toMatchObject({ kind: 'unsettled', year: 270 })
  })
  it('a short gap between two periods of one society does not break it, a long one does', () => {
    const link = { lineages: lineages({ new_rule: ['alpha>beta'] }) }
    expect(after(link, [alpha, { ...beta, from: 250 }], [250])).toEqual(['hypothetical'])
    expect(after(link, [alpha, { ...beta, from: 262 }], [262])).toEqual([null])
  })
  it('a regional proxy only suggests continuity, in either direction', () => {
    const region = zone('region', ['a'], -3000, 1800, { generic: true, precedence: 1 }), early = { ...alpha, to: 200 }
    expect(strength(world({ zones: [region, early], channels: [SHIP] }), 'merchant', [201, 230, 231, 281])).toEqual(['hypothetical', 'hypothetical', 'hypothetical', null])
    const late = { ...beta, from: 220 }
    expect(strength(world({ zones: [region, early, late], channels: [SHIP] }), 'merchant', [219, 220, 231, 281])).toEqual(['hypothetical', 'hypothetical', 'hypothetical', null])
  })
  it('follows a chain of successors as far as the memory lasts, and keeps the weakest link', () => {
    const gamma = zone('gamma', ['a'], 230, 600), chain = [alpha, { ...beta, to: 229 }, gamma]
    expect(after({ lineages: lineages({ new_rule: ['alpha>beta', 'beta>gamma'] }) }, chain, [229, 230, 231, 280, 281])).toEqual(['probable', 'probable', 'hypothetical', 'hypothetical', null])
    expect(after({ lineages: lineages({ new_rule: ['alpha>beta'], language_shift: ['beta>gamma'] }) }, chain, [229, 230])).toEqual(['probable', 'hypothetical'])
  })
  it('a city inside a wider people shares its memory, a city that merely lies in the same region does not', () => {
    const city = (id: string, polygon: number[][]) => zone(id, ['a'], 1, 200, { polygons: [polygon], bbox: [polygon[0][0], 0, polygon[2][0], 5], size: 1, precedence: 3 })
    const wide = zone('wide', ['a'], -100, 600), here = city('city', [[2, 0], [3, 0], [3, 5], [2, 5], [2, 0]])
    const options = { zones: [here, wide], channels: [{ ...SHIP, areas: undefined, zones: ['city'] }] }
    const w = world({ ...options, model: model({ lineages: lineages({part_of:['city>wide']}) }) })
    expect(strength(world(options), 'merchant', [200,201])).toEqual(['probable',null])
    const readers = world({ ...options, model: model({ communities:{r:community(['wide'])}, carriers:[carrier('book',['c'],[copy('1','r',{scholar:'probable'},[50,200])])] }) })
    expect(readers.at('a',150,'scholar').recorded.size).toBe(0)
    const nested = world({ ...options, model: model({ ...readers.ctx.model!, lineages:lineages({part_of:['city>wide']}) }) })
    expect(estimate(nested.at('a',150,'scholar'),'c')).toBe('hypothetical record')
    expect(estimate(nested.at('a',150,'scholar','baseline','wide'),'c')).toBe('probable record')
    expect(strength(w, 'merchant', [200, 201, 281])).toEqual(['probable', 'probable', null])
    const elsewhere = city('elsewhere', [[0, 0], [1, 0], [1, 5], [0, 5], [0, 0]]), other = world({ zones: [elsewhere, wide], channels: [{ ...SHIP, areas: undefined, zones: ['elsewhere'] }] })
    expect(estimate(buildObserver(other.ctx, other.S.zones[1], 201, 'merchant', 'reconstruction', 'en', { lon: 2.5, lat: 2.5 }), 'c')).toBeNull()
  })
  it('two societies side by side: the memory starts when the atlas stops naming the older one here', () => {
    // The older society outranks the newer one on the map until it ends (Byzantines and Ottomans in Constantinople).
    const old = zone('old', ['a'], 1, 200, { precedence: 3 }), young = zone('young', ['a'], 120, 600), kept = { lineages: lineages({ new_rule: ['old>young'] }) }
    expect(after(kept, [old, young], [201, 230, 231, 281])).toEqual(['probable', 'probable', 'hypothetical', null])
    // The newer society is named from its first year on (Romans and Byzantines): the older one had become part of it, and nothing comes back later.
    const w = world({ zones: [{ ...young, precedence: 4 }, old], channels: [{ ...SHIP, areas: undefined, zones: ['old'] }], model: model(kept) })
    expect(strength(w, 'merchant', [120, 149, 150, 199, 200, 201, 230])).toEqual(['probable', 'probable', 'hypothetical', 'hypothetical', null, null, null])
  })
  it('settlers bring the memory of the land they came from', () => {
    const home = { areas: ['c'], from: 201, to: 300, tier: 'probable' as const, commoner: 'hypothetical' as const, text: both('came from c'), refs: [] }
    const w = world({ zones: [alpha, beta], model: model({ lineages: lineages({}, { newcomers: ['beta'], homelands: { beta: [home] } }) }) })
    expect(over(w, 'merchant', [201, 300, 301, 330, 331, 380, 381])).toEqual(['probable origin', 'probable origin', 'probable memory', 'probable memory', 'hypothetical memory', 'hypothetical memory', null])
    expect(strength(w, 'commoner', [201, 330, 331])).toEqual(['hypothetical', 'hypothetical', null])
  })
})

describe('Records outlive the people, but not their readers', () => {
  const READER = { scholar: 'probable' as const, official: 'hypothetical' as const }, alpha = zone('alpha', ['a'], 1, 300), beta = zone('beta', ['a'], 301, 900, { successorOf: 'alpha' })
  const text = (copies: ReturnType<typeof copy>[], zones = [alpha, beta], communities: KnowledgeModel['communities'] = { readers: community(['alpha', 'beta']) }) => world({ zones, model: model({ carriers: [carrier('book', ['c'], copies)], communities }) })
  it('begins with the first copy, is modelled between two traces and only assumed for a limited time after the last', () => {
    const w = text([copy('first', 'readers', READER, [100, 250])])
    expect(over(w, 'scholar', [99, 100, 250, 251, 350, 351])).toEqual([null, 'probable record', 'probable record', 'hypothetical record', 'hypothetical record', null])
    expect(['dated', 'assumed']).toEqual([250, 251].map(y => w.at('a', y, 'scholar').recorded.get('area-c')!.state))
  })
  it('a later copy cannot justify probable access throughout a centuries-long interval', () => {
    const w = text([copy('first','readers',READER,[100,500])])
    expect(strength(w,'scholar',[200,201,499,500])).toEqual(['probable','hypothetical','hypothetical','probable'])
  })
  it('reaches the occupations that used it. Better access widens the circle, no access closes it', () => {
    const w = text([copy('first', 'readers', READER, [100, 250])])
    expect((['commoner', 'merchant', 'traveller', 'official', 'scholar'] as const).map(r => estimate(w.at('a', 200, r), 'c'))).toEqual([null, null, null, 'hypothetical record', 'probable record'])
    expect(estimate(w.at('a', 200, 'commoner', 'connected'), 'c')).toBe('hypothetical record')
    expect(estimate(w.at('a', 200, 'scholar', 'restricted'), 'c')).toBeNull()
  })
  it('stays closed to those who cannot read it until somebody translates it', () => {
    const w = text([copy('first', 'readers', READER, [100, 280]), copy('second', 'others', READER, [350, 500], { parent: 'first' })], [alpha, beta], { readers: community(['alpha']), others: community(['beta']) })
    expect(strength(w, 'scholar', [300, 330, 331, 349, 350, 500])).toEqual(['hypothetical', null, null, null, 'probable', 'probable'])
  })
  it('a long break between traces and an unconfirmed succession cannot give probable access', () => {
    const w = text([copy('first', 'readers', READER, [100, 800])], [alpha, beta], { readers: community(['alpha']) })
    expect(over(w, 'scholar', [300, 301, 330, 331, 380, 381])).toEqual(['hypothetical record', 'hypothetical memory', 'hypothetical memory', null, null, null])
    expect(over(w, 'official', [300, 301, 330, 331])).toEqual(['hypothetical record', 'hypothetical memory', 'hypothetical memory', null])
  })
  it('a copy that burns is remembered by its readers, a copy that was turned away had none', () => {
    const end = (kind: 'lost' | 'refused') => ({ end: { kind, year: 200, text: both('gone'), refs: [] } })
    expect(over(text([copy('first', 'readers', READER, [100, 199], end('lost'))]), 'scholar', [199, 200, 229, 230, 279, 280])).toEqual(['probable record', 'probable memory', 'probable memory', 'hypothetical memory', 'hypothetical memory', null])
    expect(over(text([copy('first', 'readers', READER, [100, 199], end('refused'))]), 'scholar', [199, 200])).toEqual(['probable record', null])
  })
  it('a record already living on borrowed time gets no second helping', () => {
    const w = text([copy('first', 'readers', READER, [100, 150])], [alpha, beta], { readers: community(['alpha']) })
    expect(over(w, 'scholar', [250, 251])).toEqual(['hypothetical record', null])
    expect(over(text([copy('first', 'readers', READER, [100, 250])], [alpha, beta], { readers: community(['alpha']) }), 'scholar', [300, 301])).toEqual(['hypothetical record', null])
  })
  it('kept in one town, it says nothing about the next one', () => {
    const w = text([copy('first', 'readers', READER, [100, 250], { site: { lon: 2.5, lat: 2.5, radiusKm: 40, name: both('town') } })])
    expect(estimate(w.at('a', 200, 'scholar'), 'c')).toBe('probable record')
    const away = (pos?: { lon: number; lat: number }) => estimate(buildObserver(w.ctx, w.S.zones[0], 200, 'scholar', 'reconstruction', 'en', pos), 'c')
    expect([away({ lon: 2.5, lat: 4.5 }), away()]).toEqual([null, null])
  })
  it('a community can be joined later, or only in some regions', () => {
    const w = text([copy('first', 'readers', READER, [100, 800])], [alpha, beta], { readers: community([{ zone: 'alpha', from: 180 }, { zone: 'beta', areas: ['b'] }]) })
    expect(strength(w, 'scholar', [179, 180, 300])).toEqual([null, 'probable', 'hypothetical'])
    expect(strength(w, 'scholar', [401])).toEqual([null])
  })
  it('shows what the atlas quotes from the text, but nothing recorded after the copy was made', () => {
    const quote = (id: string, featureId: string, year: number, o: Partial<Claim> = {}) => claim({ verification: { level: 'passage_supports' }, id, perspectiveId: 'synthetic-people', featureId, knowledgeType: 'mentioned', firstDocumentedYear: year, citations: [{ sourceId: 'synthetic-book', locator: 'x' }], ...o })
    const claims = [quote('q1', 'area-b', 90), quote('q2', 'area-c', 160), quote('q3', 'area-d', 90, { knowledgeType: 'documented_unknown' }), quote('q4', 'area-e', 90, { evidenceBasis: 'plausible_estimate' })]
    claims.push(quote('q5', 'area-e', 90, {verification:{level:'locator_confirmed'}}))
    const book = carrier('book', [], [copy('old', 'readers', READER, [100, 400]), copy('new', 'others', READER, [170, 400])], { places: undefined, sources: ['synthetic-book'] })
    const w = world({ zones: [alpha, { ...alpha, id: 'neighbour' }], claims, perspectives: [persp({ id: 'synthetic-people', type: 'civilization', existsFrom: 1, existsTo: 50 })], model: model({ carriers: [book], communities: { readers: community(['alpha']), others: community(['neighbour']) } }) })
    const shown = (zoneId: string) => ['b', 'c', 'd', 'e'].filter(x => estimate(w.at('a', 200, 'scholar', 'baseline', zoneId), x))
    expect(shown('alpha')).toEqual(['b'])
    expect(shown('neighbour')).toEqual(['b', 'c'])
    expect(w.at('a', 200, 'scholar').resolution.features.get('area-b')!.primary.claim).toMatchObject({ citations: [], isReconstruction: true, recon: { contextClaim: 'q1' } })
  })
})

describe('The timeline', () => {
  it('lists every year in which something changes, whatever the history (120 random worlds)', () => {
    const pick = random(1492), roles = ['commoner', 'merchant', 'scholar'] as const
    let steps = 0
    for (let g = 0; g < 120; g++) {
      const cut = 150 + pick(100), kinds = ['new_rule', 'language_shift', 'part_of'], overlap = pick(60), third = cut + 60 + pick(60)
      const zones = [zone('alpha', ['a'], 1, cut, { precedence: 2 + pick(2) }), zone('beta', ['a'], cut + 1 - overlap, third), zone('gamma', ['a'], third + 1, 600)]
      const channels = Array.from({ length: 3 }, (_, i) => { const from = 20 + pick(400); return contact('c' + i, 'a', ['bcde'[pick(4)]], from, from + pick(80), { [roles[pick(3)]]: pick(2) ? 'probable' : 'hypothetical' }) })
      const book = carrier('book', ['c', 'd'].slice(pick(2)), [copy('first', 'readers', { scholar: 'probable', merchant: 'hypothetical' }, [60 + pick(60), 180 + pick(200)], pick(2) ? { end: { kind: 'lost', year: 390 + pick(50), text: both('gone') } } : {})])
      const links = { [kinds[pick(3)]]: ['alpha>beta'], ...(pick(2) ? { language_shift: ['beta>gamma'] } : {}) }
      const w = world({ zones, channels, networks: [network('road', ['a', 'b', 'c'], 50 + pick(50), 200 + pick(200))], model: model({ legs: { road: { legs: [{ direction: 'both' as const, a: 'a', b: 'b', from: 80 + pick(80), to: 170 + pick(80) }, { direction: 'both' as const, a: 'b', b: 'c', from: 80 + pick(80), to: 170 + pick(80) }] } },
        carriers: [book], communities: { readers: community(pick(2) ? ['alpha'] : ['alpha', 'beta']) }, lineages: lineages(links.language_shift?.length === 1 && links.language_shift[0] === 'alpha>beta' ? { language_shift: ['alpha>beta'] } : links),
        losses: pick(3) ? [] : [{ id: 'fire', kind: 'removed', name: both('fire'), areas: ['a'], targets: ['c'], from: 200 + pick(100), text: both('burnt'), refs: ['kn-fire'] }] }) })
      const role = roles[pick(3)], listed = new Map(zones.map(z => [z.id, new Set(observerChangeYears(w.ctx, w.S.zones.find(q => q.id === z.id)!, inside(w.S.areas[0]), role))]))
      const look = (y: number) => { const o = w.at('a', y, role); return { zone: o.zone.id, map: [...o.resolution.features].map(([id, f]) => `${id}:${f.status}:${f.tier ?? ''}`).sort().join() } }
      for (let y = 2, was = look(1); y <= 600; y++) {
        const now = look(y)
        // A new society is a step of the timeline in any case (figureChangeYears).
        if (now.zone === was.zone && now.map !== was.map) { expect(listed.get(now.zone)!.has(y), `world ${g}, ${role} of ${now.zone}, ${y}: ${was.map} -> ${now.map}`).toBe(true); steps++ }
        was = now
      }
    }
    expect(steps).toBeGreaterThan(500)
  })
})
