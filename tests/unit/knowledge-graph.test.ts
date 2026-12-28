// How far a report may travel through a network of dealings. Everything here happens in an invented world (tests/fixtures/knowledge-world.ts).
import { describe, expect, it } from 'vitest'
import { lifeOf } from '../../src/lib/knowledge/explain'
import { legsBetween, networkEnds, networkReach, networkStarts, reachedTier } from '../../src/lib/knowledge/graph'
import { ROLE_REACH } from '../../src/lib/local'
import { ROLES } from '../../src/lib/roles'
import type { Contact } from '../../src/lib/settlement'
import { fromAstronomical, toAstronomical } from '../../src/lib/years'
import { area, estimate, leg, member, model, network, random, world } from '../fixtures/knowledge-world'

/** a – b – c – d – e, each pair in contact with the next one only. */
const CHAIN = [leg('a', 'b', 100, 200), leg('b', 'c', 100, 200), leg('c', 'd', 100, 200), leg('d', 'e', 100, 200)]
const road = network('road', ['a', 'b', 'c', 'd', 'e'], 100, 200)
const chain = (legs = CHAIN, params = {}, n = road, areas?: Parameters<typeof world>[0]) => world({ networks: [n], model: model({ legs: { [n.id]: { legs } }, params }), ...areas })
const reach = (w: ReturnType<typeof world>, start: string, year: number, edge: 0 | 1 = 0, id = 'road') =>
  Object.fromEntries(networkReach(w.S, w.ctx.model!, w.S.networks.find(n => n.id === id)!, new Map([[start, edge]]), year).map(r => [r.member.area, r]))

