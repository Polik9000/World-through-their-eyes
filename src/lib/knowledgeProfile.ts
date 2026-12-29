import type { ResolvedFeature } from './resolve'

// The primary statement controls both labels. Combining dimensions from
// competing claims could turn two different rumours into a fictitious survey.
export type Scope = 'None' | 'Unknown' | 'Rumour' | 'Awareness' | 'Position' | 'Contact' | 'Survey' | 'Mistaken'
export type Support = 'None' | 'Direct' | 'Indirect' | 'Probable' | 'Possible'

function scopeOf(f: ResolvedFeature): Scope {
  const c = f.primary.claim
  if (f.cls === 'documented_unknown') return 'Unknown'
  if (f.cls === 'legendary') return 'Rumour'
  if (f.cls === 'misconception') return 'Mistaken'
  if (f.cls === 'no_evidence') return 'None'
  const has = (d: typeof c.dimensions[number]) => c.dimensions.includes(d)
  if (has('location') && has('shape') && has('extent') && (f.cls === 'visited' || f.cls === 'reliable')) return 'Survey'
  if (f.cls === 'visited') return 'Contact'
  if (has('location') || has('direction') || has('distance')) return 'Position'
  return 'Awareness'
}

function supportOf(f: ResolvedFeature): Support {
  const c = f.primary.claim
  if (f.cls === 'no_evidence' || c.evidenceBasis === 'unknown') return 'None'
  if (f.status === 'reconstructed') return f.tier === 'probable' ? 'Probable' : 'Possible'
  if (f.status === 'possible' || f.status === 'lapsed' || c.evidenceType === 'speculative_illustration') return 'Possible'
  if (c.evidenceBasis === 'plausible_estimate') return 'Probable'
  if (f.status === 'inferred' || c.evidenceBasis === 'scholarly_generalization' || c.evidenceType === 'reasoned_inference') return 'Indirect'
  return 'Direct'
}

/** Source basis, not an accuracy metric. Keep confidence and verification visible separately. */
export function knowledgeProfile(f?: ResolvedFeature): { scope: Scope; support: Support } {
  return f ? { scope: scopeOf(f), support: supportOf(f) } : { scope: 'None', support: 'None' }
}

/** Independent indicators. A map can offer a rough position even if
 * the only defensible claim about reception is awareness. */
export function geographicDepth(o: import('./local').Observer) {
  const names:string[] = [], maps:string[] = [], places:string[] = [], details:string[] = []
  for (const [id,f] of o.resolution.features) {
    const {scope} = knowledgeProfile(f)
    if (['Unknown','None','Mistaken','Rumour'].includes(scope)) continue
    if (id.startsWith('area-horizon-')) {
      names.push(id.slice(5))
      if (o.recorded.get(id)?.carrier.kind === 'map') maps.push(id.slice(5))
    } else {
      places.push(id)
      if (scope === 'Survey' || scope === 'Contact') details.push(id)
    }
  }
  return {names,maps,places,details}
}
