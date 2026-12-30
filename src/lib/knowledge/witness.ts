// The default view can retain a name at a change of period, not an earlier
// map. See docs/LOCAL_CONTINUITY.md for the two gates and the endpoint audit.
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
}

/** One predecessor at this point, one year, no inherited or relayed input.
 * The regional roll-over is an editorial change of scale. A change to a
 * different named society needs a separate, sourced, bounded permission. */
export function localWitnesses(S: Settlement, model: KnowledgeModel, zone: Zone,
  pos: Pos, year: number, role: RoleId, areas: string[], missing: (id: string) => boolean,
  prior: (previous: Zone, last: number) => Endpoint) {
  const end = addYears(zone.from, -1)
  if (year <= end || yearsBetween(end, year) > model.params.witnessYears) return
  const regional = zone.generic && zone.from === S.epochs[0]?.from
  const link = continuity.origins.find(o => o.after === zone.id && o.roles.includes(role))
  if (!regional && !link) return
  const [previous, other] = candidatesAt(S, pos, end)
  if (!previous || previous.generic || previous.precedence === other?.precedence || previous.to !== end || !previous.areaIds.some(a => zone.areaIds.includes(a))) return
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
