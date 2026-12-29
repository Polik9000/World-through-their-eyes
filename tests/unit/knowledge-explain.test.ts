// The explanation of an estimate: where it came from, what keeps it, who else had it and why it ended. It must be there for every entry, in both languages,
// with sources that exist, and it must say plainly what is documented, what the model assumes and where the evidence stops.
import { describe, expect, it } from 'vitest'
import { sentence } from '../../src/components/KnowledgeStory'
import { cs } from '../../src/i18n/cs'
import { en } from '../../src/i18n/en'
import { makeT, type Lang } from '../../src/i18n'
import { aroundOf, finish, lensOf, lifeOf, PLAIN_RINGS, stretchOf, whyAbsent, type Fact } from '../../src/lib/knowledge/explain'
import { horizons } from '../../src/lib/modern'
import type { Observer } from '../../src/lib/local'
import { ROLES, type RoleId } from '../../src/lib/roles'
import { addYears, setYearLocale } from '../../src/lib/years'
import { atlas, ctx, featureOf, land, observe, PLACES, S, SPOTS, strength, type Place } from '../fixtures/atlas-world'

const names = { en: new Map([...S.areas.map(a => ['area-' + a.id, a.name.en] as const), ...horizons.map(h => ['area-' + h.id, h.name.en] as const)]),
  cs: new Map([...S.areas.map(a => ['area-' + a.id, a.name.cs] as const), ...horizons.map(h => ['area-' + h.id, h.name.cs] as const)]) }
function say(fact: Fact, lang: Lang) { setYearLocale(lang); const s = sentence(fact, { t: makeT(lang), lang, names: names[lang] }); setYearLocale('en'); return s }
const known = new Set([...Object.keys(S.bibliography), ...atlas.sources.map(s => s.id)])
/** What is wrong with a list of facts, if anything. */
function faults(facts: Fact[]): string[] {
  const out: string[] = []
  for (const f of facts) {
    if (!(f.label in en) || !(f.label in cs)) out.push(`label ${f.label}`)
    if (f.key && (!(f.key in en) || !(f.key in cs))) out.push(`key ${f.key}`)
    if (!f.key && !f.text) out.push('nothing to say')
    for (const lang of ['en', 'cs'] as const) {
      const s = say(f, lang)
      if (!s.trim() || /[{}]|undefined|NaN|null|\bInfinity\b/.test(s)) out.push(`${lang}: “${s}”`)
      if (!/[.!?”“)]$/.test(s.trim())) out.push(`${lang}: no end: “${s}”`)
    }
    if (f.text && f.text.en === f.text.cs) out.push(`not translated: ${f.text.en}`)
    for (const r of f.refs) if (!known.has(r)) out.push(`unknown source ${r}`)
  }
  return out
}
const people = [...SPOTS].flatMap(([spot, pos], i) => [-300, 1200, 1491, 1700, 1850, 1950].flatMap((year, j) => {
  const role = ROLES[(i + j) % ROLES.length], o = observe(pos, year, role)
  return o ? [{ label: `${spot} ${year} ${role}`, o }] : []
}))
const plain = (o: Observer, id: string) => { const b = o.resolution.features.get(id)!.primary.claim.recon; return !b || PLAIN_RINGS.has(b.ring) }

