// Who could have heard of whom along an exchange network. The network is a graph of declared legs between areas whose people dealt with each other,
// and every leg has its own dates. Knowledge is carried along paths that run through time in the right order: a report can only be handed on after it
// was received, and only as long as people who received it are alive. "A knew B and B knew C" is therefore never enough on its own.
// See docs/KNOWLEDGE_DIFFUSION.md for the sources of the rules and the reasons for the two limits (one intermediary, one generation).
import { fromAstronomical, toAstronomical } from '../years'
import { areaOf, type Contact, type NetMember, type Network, type Settlement } from '../settlement'
import type { ReconTier } from '../resolve'
import type { KnowledgeModel } from './model'

export interface Reached {
  member: NetMember; core: boolean
  /** Legs used: 1 = people dealt with each other directly, 2 = one intermediary. */
  legs: number
  /** The areas on the way, starting where the observer meets the network. */
  path: string[]
  /** Weakest contact on the way, including the observer's own share in the network. */
  contact: Contact
  /** The intermediary's own dealings had already ended by the observed year: the report rests on their recollection. */
  recalledFrom?: number
}
/** Inclusive, in astronomical years so that intervals can cross the BCE/CE boundary. */
type Span = [number, number]
interface Edge { to: string; span: Span; contact: Contact }
interface Compiled { edges: Map<string, Edge[]>; members: Map<string, { member: NetMember; core: boolean; span: Span }> }

const RANK: Record<Contact, number> = { attested: 2, probable: 1, hypothetical: 0 }
const weaker = (a: Contact, b: Contact): Contact => (RANK[a] <= RANK[b] ? a : b)
const meet = (a: Span, b: Span): Span | null => { const lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]); return lo <= hi ? [lo, hi] : null }
const span = (from: number | undefined, to: number | undefined): Span => [from == null ? -Infinity : toAstronomical(from), to == null ? Infinity : toAstronomical(to)]

const cache = new WeakMap<Settlement, WeakMap<KnowledgeModel['legs'], Map<string, Compiled>>>()
function compile(S: Settlement, model: KnowledgeModel, n: Network): Compiled {
  let byLegs = cache.get(S)
  if (!byLegs) cache.set(S, byLegs = new WeakMap())
  let all = byLegs.get(model.legs)
  if (!all) byLegs.set(model.legs, all = new Map())
  const hit = all.get(n.id)
  if (hit) return hit
  const members: Compiled['members'] = new Map()
  for (const [list, core] of [[n.core, true], [n.extended, false]] as const) for (const member of list) {
    const area = areaOf(S, member.area)
    if (!area || members.has(member.area)) continue
    const settled = Math.min(...area.phases.map(p => p.from))
    const active = [span(n.from, n.to), span(member.from, member.to), span(settled, undefined)].reduce<Span | null>((a, b) => a && meet(a, b), [-Infinity, Infinity])
    if (active) members.set(member.area, { member, core, span: active })
  }
  const edges: Compiled['edges'] = new Map([...members.keys()].map(id => [id, []]))
  for (const leg of model.legs[n.id]?.legs ?? []) {
    const a = members.get(leg.a), b = members.get(leg.b)
    const active = a && b && [a.span, b.span].reduce<Span | null>((x, y) => x && meet(x, y), span(leg.from, leg.to))
    if (!active) continue
    edges.get(leg.a)!.push({ to: leg.b, span: active, contact: leg.contact ?? 'attested' })
    edges.get(leg.b)!.push({ to: leg.a, span: active, contact: leg.contact ?? 'attested' })
  }
  for (const list of edges.values()) list.sort((x, y) => x.to.localeCompare(y.to) || x.span[0] - y.span[0])
  const out = { edges, members }
  all.set(n.id, out)
  return out
}

/** 2 = probable, 1 = hypothetical, 0 or less = nothing. Direct partners keep the role's own strength, every intermediary costs one step. */
const strength = (base: ReconTier | null, contact: Contact, legs: number) =>
  base ? Math.min(base === 'probable' ? 2 : 1, contact === 'hypothetical' ? 1 : 2) - (legs - 1) : 0
export function reachedTier(r: Reached, core: ReconTier | null, extended: ReconTier | null): ReconTier | null {
  const s = strength(r.core ? core : extended, r.contact, r.legs)
  return s >= 2 ? 'probable' : s === 1 ? 'hypothetical' : null
}

