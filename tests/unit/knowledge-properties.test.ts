// What must hold everywhere, not only in the cases somebody thought of (those are in knowledge-history.test.ts): one person in every region of the atlas,
// at ten moments of history, in every occupation. The rules and their sources are in docs/KNOWLEDGE_DIFFUSION.md.
import { beforeAll, describe, expect, it } from 'vitest'
import { figureAt, figureChangeYears } from '../../src/lib/figure'
import { MODEL, PARAMETERS, paramsWith, type Params } from '../../src/lib/knowledge/model'
import { attestationDate, type LocalCtx, type Observer } from '../../src/lib/local'
import { buildIndex, type ResolvedFeature } from '../../src/lib/resolve'
import { ROLES, type RoleId } from '../../src/lib/roles'
import { activeAt, type Channel, type Pos } from '../../src/lib/settlement'
import { addYears, yearsBetween } from '../../src/lib/years'
import { AFRICA, AMERICAS, anythingAbout, ASIA, atlas, ctx, EUROPE, featureOf, geometry, land, observe, OCEANIA, OLD_WORLD, S, SPOTS, strength } from '../fixtures/atlas-world'

const YEARS = [-2500, -300, 800, 1200, 1491, 1700, 1801, 1850, 1950, 2026]
interface Seen { spot: string; year: number; role: RoleId; o: Observer }
let seen: Seen[] = []
beforeAll(() => { seen = [...SPOTS].flatMap(([spot, pos]) => YEARS.flatMap(year => ROLES.flatMap(role => { const o = observe(pos, year, role); return o ? [{ spot, year, role, o }] : [] }))) })
const who = ({ spot, year, role }: Seen) => `${spot} ${year} ${role}`
/** Every entry of every person that breaks a rule. */
const breaking = (rule: (f: ResolvedFeature, s: Seen) => boolean) =>
  seen.flatMap(s => [...s.o.resolution.features.values()].filter(f => !rule(f, s)).map(f => `${who(s)}: ${f.featureId} ${strength(f)}`)).slice(0, 5)
const basis = (f: ResolvedFeature) => f.primary.claim.recon!

describe('Oceans divide the world until somebody crosses them', () => {
  // People who lived on both sides of the Bering Strait, Norsemen, and Genoese sailors who had heard of Markland (Galvaneus Flamma, about 1340).
  const north = ['chukotka', 'siberia-east', 'scandinavia', 'iceland-faroe', 'italy']
  const beringia = ['alaska-southwest', 'arctic-na', 'greenland-coast']
  const known = (spots: string[], targets: string[], until: number) =>
    seen.filter(s => s.year <= until && spots.includes(s.spot)).flatMap(s => anythingAbout(s.o, targets).map(x => `${who(s)}: ${x}`))
  it('nobody in the Old World knew of the Americas before 1492, except in the far north and in Genoa', () => {
    // One place is documented rather than modelled: about 1075 Adam of Bremen wrote down what the Danes told him about Vinland.
    const adam = 'northeast-north-america: '
    expect(known(OLD_WORLD.filter(a => !north.includes(a)), AMERICAS, 1491).filter(x => !x.includes(adam))).toEqual([])
    expect(known(OLD_WORLD.filter(a => !north.includes(a)), AMERICAS, 1000).filter(x => x.includes(adam))).toEqual([])
  })
  it('nobody in the Americas knew of the Old World before 1492, except in the far north', () => {
    expect(known(AMERICAS.filter(a => !beringia.includes(a)), OLD_WORLD, 1491)).toEqual([])
  })
  it('Polynesia, Australia and New Zealand were unknown to Europe, Africa, mainland Asia and the Americas before 1500, and the other way round', () => {
    const far = OCEANIA.filter(a => !['new-guinea', 'melanesia', 'micronesia'].includes(a))
    const rest = [...EUROPE, ...AFRICA, ...AMERICAS, ...ASIA.filter(a => !['wallacea', 'philippines', 'maritime-southeast-asia'].includes(a))]
    expect(known(rest, far, 1491)).toEqual([])
    expect(known(far, rest, 1491)).toEqual([])
  })
  it('nobody knew of Antarctica before it had been sighted', () => {
    expect(seen.filter(s => s.year < 1840).flatMap(s => anythingAbout(s.o, ['horizon-antarctica']))).toEqual([])
  })
  it('no choice of parameters changes that', () => {
    // Both ends of every plausible range, in the year in which networks reached furthest.
    const wrong: string[] = []
    const spots = [...SPOTS].filter(([id]) => ['iberia', 'maghreb-libya', 'west-african-coast', 'swahili-coast', 'levant', 'tarim-dzungaria', 'north-china', 'japan', 'maritime-southeast-asia', 'central-mexico', 'central-andes', 'mississippi-valley', 'northern-australia'].includes(id))
    for (const name of Object.keys(PARAMETERS) as (keyof Params)[]) for (const side of ['low', 'high'] as const) {
      const other: LocalCtx = { ...ctx, model: { ...MODEL, params: paramsWith(name, side) } }
      for (const [id, pos] of spots) for (const role of ['merchant', 'scholar'] as const) {
        const o = figureAt(other, land, pos, 1491, role, 'reconstruction', 'en', null, false).observer, away = AMERICAS.includes(id) ? OLD_WORLD : AMERICAS
        wrong.push(...anythingAbout(o, OCEANIA.includes(id) ? [...EUROPE, ...AFRICA, ...AMERICAS] : away).map(x => `${name} ${side}: ${id} ${role} ${x}`))
      }
    }
    expect(wrong).toEqual([])
  })
})

