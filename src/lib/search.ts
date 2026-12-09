import type { Atlas } from './types'

export interface SearchHit { featureId: string; label: string; matched: string; perspectiveIds: string[] }
export function buildSearchIndex(atlas: Atlas) {
  const entries: { featureId: string; text: string; display: string; persp: Set<string> }[] = []
  const byFeature = new Map<string, { names: Map<string, Set<string>> }>()
  for (const f of atlas.features) byFeature.set(f.id, { names: new Map([[f.modernName, new Set()]]) })
  for (const c of atlas.claims) {
    if (!c.historicalName) continue
    const e = byFeature.get(c.featureId)
    if (!e) continue
    for (const part of c.historicalName.split(' / ')) { if (!e.names.has(part)) e.names.set(part, new Set()); e.names.get(part)!.add(c.perspectiveId) }
  }
  for (const f of atlas.features) for (const [name, p] of byFeature.get(f.id)!.names) entries.push({ featureId: f.id, text: norm(name), display: name, persp: p })
  return { entries, features: new Map(atlas.features.map((f) => [f.id, f])) }
}
const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
export type SearchIndex = ReturnType<typeof buildSearchIndex>

/** Search modern and historical names. If perspectiveId is given, hits from that perspective sort first. */
export function search(idx: SearchIndex, q: string, perspectiveId?: string, limit = 8): SearchHit[] {
  const n = norm(q.trim())
  if (n.length < 2) return []
  const hits = new Map<string, SearchHit & { score: number }>()
  for (const e of idx.entries) {
    const i = e.text.indexOf(n)
    if (i < 0) continue
    const f = idx.features.get(e.featureId)!
    const score = (i === 0 ? 0 : 2) + (perspectiveId && e.persp.has(perspectiveId) ? 0 : 1)
    const prev = hits.get(e.featureId)
    if (!prev || score < prev.score) hits.set(e.featureId, { featureId: e.featureId, label: f.modernName, matched: e.display, perspectiveIds: [...e.persp], score })
  }
  return [...hits.values()].sort((a, b) => a.score - b.score || a.label.localeCompare(b.label)).slice(0, limit)
}