describe('A report travels through people, not through a network', () => {
  it('does not turn a cited route or an imported object into probable awareness or a material relay', () => {
    for (const scope of ['route','report','material'] as const) {
      const w = chain([{...leg('a','b'),scope},leg('b','c')])
      expect(estimate(w.at('a',150,'merchant'),'b')).toBe('hypothetical network')
      if (scope === 'material') expect(reach(w,'a',150).c).toBeUndefined()
    }
  })
  it('cites only the dated legs actually used, even after the contact ends', () => {
    const w = chain([{...leg('a','b',100,120), refs:['early']},{...leg('a','b',160,200), refs:['later']}])
    for (const year of [119,130,165]) {
      const facts = lifeOf(w.ctx, w.at('a', year, 'merchant'), 'area-b')
      const refs = facts.flatMap(f => f.refs)
      expect(refs.includes('early')).toBe(year < 160)
      expect(refs.includes('later')).toBe(year >= 160)
      expect(facts.find(f => f.key === 'lifeDirect')?.support).toBe('modelled')
    }
  })
  it('directions constrain each step, the route explanation and the set of permitted origins', () => {
    const legs = [{ ...leg('a','b'), direction: 'a-knows-b' as const }, { ...leg('c','b'), direction: 'b-knows-a' as const }]
    const w = chain(legs)
    expect(reach(w, 'a', 150).c?.path).toEqual(['a','b','c'])
    expect(reach(w, 'c', 150)).toEqual({})
    expect(legsBetween(w.S, w.ctx.model!, road, new Map([['b', 0]]), 150, 'a')).toBeNull()
    const limited = world({ networks:[road], model: model({ legs:{ road:{ legs, origins:['a'] } } }) })
    expect(reach(limited, 'b', 150)).toEqual({})
    expect(reach(limited, 'a', 150, 1)).toEqual({})
    expect(legsBetween(limited.S, limited.ctx.model!, road, new Map([['b', 0]]), 150, 'c')).toBeNull()
  })
  it('no contact in a settlement gap, no relay across one, adjacent phases remain continuous', () => {
    const make = (from: number) => chain([leg('a','b'), leg('b','c',100,120)], {}, road,
      { areas: [area('a',0),area('b',20,{ phases:[{from:100,to:120,economy:'states'},{from,to:180,economy:'farmers'}] }),area('c',40)] })
    expect(reach(make(125), 'a', 123)).toEqual({})
    expect(reach(make(125), 'a', 130).c).toBeUndefined()
    expect(reach(make(121), 'a', 130).c?.recalledFrom).toBe(120)
    expect(reach(make(125), 'a', 181)).toEqual({})
  })
  it('A knows B and B knows C does not make A know D', () => {
    const w = chain(), from = reach(w, 'a', 150)
    expect(Object.keys(from)).toEqual(['b', 'c'])
    expect(from.b).toMatchObject({ legs: 1, path: ['a', 'b'] })
    expect(from.c).toMatchObject({ legs: 2, path: ['a', 'b', 'c'] })
    expect(estimate(w.at('a', 150, 'merchant'), 'b')).toBe('probable network')
    expect(estimate(w.at('a', 150, 'merchant'), 'c')).toBe('hypothetical network_extended')
    expect(estimate(w.at('a', 150, 'merchant'), 'd')).toBeNull()
  })
  it('belonging to the same network is no contact: without a leg nobody meets', () => {
    const w = chain([leg('a', 'b', 100, 200)])
    expect(Object.keys(reach(w, 'a', 150))).toEqual(['b'])
    expect(Object.keys(reach(w, 'e', 150))).toEqual([])
  })
  it('a third pair of hands adds nothing, even if the limit on legs is raised, and without intermediaries only partners remain', () => {
    expect(Object.keys(reach(chain(CHAIN, { maxLegs: 5 }), 'a', 150))).toEqual(['b', 'c'])
    expect(Object.keys(reach(chain(CHAIN, { maxLegs: 1 }), 'a', 150))).toEqual(['b'])
  })
  it('works in both directions and never leads back to where it started', () => {
    const w = chain()
    expect(Object.keys(reach(w, 'e', 150))).toEqual(['c', 'd'])
    expect(Object.keys(reach(w, 'c', 150))).toEqual(['a', 'b', 'd', 'e'])
    expect(estimate(w.at('c', 150, 'merchant'), 'c')).toBe('probable home')
  })
  it('two networks do not join at a shared place', () => {
    const w = world({ networks: [network('north', ['a', 'b'], 100, 200), network('south', ['b', 'c'], 100, 200)], model: model({ legs: { north: { legs: [leg('a', 'b')] }, south: { legs: [leg('b', 'c')] } } }) })
    expect(estimate(w.at('a', 150, 'merchant'), 'b')).toBe('probable network')
    expect(estimate(w.at('a', 150, 'merchant'), 'c')).toBeNull()
  })
  it('explains the shortest way, also when it lies beyond the limits', () => {
    const w = chain(), n = w.S.networks[0], find = (to: string, year = 150) => legsBetween(w.S, w.ctx.model!, n, new Map([['a', 0 as const]]), year, to)
    expect(find('e')).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(find('e', 201)).toBeNull()
  })
})