describe('Knowledge does not spread by itself', () => {
  it('before 1801 most people knew a handful of regions and nobody a quarter of the world', () => {
    for (const role of ROLES) for (const year of YEARS.filter(y => y < 1801)) {
      const counts = seen.filter(s => s.role === role && s.year === year).map(s => S.areas.filter(a => s.o.resolution.features.has('area-' + a.id)).length).sort((a, b) => a - b)
      expect(counts[counts.length >> 1], `median, ${role} ${year}`).toBeLessThanOrEqual(role === 'commoner' ? 3 : 6)
      expect(counts[counts.length - 1], `most, ${role} ${year}`).toBeLessThan(S.areas.length / 4)
    }
  })
  it('requires a reference for each link in any probable network result', () => {
    expect(breaking(f => {
      if (f.status !== 'reconstructed' || f.tier !== 'probable' || !basis(f).ring.startsWith('network')) return true
      const { networkId, legs, legIndices } = basis(f)
      return !!networkId && !!legIndices?.length && legIndices.length === legs &&
        legIndices.every(i => !!MODEL.legs[networkId].legs[i].refs?.length)
    })).toEqual([])
  })
  it('only people who took part in an exchange network hear through it', () => {
    expect(breaking((f, { role }) => f.status !== 'reconstructed' || !basis(f).ring.startsWith('network') || ['merchant', 'official', 'scholar'].includes(role))).toEqual([])
  })
  it('every intermediary and every doubtful contact costs certainty', () => {
    expect(breaking(f => f.status !== 'reconstructed' || !basis(f).ring.startsWith('network') || (basis(f).path!.length <= MODEL.params.maxLegs + 1
      && (f.tier !== 'probable' || (basis(f).path!.length <= 2 && basis(f).contact !== 'hypothetical'))))).toEqual([])
  })
  it('continents are not shown before 1801 unless a map or a dated contact showed them', () => {
    expect(breaking((f, { year }) => year > 1800 || !f.featureId.startsWith('area-horizon-') || (['record', 'memory', 'information'].includes(basis(f).ring)))).toEqual([])
  })
  it('occupations differ, and the difference is not a fixed ranking', () => {
    const sets = new Map(seen.map(s => [who(s), new Set(s.o.resolution.features.keys())]))
    const more = (a: RoleId, b: RoleId) => seen.filter(s => s.role === a && s.year < 1801).filter(s => { const other = sets.get(who({ ...s, role: b })); return other && [...sets.get(who(s))!].some(id => !other.has(id)) }).length
    for (const [a, b] of [['merchant', 'commoner'], ['official', 'commoner'], ['scholar', 'commoner'], ['merchant', 'scholar'], ['scholar', 'merchant'], ['official', 'merchant'], ['merchant', 'official']] as const)
      expect(more(a, b), `${a} knows something a ${b} does not`).toBeGreaterThan(10)
  })
})

