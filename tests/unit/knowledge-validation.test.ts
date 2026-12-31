// The checks that keep unsupported assumptions out of data/knowledge: every fault below must be reported when the data are built.
import { describe, expect, it } from 'vitest'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
// @ts-expect-error plain ESM script modules
import { buildSettlement, loadSettlementRaw } from '../../scripts/lib/settlement.mjs'
// @ts-expect-error plain ESM script modules
import { loadKnowledgeRaw, validateKnowledge } from '../../scripts/lib/knowledge.mjs'

/* eslint-disable @typescript-eslint/no-explicit-any */
const atlas = normalise(loadRaw()), S = buildSettlement(loadSettlementRaw()), authored = JSON.stringify(loadKnowledgeRaw())
const check = (spoil: (raw: any) => void = () => {}) => { const raw = JSON.parse(authored); spoil(raw); return validateKnowledge(raw, S, atlas) as { errors: string[]; warnings: string[] } }
const carrier = (raw: any, id: string) => raw.carriers.find((c: any) => c.id === id), leg = (raw: any) => raw.legs['silk-roads'].legs[0]

describe('Knowledge data', () => {
  it('the authored data pass, and no source is listed without being used', () => { expect(check()).toEqual({ errors: [], warnings: [] }) })
  const FAULTS: Record<string, [(raw: any) => void, RegExp]> = {
    // Everything readers see exists in both languages, everything asserted has a source.
    'a text without Czech': [r => { delete r.losses[0].text.cs }, /needs English and Czech text/],
    'an unknown source': [r => { r.hubs[0].refs = ['kn-invented'] }, /unknown source kn-invented/],
    'a communication centre without a source': [r => { r.hubs[0].refs = [] }, /needs a source/],
    'a homeland without a source': [r => { r.lineages.homelands['norse-iceland'][0].refs = [] }, /homeland of norse-iceland: needs a source/],
    'a loss without a source': [r => { r.losses[0].refs = [] }, /needs a source/],
    'a source without a link': [r => { r.sources['kn-assmann'].url = '' }, /kn-assmann: needs an id kn-…, a title and a link/],
    // Networks.
    'a network without legs': [r => { delete r.legs['silk-roads'] }, /silk-roads: has no legs/],
    'a leg to a region outside the network': [r => { leg(r).b = 'patagonia' }, /must join two different members/],
    'a leg from a region to itself': [r => { leg(r).b = leg(r).a }, /must join two different members/],
    'the same leg twice in the same years': [r => { r.legs['silk-roads'].legs.push({ ...leg(r) }) }, /given twice for the same years/],
    'a leg that ends before it begins': [r => { Object.assign(leg(r), { from: 500, to: 400 }) }, /ends before it begins/],
    'no attested leg without a source': [r => { leg(r).contact='attested'; delete leg(r).refs }, /needs a source/],
    'no unsupported recovery': [r => { delete carrier(r,'ptolemy').copies.find((c:any)=>c.id === 'byzantine').events[0].refs }, /recovery after access ended/],
    'a source cannot copy itself': [r => { const copy=r.carriers[0].copies[0]; copy.parent=copy.id }, /cyclic chain of copies/],
    'no implicit reciprocal contact': [r => { delete leg(r).direction }, /explicit direction/],
    'outside network lifetime': [r => { leg(r).from = 1600 }, /no common active year/],
    'a leg in the year 0': [r => { leg(r).from = 0 }, /invalid year 0/],
    'a member nobody deals with, without a reason': [r => { const { a } = leg(r); r.legs['silk-roads'].legs = r.legs['silk-roads'].legs.filter((l: any) => l.a !== a && l.b !== a) }, /has no leg and no reason why/],
    'a sea between a region and itself': [r => { r.apart[0].areas[1] = r.apart[0].areas[0] }, /needs two different known areas/],
    // Centres.
    'a centre for an unknown society': [r => { r.hubs[0] = { ...r.hubs[0], zones: ['atlantis'], areas: undefined } }, /needs either known societies or known areas/],
    'a centre that leads nowhere': [r => { r.hubs[0].targets = [] }, /needs roles and targets/],
    'regional report without a bounded audience': [r => { r.hubs.find((h: any) => h.nameOnly).roles.commoner = 'probable' }, /regional name/],
    // Lineages.
    'newcomers who inherit': [r => { r.lineages.links.new_rule.push('algonquian-northeast>british-american-colonies') }, /newcomers cannot inherit/],
    'an heir who died first': [r => { r.lineages.links.new_rule.push('muscovy>kievan-rus') }, /the heir must outlive its forebear/],
    'an heir on another continent': [r => { r.lineages.links.new_rule.push('sparta>edo-japan') }, /never lived in the same place/],
    'settlers from their own country': [r => { r.lineages.homelands['norse-iceland'][0].areas = ['iceland-faroe'] }, /needs known areas outside the society itself/],
    'settlers arriving after the society ended': [r => { r.lineages.homelands['norse-iceland'][0].to = 1900 }, /must lie within those of the society/],
    // Communities.
    'readers in a region where their society did not live': [r => { r.communities.arabic.members.push({ zone: 'al-andalus', areas: ['japan'] }) }, /al-andalus does not live in japan/],
    'readers who joined before their society existed': [r => { r.communities.christian.members.push({ zone: 'muscovy', from: 900 }) }, /muscovy cannot join in 900/],
    // Records.
    'a text that crosses into another language by itself': [r => { carrier(r, 'ptolemy').copies.find((c: any) => c.id === 'arabic').events[0].how = 'copied'; carrier(r, 'ptolemy').kind = 'text' }, /changes the language from grc to ar without a translation/],
    'a translation older than the original': [r => { carrier(r, 'ptolemy').copies.find((c: any) => c.id === 'arabic').events[0].year = 120 }, /is older than its original/],
    'traces out of order': [r => { carrier(r, 'ptolemy').copies.find((c: any) => c.id === 'arabic').events[1].year = 800 }, /ascending order/],
    'a copy without a date': [r => { carrier(r, 'marckalada').copies[0].events = [] }, /needs a dated event/],
    'a wide reading public without a reason': [r => { carrier(r, 'marckalada').copies[0].roles.commoner = 'probable' }, /reason for a probable reading public/],
    'a copy lost before it was made': [r => { carrier(r, 'marckalada').copies[0].end.year = 1300 }, /a year after the last event/],
    'a record that shows no place': [r => { carrier(r, 'marckalada').places = [] }, /shows no place/],
    'a record of a place the atlas does not have': [r => { carrier(r, 'marckalada').places = ['atlantis'] }, /unknown place atlantis/],
    'a place added to a quoted text without the passage': [r => { carrier(r, 'isidore').contentRefs = [] }, /isidore: needs a source/],
    'readers nobody has defined': [r => { carrier(r, 'marckalada').copies[0].community = 'martians' }, /unknown community martians/],
    // Losses and parameters.
    'a loss nowhere in particular': [r => { delete r.losses[0].site; delete r.losses[0].areas }, /needs a site or areas/],
    'a parameter outside its own range': [r => { r.parameters.witnessYears.value = 90 }, /must lie between low and high/],
    'thresholds the wrong way round': [r => { r.parameters.schoolShare.value.commoner = [60, 50]; r.parameters.schoolShare.high.commoner = [70, 65] }, /must not exceed the probable one/],
    // Figures of the modern age.
    'a region without countries': [r => { delete r.countries['korea'] }, /no countries are listed/],
    'figures changed by hand': [r => { r.access.areas.italy.series[0].low += 1 }, /does not match its sources/],
  }
  for (const [name, [spoil, message]] of Object.entries(FAULTS)) it(`rejects ${name}`, () => { expect(check(spoil).errors.join('\n')).toMatch(message) })
  it('reports a source nobody uses', () => { expect(check(r => { r.sources['kn-spare'] = { title: 'Spare', url: 'https://example.org/' } }).warnings).toEqual(['knowledge source kn-spare is not used']) })
  it('maps may be copied without understanding a word: Ptolemy needs no translation as long as he is a map', () => {
    expect(check(r => { carrier(r, 'ptolemy').copies.find((c: any) => c.id === 'arabic').events[0].how = 'copied' }).errors).toEqual([])
  })
})