describe('Every estimate can explain itself', () => {
  it('has an origin, says what each step rests on and names sources that exist, in English and in Czech', () => {
    const wrong: string[] = []
    let explained = 0
    for (const { label, o } of people) for (const [id, f] of o.resolution.features) {
      const facts = lifeOf(ctx, o, id)
      if (plain(o, id)) { if (facts.length) wrong.push(`${label} ${id}: more than its one sentence`); continue }
      explained++
      if (facts[0]?.label !== 'lifeOrigin') wrong.push(`${label} ${id}: ${strength(f)} has no origin`)
      if (facts.some(x => !x.support)) wrong.push(`${label} ${id}: a step without a basis`)
      if (f.primary.claim.recon!.ring === 'memory' && !facts.some(x => x.label === 'lifeLasts' && x.support === 'modelled')) wrong.push(`${label} ${id}: memory not marked as an assumption`)
      if (f.primary.claim.recon!.ring === 'record' && !facts.some(x => x.label === 'lifeTraces' && x.support === 'documented' && x.refs.length)) wrong.push(`${label} ${id}: a record without a dated trace`)
      wrong.push(...faults(facts).map(x => `${label} ${id}: ${x}`))
    }
    expect(wrong.slice(0, 8)).toEqual([])
    expect(explained).toBeGreaterThan(500)
  })
  it('a stretch of years ends where the entry does', () => {
    const wrong: string[] = []
    let ended = 0
    people.filter((_, i) => i % 11 === 0).forEach(({ label, o }) => {
      const lens = lensOf(ctx, land, o)
      for (const id of [...o.resolution.features.keys()].slice(0, 6)) {
        const spans = finish(stretchOf(lens, o.year, id)), first = spans[0], last = spans[spans.length - 1], at = (y: number) => lens.at(y)?.resolution.features.get(id)
        if (!spans.some(s => s.from <= o.year && o.year <= s.to)) wrong.push(`${label} ${id}: misses its own year`)
        for (const s of spans) for (const y of [s.from, s.to]) if ((at(y)?.status === 'reconstructed' ? at(y)!.tier : at(y) && (at(y)!.status === 'documented' ? 'documented' : 'hypothetical')) !== s.tier) wrong.push(`${label} ${id} ${y}: not ${s.tier}`)
        if (first.from > S.range.from && at(addYears(first.from, -1))) wrong.push(`${label} ${id}: known before ${first.from}`)
        if (last.to < S.range.to) { ended++; if (at(addYears(last.to, 1))) wrong.push(`${label} ${id}: known after ${last.to}`) }
        wrong.push(...faults(finish(aroundOf(lens, o, id))).map(x => `${label} ${id}: ${x}`))
      }
    })
    expect(wrong.slice(0, 8)).toEqual([])
    expect(ended).toBeGreaterThan(20)
  })
  it('a missing place has a reason, or the atlas admits that it has none', () => {
    const wrong: string[] = []
    people.filter((_, i) => i % 13 === 0).forEach(({ label, o }, i) => {
      const lens = lensOf(ctx, land, o), all = [...S.areas.map(a => 'area-' + a.id), ...horizons.map(h => 'area-' + h.id)]
      for (const id of all.filter((x, k) => (k + i) % 9 === 0 && !o.resolution.features.has(x))) {
        const facts = finish(whyAbsent(lens, o, id))
        if (!facts.some(f => f.support) && !facts.some(f => f.label === 'lifeRelated')) wrong.push(`${label} ${id}: no reason`)
        wrong.push(...faults(facts).map(x => `${label} ${id}: ${x}`))
      }
    })
    expect(wrong.slice(0, 8)).toEqual([])
  })
  it('“Documented only” and closed borders need no explanation of the model', () => {
    for (const o of [observe(PLACES.Rome, 100, 'merchant', 'attested')!, observe(PLACES.Rome, 100, 'merchant', 'reconstruction', 'restricted')!])
      expect(finish(whyAbsent(lensOf(ctx, land, o), o, 'area-japan'))).toEqual([])
  })
})

/** Place, year, role, region, then the lines that must appear: a key of the interface or a part of the sentence. */
type Case = [place: Place, year: number, role: RoleId, target: string, lines: string[], support?: Fact['support']]
const story = (place: Place, year: number, role: RoleId, target: string) => {
  const o = observe(PLACES[place], year, role)!, id = featureOf(target), lens = lensOf(ctx, land, o), shown = o.resolution.features.has(id)
  return { shown, facts: shown ? [...lifeOf(ctx, o, id), ...finish(aroundOf(lens, o, id))] : finish(whyAbsent(lens, o, id)) }
}
const has = (facts: Fact[], line: string) => facts.some(f => f.key === line || say(f, 'en').includes(line))