describe('Memory and records keep to their limits', () => {
  it('memory needs a last year, fades in two steps and ends after a lifetime', () => {
    const { witnessYears, livingMemoryYears } = MODEL.params
    let remembered = 0
    for (const s of seen) for (const [id, m] of s.o.remembered) {
      const label = `${who(s)}: ${id}`, age = yearsBetween(m.lastYear, s.year)
      remembered++
      expect(m.age, label).toBe(age)
      expect(age, label).toBeGreaterThan(0)
      expect(age, label).toBeLessThanOrEqual(m.held.status === 'documented' || m.held.tier === 'probable' ? livingMemoryYears : witnessYears)
      expect(m.state, label).toBe(age <= witnessYears ? 'witnesses' : 'handed_down')
      if (age > witnessYears) expect(m.tier, label).toBe('hypothetical')
      // Never stronger than what it recalls, and only from people who lived here then.
      if (m.held.tier === 'hypothetical') expect(m.tier, label).toBe('hypothetical')
      expect(activeAt(m.holder.zone, m.lastYear), label).toBe(true)
      expect(basis(s.o.resolution.features.get(id)!).ring, label).toBe('memory')
    }
    expect(remembered).toBeGreaterThan(100)
  })
  it('a record needs a dated copy, and only a dated one is more than a possibility', () => {
    let recorded = 0
    for (const s of seen) for (const [id, r] of s.o.recorded) {
      const label = `${who(s)}: ${id} from ${r.carrier.id}/${r.copy.id}`
      recorded++
      expect(r.since, label).toBeLessThanOrEqual(s.year)
      expect(r.state, label).toBe(s.year <= r.last ? 'dated' : 'assumed')
      if (r.state === 'assumed') { expect(r.tier, label).toBe('hypothetical'); expect(yearsBetween(r.last, s.year), label).toBeLessThanOrEqual(MODEL.params.recordYears) }
      if (r.tier === 'probable') expect(r.copy.reason, label).toBeTruthy()
      if (r.claim) expect(r.claim.evidenceYear, label).toBeLessThanOrEqual(r.since)
    }
    expect(recorded).toBeGreaterThan(100)
  })
  it('the end of a dated contact is never the end of the knowledge', () => {
    // Every contact and every communication centre that ended before the present: the year after, those who had taken part still knew.
    const wrong: string[] = []
    let checked = 0
    for (const c of [...S.channels, ...MODEL.hubs] as Channel[]) {
      if (c.to >= S.range.to || c.to < S.range.from) continue
      const spots: Pos[] = c.site ? [c.site] : c.areas?.length ? c.areas.map(a => SPOTS.get(a)!) : S.zones.filter(z => c.zones?.includes(z.id)).flatMap(z => z.areaIds.map(a => SPOTS.get(a)!))
      for (const pos of spots) for (const role of ROLES) {
        const last = observe(pos, c.to, role), next = observe(pos, addYears(c.to, 1), role)
        for (const t of c.targets) {
          const f = last?.resolution.features.get(featureOf(t))
          if (!last?.channels.includes(c) || !f || !c.roles[role]) continue
          checked++
          // Where the people themselves were replaced or a loss is documented, there is nobody left to remember.
          const replaced = next?.lineage?.stop && ['replaced', 'unsettled'].includes(next.lineage.stop.kind) && next.lineage.stop.year > c.to
          if (!next?.resolution.features.has(featureOf(t)) && !replaced && !next?.suppressed.some(x => x.featureId === featureOf(t))) wrong.push(`${c.name.en} ${c.to} ${role} ${t}`)
        }
      }
    }
    expect(wrong).toEqual([])
    expect(checked).toBeGreaterThan(100)
  })
})