describe('A report cannot be passed on before it was received', () => {
  it('an intermediary may still tell of dealings that ended within a generation, and not a year longer', () => {
    const w = chain([leg('a', 'b', 100, 200), leg('b', 'c', 100, 120)])
    expect(reach(w, 'a', 120).c.recalledFrom).toBeUndefined()
    expect(reach(w, 'a', 121).c.recalledFrom).toBe(120)
    expect(reach(w, 'a', 150).c.recalledFrom).toBe(120)
    expect(reach(w, 'a', 151).c).toBeUndefined()
  })
  it('the order of the two contacts matters', () => {
    // B met C in 100–120 and A only from 160: nobody in B can still have told A at first hand.
    expect(reach(chain([leg('a', 'b', 160, 200), leg('b', 'c', 100, 120)]), 'a', 160).c).toBeUndefined()
    // The same two contacts the other way round: A had left before B heard of C.
    const late = chain([leg('a', 'b', 100, 120), leg('b', 'c', 160, 200)])
    for (const year of [110, 120, 130, 170]) expect(reach(late, 'a', year).c).toBeUndefined()
  })
  it('a relayed report needs time, a direct meeting does not', () => {
    const w = chain([leg('a', 'b', 100, 200), leg('b', 'c', 150, 200)])
    expect(reach(w, 'b', 150).c.legs).toBe(1)
    expect(reach(w, 'a', 150).c).toBeUndefined()
    expect(reach(w, 'a', 151).c.legs).toBe(2)
    const slow = chain([leg('a', 'b', 100, 200), leg('b', 'c', 150, 200)], { relayLagYears: 20 })
    expect(reach(slow, 'a', 169).c).toBeUndefined()
    expect(reach(slow, 'a', 170).c.legs).toBe(2)
  })
  it('starts and ends with the contact, the membership and the settlement of both sides', () => {
    const w = chain()
    expect(reach(w, 'a', 99)).toEqual({})
    expect(Object.keys(reach(w, 'a', 100))).toEqual(['b'])
    expect(Object.keys(reach(w, 'a', 200))).toEqual(['b', 'c'])
    expect(reach(w, 'a', 201)).toEqual({})
    const late = chain([leg('a', 'b')], {}, network('road', ['a', member('b', { from: 130, to: 140 })], 100, 200))
    expect([129, 130, 140, 141].map(y => !!reach(late, 'a', y).b)).toEqual([false, true, true, false])
    const empty = chain([leg('a', 'b')], {}, road, { areas: [area('a', 0), area('b', 20, { phases: [{ from: 160, to: 2026, economy: 'states' }] }), area('c', 40), area('d', 60), area('e', 80)] })
    expect([159, 160].map(y => !!reach(empty, 'a', y).b)).toEqual([false, true])
  })
  it('counts years across the change of era, where there is no year 0', () => {
    const w = chain([leg('a', 'b', -100, 200), leg('b', 'c', -100, -5)], {}, network('road', ['a', 'b', 'c'], -100, 200))
    expect(reach(w, 'a', 26).c.recalledFrom).toBe(-5)
    expect(reach(w, 'a', 27).c).toBeUndefined()
  })
})