/**
 * Members of the network whose people somebody here could have dealt with, or heard of through an intermediary, in this year.
 * `starts` are the areas where the observer meets the network, with the legs already used: 0 for people of the area, 1 for neighbours who only trade at its edge.
 * The result is what a merchant's position allows. Other roles read less from it (reachedTier).
 */
export function networkReach(S: Settlement, model: KnowledgeModel, n: Network, starts: Map<string, 0 | 1>, year: number): Reached[] {
  const { witnessYears, relayLagYears, maxLegs } = model.params
  const { edges, members } = compile(S, model, n)
  const now = toAstronomical(year), best = new Map<string, Reached & { score: number }>()
  const keep = (r: Reached) => {
    const score = strength(r.core ? 'probable' : 'hypothetical', r.contact, r.legs), old = best.get(r.member.area)
    if (score < 1) return
    if (!old || score > old.score || (score === old.score && (r.legs < old.legs || (r.legs === old.legs && r.path.join() < old.path.join())))) best.set(r.member.area, { ...r, score })
  }
  /** `heard`: the years in which people at the end of `path` can have received what they now pass on. */
  const walk = (at: string, heard: Span, legs: number, path: string[], contact: Contact, recalled: number | undefined) => {
    if (legs >= maxLegs) return
    for (const e of edges.get(at) ?? []) {
      if (path.includes(e.to)) continue
      const when = meet(e.span, heard)
      if (!when) continue
      const m = members.get(e.to)!, weakest = weaker(weaker(contact, e.contact), m.member.contact)
      const last = e.span[1] < now ? Math.min(recalled ?? Infinity, when[1]) : recalled
      const next: Reached = { member: m.member, core: m.core, legs: legs + 1, path: [...path, e.to], contact: weakest, ...(last != null ? { recalledFrom: fromAstronomical(last) } : {}) }
      keep(next)
      walk(e.to, [when[0] - witnessYears, when[1] - relayLagYears], next.legs, next.path, weakest, last)
    }
  }
  for (const [area, used] of starts) {
    const own = members.get(area)
    if (!own || now < own.span[0] || now > own.span[1]) continue
    // Neighbours at the edge meet the people of the member area itself: that is their first leg.
    if (used) keep({ member: own.member, core: own.core, legs: 1, path: [area], contact: own.member.contact })
    walk(area, used ? [now - witnessYears, now - relayLagYears] : [now, now], used, [area], own.member.contact, undefined)
  }
  return [...best.values()].map(({ score: _, ...r }) => r).sort((a, b) => a.member.area.localeCompare(b.member.area))
}

/** Last years of the network, its members and its legs, and the last years in which an intermediary could still tell. */
export function networkEnds(S: Settlement, model: KnowledgeModel, n: Network): number[] {
  const { edges, members } = compile(S, model, n)
  const ends = new Set<number>([toAstronomical(n.to)])
  for (const m of members.values()) ends.add(m.span[1])
  for (const list of edges.values()) for (const e of list) { ends.add(e.span[1]); if (e.span[1] < toAstronomical(n.to)) ends.add(e.span[1] + model.params.witnessYears) }
  return [...ends].filter(Number.isFinite).map(fromAstronomical)
}
/** First years of the network, its members and its legs, and the first years in which an intermediary could pass a new contact on. */
export function networkStarts(S: Settlement, model: KnowledgeModel, n: Network): number[] {
  const { edges, members } = compile(S, model, n)
  const starts = new Set<number>([toAstronomical(n.from)])
  for (const m of members.values()) starts.add(m.span[0])
  for (const list of edges.values()) for (const e of list) { starts.add(e.span[0]); starts.add(e.span[0] + model.params.relayLagYears) }
  return [...starts].filter(Number.isFinite).map(fromAstronomical)
}

/** Fewest legs between the observer and a member, whatever the limits: only used to explain why something is NOT shown. */
export function legsBetween(S: Settlement, model: KnowledgeModel, n: Network, starts: Map<string, 0 | 1>, year: number, target: string): string[] | null {
  const { edges, members } = compile(S, model, n), now = toAstronomical(year)
  const active = (s: Span) => now >= s[0] && now <= s[1]
  const queue: string[][] = [...starts.keys()].filter(a => { const m = members.get(a); return m && active(m.span) }).map(a => [a]), seen = new Set(queue.flat())
  for (let path = queue.shift(); path; path = queue.shift()) {
    if (path[path.length - 1] === target) return path
    for (const e of edges.get(path[path.length - 1]) ?? []) if (active(e.span) && !seen.has(e.to)) { seen.add(e.to); queue.push([...path, e.to]) }
  }
  return null
}
