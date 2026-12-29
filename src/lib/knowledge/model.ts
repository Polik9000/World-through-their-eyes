// Data and parameters of the knowledge model (docs/KNOWLEDGE_DIFFUSION.md). Everything here is authored in data/knowledge/ and checked by
// scripts/lib/knowledge.mjs. The files are bundled with the engine, so the code and its assumptions can never come from two different releases.
import type { Contact, Channel, Pos, Settlement, Text } from '../settlement'
import type { ReconTier } from '../resolve'
import type { RoleId } from '../roles'
import parameters from '../../../data/knowledge/parameters.json'
import audiences from '../../../data/knowledge/audiences.json'
import legs from '../../../data/knowledge/legs.json'
import apart from '../../../data/knowledge/apart.json'
import hubs from '../../../data/knowledge/hubs.json'
import continuity from '../../../data/knowledge/continuity.json'
import lineages from '../../../data/knowledge/lineages.json'
import communities from '../../../data/knowledge/communities.json'
import carriers from '../../../data/knowledge/carriers.json'
import losses from '../../../data/knowledge/losses.json'
import access from '../../../data/knowledge/modern-access.json'
import sources from '../../../data/knowledge/sources.json'

/** One leg of an exchange network: two areas whose people dealt with each other directly. Direction runs from the observer to the place they may know. */
export interface Leg {
  /** A particular report, an itinerary or goods give context, not a population-wide rating. */
  scope?: 'report' | 'route' | 'material'
  direction: 'both' | 'a-knows-b' | 'b-knows-a'; a: string; b: string; from?: number; to?: number; contact?: Contact; refs?: string[]; note?: Text }
export interface NetworkLegs {
  legs: Leg[]
  /** Only people of these areas may start from here: an endpoint elsewhere does not join by proximity. */
  origins?: string[]
  /** Members that no leg reaches, with the reason. */
  unlinked?: { area: string; reason: Text; refs?: string[] }[]
}

/** Two areas that look like neighbours on the coarse map although open sea lies between their lands. */
export interface Apart { areas: string[]; reason: Text; refs?: string[] }

/** What kind of link joins a society to the one that lived in the same place before it. */
export type LineageKind = 'same' | 'successor' | 'mixed' | 'replaced'
/** Where the people of a society, or some of them, had come from. `from` to `to` are the years in which people born there kept arriving. */
export interface Homeland { areas: string[]; from: number; to: number; tier: ReconTier; /** Weaker for ordinary inhabitants where many of them had other origins. */ commoner?: ReconTier; text: Text; refs: string[] }
export interface Lineages {
  classes: Record<string, { kind: LineageKind; text: Text }>; newcomers: string[]; homelands: Record<string, Homeland[]>
  /** Only the named roles may bridge the break, always hypothetically. An empty list closes the link. */
  limits?: Record<string, { roles: RoleId[]; reason: Text }>
  links: Record<string, string[]>; refs?: Record<string, string[]>
}

/** People who could read a language, use an archive, keep a tradition or share a practice: named societies, and regions once the atlas has only regional models. */
export interface Community {
  name: Text
  /** Some societies belong only in certain areas, or only from a certain year on. */
  members: (string | { zone: string; areas?: string[]; from?: number })[]
  regional?: string[]; regionalFrom?: number; refs?: string[]
}
export type EventKind = 'written' | 'copied' | 'read' | 'translated' | 'printed' | 'edition' | 'told'
export interface CarrierEvent { year: number; how: EventKind; text: Text; refs?: string[] }
export type EndKind = 'lost' | 'unreadable' | 'removed' | 'isolated' | 'refused'
export interface Copy {
  id: string; community: string; lang: string; parent?: string
  site?: Pos & { radiusKm: number; name: Text }
  /** Required for a role with a "probable" tier: why more than one learned reader can be assumed. */
  reason?: Text
  roles: Partial<Record<RoleId, ReconTier>>
  events: CarrierEvent[]
  end?: { kind: EndKind; year: number; text: Text; refs?: string[] }
}
/** A text, map, archive, told tradition or religious practice that outlives the people who first held the knowledge. */
export interface Carrier {
  id: string; kind: 'text' | 'map' | 'archive' | 'oral' | 'ritual'; name: Text
  /** Content: claims of the atlas that cite one of these sources, and further places it names or draws, with the passage that shows it. */
  sources?: string[]; perspectives?: string[]; places?: string[]; contentRefs?: string[]
  copies: Copy[]
}

/** A documented break in what people of a place remembered. */
export interface Loss {
  id: string; kind: 'distorted' | 'removed'; name: Text; site?: Pos & { radiusKm: number; name: Text }; areas?: string[]
  targets: string[]; roles?: RoleId[]; from: number; to?: number; text: Text; refs: string[]
}

/** Schooling, literacy and radio of the countries that share an area, by decade. low = the weakest country, high = the strongest. */
export interface AccessRow {
  decade: number; low: number; high: number
  /** Receivers per 100 people: in the weakest country, given only when all have a figure, and in the strongest one where that differs. */
  radio?: number; radioHigh?: number
  /** Absent for schooling alone, "mixed" for schooling and literacy together. */
  basis?: 'literacy' | 'mixed'; incompleteSchool?: boolean
  asOf?: number; missing?: number; borrowed?: boolean
}
export interface AreaAccess { statCode?: string; countries: string[]; partial?: boolean; from?: number; series: AccessRow[] }

export interface Params {
  witnessYears: number; livingMemoryYears: number; recordYears: number; relayLagYears: number; maxLegs: number
  radioPerHundred: number
  /** Share of people with some schooling at which a role's estimate becomes [hypothetical, probable]. */
  schoolShare: Record<RoleId, [number, number]>
}
export interface Audience {
  id: string; perspective: string; source: string; claims: string[]; site: NonNullable<Copy['site']>
  zone: string; year: number; role: RoleId; scope: 'office' | 'context' | 'witness'; reason: Text
}
export interface KnowledgeModel {
  audiences?: Audience[]
  params: Params; legs: Record<string, NetworkLegs>; apart: Apart[]; hubs: Channel[]; lineages: Lineages
  communities: Record<string, Community>; carriers: Carrier[]; losses: Loss[]; access: Record<string, AreaAccess>
}

type Raw = Record<keyof Params, { value: unknown; low: unknown; high: unknown; name: Text; reason: Text; unit: string; refs: string[] }>
export const PARAMETERS = parameters as unknown as Raw
/** The authored values, or one parameter moved to the end of its plausible range (sensitivity analysis). */
export function paramsWith(name?: keyof Params, side: 'low' | 'high' = 'low'): Params {
  return Object.fromEntries(Object.entries(PARAMETERS).map(([k, p]) => [k, k === name ? p[side] : p.value])) as unknown as Params
}

export const MODEL: KnowledgeModel = {
  audiences: audiences as Audience[], params: paramsWith(), legs: legs as Record<string, NetworkLegs>, apart, hubs: [...hubs, ...continuity.hubs] as unknown as Channel[], lineages: lineages as unknown as Lineages,
  communities: communities as Record<string, Community>, carriers: carriers as unknown as Carrier[], losses: losses as unknown as Loss[],
  access: access.areas as unknown as Record<string, AreaAccess>,
}

/** References of the model, in the same shape as the bibliography of the settlement data. */
export const knowledgeSources = { ...sources, ...continuity.sources } as Record<string, { title: string; url: string }>
export const withKnowledgeSources = (S: Settlement): Settlement => ({ ...S, bibliography: { ...knowledgeSources, ...S.bibliography } })
