// The default view can retain a name at a change of period, not an earlier
// map. See docs/LOCAL_CONTINUITY.md for the eligibility rules and the endpoint audit.
import { candidatesAt, type Channel, type Pos, type Settlement, type Zone } from '../settlement'
import { addYears, yearsBetween } from '../years'
import type { RoleId } from '../roles'
import type { ResolvedFeature } from '../resolve'
import type { KnowledgeModel } from './model'
import { lineage, type Forebear } from './lineage'
import { remember } from './memory'
import continuity from '../../../data/knowledge/continuity.json'

export const witnessTransition = (S: Settlement, zone: Zone) =>
  (zone.generic && zone.from === S.epochs[0]?.from) || continuity.origins.some(o => o.after === zone.id)

interface Endpoint {
  features: Map<string, ResolvedFeature>
  channels: Channel[]
  homeAreas: string[]
}

// A reference to the network as a whole, an object or an intermediary
// cannot establish a direct report. Never grant a neighbouring entry point.
function directReport(S: Settlement, model: KnowledgeModel, feature: ResolvedFeature, end: number,
  then: Endpoint, areas: string[], zone: Zone, previous: Zone) {
  const b = feature.primary.claim.recon
  if (b?.ring !== 'network' || !b.networkId || b.legs !== 1 || b.legIndices?.length !== 1 || b.path?.length !== 2) return false
  const home = b.path[0]
  if (![then.homeAreas, areas, previous.areaIds, zone.areaIds].every(ids => ids.includes(home))) return false
  const n = S.networks.find(n => n.id === b.networkId), leg = model.legs[b.networkId]?.legs[b.legIndices[0]]
  return n?.to === end && n.from < end && !!leg?.refs?.length && leg.scope !== 'material' && (leg.from ?? n.from) < end
}

// Eligible endpoints within one uninterrupted period. Also used by timeline stepping.
export function reportEnds(S: Settlement, model: KnowledgeModel, zone: Zone, role?: RoleId) {
  const ends = new Set<number>()
  for (const n of S.networks) if (n.to > zone.from && n.to < zone.to &&
    [...n.core, ...n.extended].some(m => zone.areaIds.includes(m.area))) ends.add(n.to)
  for (const c of model.hubs) if (regionalReport(c, zone, role) && c.to > zone.from && c.to < zone.to) ends.add(c.to)
  return [...ends]
}

const regionalReport = (c: Channel, zone: Zone, role?: RoleId) =>
  c.nameOnly && !c.site && !c.event && !c.relay && c.from < c.to && c.refs.length && c.areas?.some(a => zone.areaIds.includes(a)) && (!role || c.roles[role])

type Prior = (previous: Zone, last: number) => Endpoint

/** Same local society, no inheritance from another group. Read only the
 * first-hand view at each endpoint, so a memory can never refresh itself. */
export function recentReports(S: Settlement, model: KnowledgeModel, zone: Zone, pos: Pos,
  year: number, role: RoleId, areas: string[], missing: (id: string) => boolean, prior: Prior) {
  const ends = reportEnds(S, model, zone, role).filter(y => y < year && yearsBetween(y, year) <= model.params.witnessYears)
  if (!ends.length) return
  const own = lineage(S, model, zone, year, model.params.witnessYears, pos, role).people.find(f => f.link === 'own')
  if (!own) return
  return remember({ S, model, year, pos, role, areas, people: [{ ...own, weak: true }], wanted: missing,
    ends: (_, from) => ends.filter(y => y > from),
    view: (_, end) => {
      const then = prior(zone, end)
      return new Map([...then.features].filter(([id, feature]) => {
        if (!missing(id) || !id.startsWith('area-') || id.startsWith('area-horizon-')) return false
        if (directReport(S, model, feature, end, then, areas, zone, zone)) return true
        return feature.primary.claim.recon?.ring === 'information' && then.channels.some(c =>
          c.to === end && model.hubs.includes(c) && regionalReport(c, zone, role) && c.targets.includes(id.slice(5)))
      }))
    } })
}

/** One predecessor at this point, one year, no inherited or relayed input.
 * The regional roll-over is an editorial change of scale. A change to a
 * different named society needs a separate, sourced, bounded permission. */
export function localWitnesses(S: Settlement, model: KnowledgeModel, zone: Zone,
  pos: Pos, year: number, role: RoleId, areas: string[], missing: (id: string) => boolean,
  prior: Prior) {
  const end = addYears(zone.from, -1)
  if (year <= end || yearsBetween(end, year) > model.params.witnessYears) return
  const regional = zone.generic && zone.from === S.epochs[0]?.from
  const link = continuity.origins.find(o => o.after === zone.id && o.roles.includes(role))
  if (!regional && !link) return
  const [previous, other] = candidatesAt(S, pos, end)
  if (!previous || (previous.generic && !regional) || previous.precedence === other?.precedence || previous.to !== end || !previous.areaIds.some(a => zone.areaIds.includes(a))) return
  if (!regional && previous.id !== link?.before) return
  const predecessor = lineage(S, model, zone, zone.from, 1, pos, role).people.find(f => f.zone.id === previous.id && f.to === end)
  if (!predecessor || (regional ? predecessor.link !== 'region' : predecessor.link !== 'new_rule')) return
  const holder: Forebear = { ...predecessor, weak: true,
    reason: regional ? {
      en: 'The atlas switches to a regional view here. Someone who heard this name locally might still recall it. Continuity of the whole community is uncertain.',
      cs: 'Atlas zde přechází k oblastnímu odhadu. Člověk, který tu název slyšel, si ho mohl pamatovat. Návaznost celé komunity je nejistá.',
    } : link?.reason,
    refs: regional ? [] : link?.refs ?? [] }
  const then = prior(previous, end)
  const sources = new Map<string, ResolvedFeature>()
  for (const [id, feature] of then.features) {
    if (!missing(id) || !id.startsWith('area-') || id.startsWith('area-horizon-')) continue
    if (regional && directReport(S, model, feature, end, then, areas, zone, previous)) sources.set(id, feature)
    if (previous.generic) continue
    const target = id.slice(5), ring = feature.primary.claim.recon?.ring
    const homeland = (model.lineages.homelands[previous.id] ?? []).some(h =>
      h.from < end && h.to >= end && h.refs.length && h.areas.includes(target))
    // Named transitions can inherit only a specifically listed homeland.
    // The stronger contact explanation can have won the tie in the old view.
    if (!regional && (!homeland || !link?.targets.includes(target))) continue
    const sustained = ring === 'information' && then.channels.some(c =>
      !c.event && !c.relay && c.from < end && c.to === end && c.zones?.includes(previous.id) &&
      c.refs.length && c.roles[role] && c.targets.includes(target))
    if ((ring === 'origin' && homeland) || sustained) sources.set(id, feature)
  }
  if (!sources.size) return
  return remember({ S, model, year, pos, role, areas, people: [holder],
    ends: () => [end], view: () => sources, wanted: missing })
}
