#!/usr/bin/env node
// Prints dataset metrics used in the phase reports. Reads data/ through the same loader as the build.
import { loadRaw, normalise } from './lib/data.mjs'
const d = normalise(loadRaw())
const count = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m }, {})
const out = {
  perspectivesByType: count(d.perspectives, (p) => p.type),
  claims: d.claims.length,
  claimsByVerification: count(d.claims, (c) => c.verification?.level || 'unreviewed'),
  claimsByKnowledgeType: count(d.claims, (c) => c.knowledgeType),
  sources: d.sources.length, sourcesByVerification: count(d.sources, (s) => s.verification),
  features: d.features.length, geometryQuality: count(d.features, (f) => f.geometryQuality || 'unlocated'),
  events: d.events.length, transmissions: d.transmissions.length, maps: d.maps.length, historicalGeometry: d.historicalGeometry.length,
  journeys: (d.journeys || []).length, segments: (d.journeys || []).reduce((a, j) => a + j.segments.length, 0),
  worldMaps: (d.worldMaps || []).length, personaTemplates: (d.personaTemplates || []).length, stories: (d.stories || []).length,
}
console.log(JSON.stringify(out, null, 1))