describe('Strength of a report', () => {
  const tiers = (w: ReturnType<typeof world>, to: string, year = 150) => ROLES.map(role => estimate(w.at('a', year, role), to)?.split(' ')[0] ?? null)
  it('a network citation cannot establish a specific pair, its reverse or its later probable memory', () => {
    const w = chain([{...leg('a','b',100,150), refs:[]}, leg('b','c')])
    for (const [from,to] of [['a','b'],['b','a']]) {
      const o = w.at(from, 150, 'merchant')
      expect(estimate(o,to)).toBe('hypothetical network')
      expect(lifeOf(w.ctx,o,'area-'+to).some(f=>f.key==='lifeUncitedLeg' && f.support==='missing')).toBe(true)
      expect(estimate(w.at(from,151,'merchant'),to)).toBe('hypothetical memory')
      expect(estimate(w.at(from,181,'merchant'),to)).toBeNull()
    }
    expect(estimate(w.at('a',150,'merchant'),'c')).toBe('hypothetical network_extended')
    expect(reachedTier(reach(w,'a',150,1).a,'probable','hypothetical')).toBe('hypothetical')
  })
  it('every occupation gets what its table allows, and one intermediary costs one step', () => {
    const w = chain(), byRole = Object.fromEntries(ROLES.map((r, i) => [r, [tiers(w, 'b')[i], tiers(w, 'c')[i]]]))
    expect(byRole).toEqual({ commoner: [null, null], merchant: ['probable', 'hypothetical'], traveller: [null, null], official: ['hypothetical', null], scholar: ['hypothetical', null] })
  })
  it('a contact that is itself a guess never supports more than a hypothesis, and nothing at second hand', () => {
    const w = chain([leg('a', 'b', 100, 200, 'hypothetical'), leg('b', 'c', 100, 200)])
    expect(tiers(w, 'b')[ROLES.indexOf('merchant')]).toBe('hypothetical')
    expect(tiers(w, 'c')).toEqual([null, null, null, null, null])
    const far = chain([leg('a', 'b', 100, 200), leg('b', 'c', 100, 200, 'hypothetical')])
    expect(tiers(far, 'c')).toEqual([null, null, null, null, null])
  })
  it('the outer members of a network are known one step less', () => {
    const w = chain(CHAIN, {}, network('road', ['a'], 100, 200, ['b', 'c', 'd', 'e']))
    expect(tiers(w, 'b')).toEqual(ROLES.map(r => (r === 'merchant' ? 'hypothetical' : null)))
    expect(tiers(w, 'c')).toEqual([null, null, null, null, null])
  })
  it('neighbours at the edge meet the first area themselves, which already counts as a leg', () => {
    const near = reach(chain(), 'a', 150, 1)
    expect(near.a).toMatchObject({ legs: 1, path: ['a'] })
    expect(near.b).toMatchObject({ legs: 2, path: ['a', 'b'] })
    expect(near.c).toBeUndefined()
  })
  it('an endpoint that has to be entered from elsewhere gives nothing to the people next to it', () => {
    // a and b touch, the road starts in b and leads far away.
    const areas = [area('a', 0), area('b', 5, { adjacent: ['a'] }), area('c', 60)], n = network('road', ['b', 'c'], 100, 200)
    const open = world({ areas, networks: [n], model: model({ legs: { road: { legs: [leg('b', 'c')] } } }) }), closed = world({ areas, networks: [n], model: model({ legs: { road: { legs: [leg('b', 'c')], origins: ['b'] } } }) })
    expect(estimate(open.at('a', 150, 'merchant'), 'c')).toBe('hypothetical network_extended')
    expect(estimate(closed.at('a', 150, 'merchant'), 'c')).toBeNull()
    expect(estimate(closed.at('b', 150, 'merchant'), 'c')).toBe('probable network')
  })
})