describe('Evidence and estimate stay apart', () => {
  it('an estimate carries no citation, no date of attestation and no claim to be a fact', () => {
    expect(breaking(f => f.status !== 'reconstructed' || (f.claims.every(v => v.claim.isReconstruction && !v.claim.citations.length && !v.claim.sourceIds.length && attestationDate(v.claim) === null
      && v.claim.evidenceBasis === 'plausible_estimate' && v.claim.confidence === 'uncertain') && !!f.tier))).toEqual([])
    expect(breaking(f => f.status === 'reconstructed' || (!f.primary.claim.isReconstruction && !f.tier))).toEqual([])
  })
  it('“Documented only” shows no trace of the model, and the model never hides a document', () => {
    for (const [spot, pos] of SPOTS) for (const year of [-300, 1200, 1491, 1850, 2026]) for (const role of ['commoner', 'merchant', 'scholar'] as const) {
      const strict = observe(pos, year, role, 'attested')
      if (!strict) continue
      const label = `${spot} ${year} ${role}`, full = observe(pos, year, role)!
      expect([...strict.resolution.features.values()].every(f => f.status === 'documented' && f.primary.claim.evidenceBasis === 'direct_evidence' && ['passage_supports','expert_reviewed'].includes(f.primary.claim.verification.level)), label).toBe(true)
      expect([strict.lineage, strict.horizon, strict.remembered.size, strict.recorded.size, strict.suppressed.length, strict.counts.probable, strict.counts.hypothetical, strict.networkContacts.length], label).toEqual([null, null, 0, 0, 0, 0, 0, 0])
      for (const id of strict.resolution.features.keys()) expect(['documented', 'inferred'], `${label} ${id}`).toContain(full.resolution.features.get(id)?.status)
    }
  })
  it('the engine leaves the data as they are', () => {
    const before = JSON.stringify([S.channels, S.zones, MODEL]), claims = JSON.stringify(atlas.claims.slice(0, 200))
    for (const [, pos] of [...SPOTS].slice(0, 30)) for (const role of ROLES) observe(pos, 1491, role)
    expect(JSON.stringify([S.channels, S.zones, MODEL]) === before).toBe(true)
    expect(JSON.stringify(atlas.claims.slice(0, 200)) === claims).toBe(true)
  })
})

describe('The result depends on the question only', () => {
  const picture = (o: Observer | null) => o && JSON.stringify([...o.resolution.features].map(([id, f]) => [id, strength(f), f.primary.claim.recon ?? f.primary.claim.id]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))))
  it('the same in any order and with empty caches', () => {
    const fresh: LocalCtx = { index: buildIndex(atlas), S: { ...S }, geometry: { ...geometry } }
    const sample = seen.filter((_, i) => i % 37 === 0).reverse()
    for (const s of sample) expect(picture(figureAt(fresh, land, SPOTS.get(s.spot)!, s.year, s.role, 'reconstruction', 'en', null, false).observer), who(s)).toBe(picture(s.o))
  })
  it('nothing changes between two steps of the timeline', () => {
    const wrong: string[] = []
    ;[...SPOTS].filter((_, i) => i % 6 === 0).forEach(([spot, pos], i) => {
      const role = ROLES[i % ROLES.length], years = figureChangeYears(ctx, land, pos, role, 'reconstruction')
      years.forEach((from, k) => {
        const to = k + 1 < years.length ? addYears(years[k + 1], -1) : S.range.to
        if (to <= from || k % 3) return
        const middle = addYears(from, Math.floor(yearsBetween(from, to) / 2)), start = picture(observe(pos, from, role))
        for (const y of [middle, to]) if (picture(observe(pos, y, role)) !== start) wrong.push(`${spot} ${role}: ${y} differs from ${from}`)
      })
    })
    expect(wrong).toEqual([])
  })
  it('better access never takes anything away', () => {
    const rank = (f?: ResolvedFeature) => (!f ? 0 : f.status !== 'reconstructed' ? 3 : f.tier === 'probable' ? 2 : 1), wrong: string[] = []
    for (const [spot, pos] of SPOTS) for (const year of [800, 1700, 1900]) for (const role of ['commoner', 'scholar'] as const) {
      const [low, mid, high] = (['restricted', 'baseline', 'connected'] as const).map(a => observe(pos, year, role, 'reconstruction', a)?.resolution.features ?? new Map<string, ResolvedFeature>())
      for (const [a, b, name] of [[low, mid, 'restricted > usual'], [mid, high, 'usual > connected']] as const) for (const [id, f] of a) if (rank(f) > rank(b.get(id))) wrong.push(`${spot} ${year} ${role} ${id}: ${name}`)
    }
    expect(wrong).toEqual([])
  })
})