describe('Why it is on the map', () => {
  it.each<Case>([
    ['Calicut', 1440, 'commoner', 'south-china', ['lifeContact', 'lifeWitnesses', '1433']],
    ['Tenochtitlan', 1577, 'official', 'iberia', ['lifeContact', 'lifeHandedDown', '1535']],
    ['Kyoto', 1300, 'scholar', 'nalanda', ['carrier_text', 'Xuanzang', '1102 CE', 'lifeBetweenTraces', 'readers in Japan']],
    ['Moscow', 1650, 'scholar', 'horizon-north-america', ['carrier_map', '1637 CE', 'lifeTraces']],
    ['Philadelphia', 1700, 'commoner', 'british-isles', ['lifeOrigin', 'lifeSpanTier']],
    ['Luoyang', 200, 'merchant', 'central-asia-steppe', ['lifeNetwork', 'lifeRelay', 'loses one level of certainty']],
    ['Luoyang', 200, 'merchant', 'tarim-dzungaria', ['lifeNetwork', 'lifeDirect']],
    ['Luoyang', 100, 'merchant', 'tarim-dzungaria', ['lifeContact']],
    ['London', 1950, 'commoner', 'horizon-asia', ['at least some schooling', 'lifeRoles']],
    ['Kabul', 2020, 'commoner', 'horizon-africa', ['schooling and literacy, separate indicators']],
  ])('%s %i %s → %s', (place, year, role, target, lines) => {
    const { shown, facts } = story(place, year, role, target)
    expect(shown).toBe(true)
    for (const line of lines) expect(has(facts, line) || facts.some(f => f.label === line), `${line} in ${facts.map(f => say(f, 'en')).join(' | ')}`).toBe(true)
  })
})

describe('Why it is not on the map', () => {
  it('distinguishes the Mecca tradition from a regional commercial connection at Kilwa', () => {
    const o = observe(PLACES.Kilwa,1200,'merchant')!
    expect(o.resolution.features.has('mecca')).toBe(true)
    expect(o.resolution.features.has('area-arabia')).toBe(false)
    const report = observe(PLACES.Kilwa,1331,'merchant')!.channels.find(c => c.id === 'kilwa-battuta')
    expect(report?.targets).toEqual(['zambezi-southeast-africa'])
  })
  it.each<Case>([
    ['Calicut', 1470, 'commoner', 'south-china', ['gapLast', '1463', 'gapFadedGuess'], 'modelled'],
    ['Kongo', 1730, 'official', 'iberia', ['gapLast', '1721', 'gapFaded', 'not a recorded act of forgetting'], 'modelled'],
    ['Sendai', 1650, 'scholar', 'iberia', ['gapLast', 'confiscated', 'Official'], 'documented'],
    ['Philadelphia', 1500, 'merchant', 'british-isles', ['gapFirst', 'gapNoWay'], 'missing'],
    ['Rome', 100, 'merchant', 'japan', ['gapNoWay', 'not proof that they did not know'], 'missing'],
    ['Luoyang', 100, 'merchant', 'iran-plateau', ['gapFar', '→'], 'modelled'],
    ['Merida', 1000, 'merchant', 'greater-antilles', ['Yucatán Channel'], 'modelled'],
    ['Seoul', 1500, 'commoner', 'horizon-africa', ['lifeRoles', 'Scholar'], 'modelled'],
    ['Kongo', 1600, 'commoner', 'horizon-asia', ['gapReaders'], 'modelled'],
    ['Delhi', 1900, 'commoner', 'horizon-africa', ['IND', 'below the threshold', 'Local knowledge remains uncertain'], 'modelled'],
    ['Addis Ababa', 1950, 'commoner', 'horizon-asia', ['requires 20%'], 'modelled'],
    ['Sydney', 1850, 'commoner', 'horizon-africa', ['No usable schooling'], 'missing'],
    ['London', 1810, 'commoner', 'horizon-asia', ['No usable schooling'], 'missing'],
    ['London', 1900, 'commoner', 'horizon-antarctica', ['1840–41', 'from 1915'], 'modelled'],
  ])('%s %i %s → %s', (place, year, role, target, lines, support) => {
    const { shown, facts } = story(place, year, role, target)
    expect(shown).toBe(false)
    for (const line of lines) expect(has(facts, line), `${line} in ${facts.map(f => say(f, 'en')).join(' | ')}`).toBe(true)
    expect(facts.some(f => f.support === support), facts.map(f => f.support).join()).toBe(true)
  })
  it('people who were replaced take their memory with them', () => {
    const o = observe(PLACES.Greenland, 1455, 'official')!, facts = finish(whyAbsent(lensOf(ctx, land, o), o, 'area-iceland-faroe'))
    expect(facts.map(f => say(f, 'en')).join(' ')).toMatch(/Last shown in 14\d\d CE/)
    expect(facts.some(f => f.support === 'modelled')).toBe(true)
  })
})