describe('Random networks', () => {
  /** What the rules say, spelled out: try every order of people and every pair of years. */
  function bruteForce(w: ReturnType<typeof world>, start: string, year: number, P: { witnessYears: number; relayLagYears: number }) {
    const n = w.S.networks[0], legs = w.ctx.model!.legs[n.id].legs, now = toAstronomical(year), out = new Map<string, Set<string>>()
    const core = new Set(n.core.map(m => m.area)), of = new Map([...n.core, ...n.extended].map(m => [m.area, m]))
    const active = (l: typeof legs[number], t: number) => [n, l, of.get(l.a)!, of.get(l.b)!].every(x => t >= toAstronomical(x.from ?? -9999) && t <= toAstronomical(x.to ?? 9999))
    const touching = (x: string) => legs.flatMap(l => (l.a === x ? [{ l, to: l.b }] : l.b === x ? [{ l, to: l.a }] : []))
    const guess = (...c: (Contact | undefined)[]) => c.includes('hypothetical')
    const add = (to: string, legsUsed: number, weak: boolean) => {
      const r = { member: of.get(to)!, core: core.has(to), legs: legsUsed, path: [], contact: (weak ? 'hypothetical' : 'attested') as Contact }
      for (const role of ROLES) { const t = reachedTier(r, ROLE_REACH[role][2], ROLE_REACH[role][3]); if (t) (out.get(to) ?? out.set(to, new Set()).get(to)!).add(role + ':' + t) }
    }
    if (!(now >= toAstronomical(Math.max(n.from, of.get(start)!.from ?? -9999)) && now <= toAstronomical(Math.min(n.to, of.get(start)!.to ?? 9999)))) return out
    for (const one of touching(start)) if (active(one.l, now)) {
      add(one.to, 1, guess(of.get(start)!.contact, one.l.contact, of.get(one.to)!.contact))
      for (const two of touching(one.to)) if (two.to !== start)
        for (let t = now - P.witnessYears; t <= now - P.relayLagYears; t++) if (active(two.l, t)) { add(two.to, 2, guess(of.get(start)!.contact, one.l.contact, of.get(one.to)!.contact, two.l.contact, of.get(two.to)!.contact)); break }
    }
    return out
  }
  it('give exactly what an exhaustive search through people and years finds (1,500 networks, three years each)', () => {
    const pick = random(20261223), ids = ['a', 'b', 'c', 'd', 'e', 'f'], areas = ids.map((id, i) => area(id, i * 20)), kinds: Contact[] = ['attested', 'attested', 'attested', 'probable', 'probable', 'hypothetical']
    let reached = 0, relayed = 0
    for (let g = 0; g < 1500; g++) {
      const from = fromAstronomical(-60 + pick(30)), year = (base: number, spread: number) => fromAstronomical(base + pick(spread))
      const members = ids.map(id => (pick(3) ? member(id, { contact: kinds[pick(6)] }) : member(id, { contact: kinds[pick(6)], from: year(-60, 60), to: year(20, 80) })))
      const n = network('road', members.slice(0, 4), from, fromAstronomical(80), members.slice(4)), legs = []
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (pick(5) < 2) { const start = -60 + pick(100); legs.push(leg(ids[i], ids[j], fromAstronomical(start), fromAstronomical(start + pick(90)), kinds[pick(6)])) }
      const params = { witnessYears: 10 + pick(30), relayLagYears: pick(8) }, w = world({ areas, networks: [n], model: model({ legs: { road: { legs } }, params }) })
      for (let k = 0; k < 3; k++) {
        const start = ids[pick(6)], y = year(-50, 120), expected = bruteForce(w, start, y, params), found = networkReach(w.S, w.ctx.model!, n, new Map([[start, 0 as const]]), y)
        const best = (roles: Set<string>) => ROLES.map(r => (roles.has(r + ':probable') ? r + ':probable' : roles.has(r + ':hypothetical') ? r + ':hypothetical' : '')).join()
        const got = new Map(found.map(r => [r.member.area, new Set(ROLES.flatMap(role => { const t = reachedTier(r, ROLE_REACH[role][2], ROLE_REACH[role][3]); return t ? [role + ':' + t] : [] }))]))
        expect([...got].map(([a, s]) => a + ' ' + best(s)).sort(), `network ${g}, ${start} in ${y}`).toEqual([...expected].map(([a, s]) => a + ' ' + best(s)).sort())
        reached += got.size; relayed += found.filter(r => r.legs === 2).length
        // Whatever the graph looks like, a report through somebody else is never more than a hypothesis.
        for (const r of found) if (r.legs > 1) expect(reachedTier(r, 'probable', 'hypothetical')).not.toBe('probable')
      }
    }
    // The comparison would be worthless if hardly anything was reached.
    expect(reached).toBeGreaterThan(1000)
    expect(relayed).toBeGreaterThan(200)
  })
  it('change only in the years the timeline lists', () => {
    const pick = random(7), ids = ['a', 'b', 'c', 'd'], areas = ids.map((id, i) => area(id, i * 20))
    for (let g = 0; g < 60; g++) {
      const legs = [['a', 'b'], ['b', 'c'], ['c', 'd'], ['a', 'd']].map(([a, b]) => { const s = 100 + pick(80); return leg(a, b, s, s + 5 + pick(60)) })
      const w = world({ areas, networks: [network('road', ids, 100, 230)], model: model({ legs: { road: { legs } } }) }), n = w.S.networks[0]
      const steps = new Set([...networkStarts(w.S, w.ctx.model!, n), ...networkEnds(w.S, w.ctx.model!, n).map(y => y + 1)])
      const look = (y: number) => JSON.stringify(networkReach(w.S, w.ctx.model!, n, new Map([['a', 0 as const]]), y).map(r => [r.member.area, r.legs]))
      for (let y = 101; y <= 230; y++) if (look(y) !== look(y - 1)) expect(steps.has(y), `network ${g}, year ${y}`).toBe(true)
    }
  })
})
