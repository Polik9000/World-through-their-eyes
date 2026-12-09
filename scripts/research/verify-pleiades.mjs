#!/usr/bin/env node
// Checks every feature that cites a Pleiades id against the live Pleiades JSON API (CC BY 3.0, no key needed):
//  - the place exists, - its representative point is within TOL km of the feature's coordinates, - prints its title.
// Output: data/research/pleiades-check.json (committed, so contributors can see when it was last run).
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, loadRaw } from '../lib/data.mjs'

const TOL_KM = 25
const raw = loadRaw()
const km = (a, b) => { const R = 6371, rad = (d) => (d * Math.PI) / 180, dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0]); const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const out = []
for (const f of raw.features.filter((x) => x.pleiadesId)) {
  const rec = { featureId: f.id, pleiadesId: f.pleiadesId, checkedOn: new Date().toISOString().slice(0, 10) }
  try {
    const r = await fetch(`https://pleiades.stoa.org/places/${f.pleiadesId}/json`, { headers: { 'User-Agent': 'world-through-their-eyes-research/0.1 (open dataset verification)' } })
    if (!r.ok) { rec.status = `http_${r.status}`; out.push(rec); console.log(f.id, rec.status); await sleep(600); continue }
    const j = await r.json()
    rec.title = j.title; rec.placeTypes = j.placeTypes; rec.license = j.rights ?? 'CC BY 3.0'
    const rp = j.reprPoint
    const g = raw.modernGeometry.features.find((x) => (x.id ?? x.properties?.id) === f.id)
    const mine = f.geometry.type === 'point' ? f.geometry.coordinates : g?.properties?.label
    if (rp && mine) { rec.distanceKm = Math.round(km(rp, mine)); rec.status = rec.distanceKm <= TOL_KM ? 'ok' : 'coordinates_differ' } else rec.status = rp ? 'no_local_coordinates' : 'pleiades_has_no_point'
  } catch (e) { rec.status = 'error'; rec.error = String(e.message || e) }
  out.push(rec); console.log(f.id.padEnd(16), String(rec.status).padEnd(20), rec.title ?? '', rec.distanceKm != null ? `${rec.distanceKm} km` : '')
  await sleep(600)
}
fs.mkdirSync(path.join(ROOT, 'data', 'research'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'data', 'research', 'pleiades-check.json'), JSON.stringify({ tool: 'scripts/research/verify-pleiades.mjs', toleranceKm: TOL_KM, results: out }, null, 1))
const bad = out.filter((x) => x.status !== 'ok')
console.log(`\n${out.length - bad.length}/${out.length} ok`)
