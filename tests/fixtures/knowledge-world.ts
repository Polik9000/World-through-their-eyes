/**
 * SYNTHETIC TEST FIXTURES — NOT HISTORICAL DATA.
 * A small invented world for the knowledge model (src/lib/knowledge): square regions in a row, invented societies, contacts and texts. The rules can be
 * checked here exactly and without the historical records, so the tests stay valid while the data grow. Never bundled with the app.
 */
import { buildIndex } from '../../src/lib/resolve'
import { buildObserver, type AccessScenario, type LocalCtx, type Observer } from '../../src/lib/local'
import type { RoleId } from '../../src/lib/roles'
import { candidatesAt, type Area, type Channel, type Contact, type NetMember, type Network, type Pos, type Settlement, type Zone } from '../../src/lib/settlement'
import type { Claim, Perspective } from '../../src/lib/types'
import { paramsWith, type Carrier, type Community, type Copy, type CarrierEvent, type KnowledgeModel, type Leg, type Lineages, type Loss, type Params } from '../../src/lib/knowledge/model'
import { syntheticAtlas } from './synthetic'

export const both = (s: string) => ({ en: s, cs: s })
const SIZE = 5
/** A square region of five degrees on the equator. Leave a gap of ten degrees and nobody walks from one to the next. */
export const area = (id: string, west: number, o: Partial<Area> = {}): Area => ({ id, name: both(id), polygon: [[west, 0], [west + SIZE, 0], [west + SIZE, SIZE], [west, SIZE], [west, 0]],
  phases: [{ from: -3000, to: 2026, economy: 'states' }], adjacent: [], bbox: [west, 0, west + SIZE, SIZE], ...o })
export const zone = (id: string, areaIds: string[], from: number, to: number, o: Partial<Zone> = {}): Zone => ({ id, name: both(id), from, to, certainty: 'core', areaIds, economy: 'states', precedence: 2, refs: [], generic: false,
  bbox: [], size: areaIds.length * SIZE * SIZE, ...o })
export const member = (id: string, o: Partial<NetMember> = {}): NetMember => ({ area: id, contact: 'attested', ...o })
export const network = (id: string, core: (string | NetMember)[], from: number, to: number, extended: (string | NetMember)[] = []): Network => {
  const list = (m: (string | NetMember)[]) => m.map(x => (typeof x === 'string' ? member(x) : x))
  return { id, name: both(id), kind: 'trade', from, to, core: list(core), extended: list(extended), refs: ['network-' + id] }
}
export const leg = (a: string, b: string, from?: number, to?: number, contact?: Contact): Leg => ({ a, b, from, to, contact, direction: 'both', refs: ['test-leg-' + a + '-' + b] })
export const contact = (id: string, at: string, targets: string[], from: number, to: number, roles: Channel['roles'], o: Partial<Channel> = {}): Channel =>
  ({ id, name: both(id), areas: [at], targets, from, to, roles, refs: ['contact-' + id], ...o })
export const event = (year: number, how: CarrierEvent['how'] = 'copied'): CarrierEvent => ({ year, how, text: both(`${how} ${year}`), refs: ['trace-' + year] })
export const copy = (id: string, community: string, roles: Copy['roles'], years: number[], o: Partial<Copy> = {}): Copy => ({ id, community, lang: 'x', roles, events: years.map((y, i) => event(y, i ? 'copied' : 'written')), ...o })
export const carrier = (id: string, places: string[], copies: Copy[], o: Partial<Carrier> = {}): Carrier => ({ id, kind: 'text', name: both(id), places, copies, ...o })
export const community = (members: Community['members'], o: Partial<Community> = {}): Community => ({ name: both('readers'), members, ...o })

const CLASSES: Lineages['classes'] = { part_of: { kind: 'same', text: both('part of') }, new_rule: { kind: 'successor', text: both('new rule') }, language_shift: { kind: 'mixed', text: both('language shift') }, newcomers: { kind: 'replaced', text: both('newcomers') } }
export const lineages = (links: Lineages['links'] = {}, o: Partial<Lineages> = {}): Lineages => ({ classes: CLASSES, newcomers: [], homelands: {}, links,
  refs: Object.fromEntries(Object.values(links).flat().map(pair => [pair, ['test-link-' + pair]])), ...o })
export const model = (o: Partial<Omit<KnowledgeModel, 'params'>> & { params?: Partial<Params> } = {}): KnowledgeModel => ({ legs: {}, apart: [], hubs: [], lineages: lineages(), communities: {}, carriers: [], losses: [], access: {}, ...o,
  params: { ...paramsWith(), ...o.params } })

/** The centre of a region. */
export const inside = (a: Area): Pos => ({ lon: a.bbox[0] + SIZE / 2, lat: SIZE / 2 })
export interface World { S: Settlement; ctx: LocalCtx; at: (areaId: string, year: number, role: RoleId, access?: AccessScenario, zoneId?: string) => Observer }
/** Regions from 'a' to 'e' lie far apart from each other, one society lives in each of them unless the test names its own. */
export function world(o: { areas?: Area[]; zones?: Zone[]; networks?: Network[]; channels?: Channel[]; model?: KnowledgeModel; claims?: Claim[]; perspectives?: Perspective[] } = {}): World {
  const areas = o.areas ?? ['a', 'b', 'c', 'd', 'e'].map((id, i) => area(id, i * 20)), byId = new Map(areas.map(a => [a.id, a]))
  const zones = (o.zones ?? areas.map(a => zone('people-' + a.id, [a.id], -3000, 1800))).map(z => ({ ...z, bbox: z.bbox.length ? z.bbox : [0, 1, 2, 3].map(i => Math[i < 2 ? 'min' : 'max'](...z.areaIds.map(id => byId.get(id)!.bbox[i]))) }))
  const S: Settlement = { epochs: [], bibliography: {}, range: { from: -3000, to: 2026 }, areas, zones, networks: o.networks ?? [], channels: o.channels ?? [], islands: [], uninhabited: [] }
  const ctx: LocalCtx = { S, index: buildIndex(syntheticAtlas(o.claims ?? [], o.perspectives ?? [])), geometry: { type: 'FeatureCollection', features: [] }, model: o.model ?? model() }
  return { S, ctx, at: (areaId, year, role, access = 'baseline', zoneId) => {
    // Like the figure on the map: the first of the societies the atlas finds at the place.
    const pos = inside(byId.get(areaId)!), living = candidatesAt(S, pos, year), z = zoneId ? living.find(q => q.id === zoneId) : living[0]
    if (!z) throw Error(`nobody lives in ${areaId} in ${year}`)
    return buildObserver({ ...ctx, access }, z, year, role, 'reconstruction', 'en', pos)
  } }
}
/** Strength of an estimate, with the ring that explains it, or null. */
export const estimate = (o: Observer, areaId: string): string | null => {
  const f = o.resolution.features.get('area-' + areaId)
  return f ? `${f.status === 'reconstructed' ? f.tier : f.status} ${f.primary.claim.recon?.ring ?? ''}`.trim() : null
}

/** Small deterministic random numbers (mulberry32): the same graphs in every run. */
export function random(seed: number): (max: number) => number {
  let s = seed >>> 0
  return max => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * max) }
}
