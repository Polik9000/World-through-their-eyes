#!/usr/bin/env node
// Applies a verification batch (data/verification/*.json) to the claim and source files.
// A batch records what a checker (AI assistant, human researcher or expert) actually read. This script never upgrades
// anything on its own: it copies the recorded verification object and the recorded corrections into the dataset.
//   node scripts/research/apply-verification.mjs data/verification/<batch>.json [--dry]
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from '../lib/data.mjs'

const [file, ...flags] = process.argv.slice(2)
if (!file) { console.error('usage: apply-verification.mjs <batch.json> [--dry]'); process.exit(2) }
const dry = flags.includes('--dry')
const batch = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'))
const claimsDir = path.join(ROOT, 'data', 'claims')
let applied = 0
const missing = new Set(Object.keys(batch.claims || {}))
for (const f of fs.readdirSync(claimsDir).filter((x) => x.endsWith('.json'))) {
  const p = path.join(claimsDir, f)
  const list = JSON.parse(fs.readFileSync(p, 'utf8'))
  let changed = false
  for (const c of list) {
    const rec = batch.claims?.[c.id]
    if (!rec) continue
    missing.delete(c.id)
    c.verification = rec.verification
    Object.assign(c, rec.set || {})
    for (const [sid, loc] of Object.entries(rec.citationLocators || {})) for (const ct of c.citations) if (ct.sourceId === sid) ct.locator = loc
    changed = true; applied++
  }
  if (changed && !dry) fs.writeFileSync(p, JSON.stringify(list, null, 1))
}
if (missing.size) { console.error('Unknown claim ids in batch:', [...missing].join(', ')); process.exit(1) }
const sp = path.join(ROOT, 'data', 'sources.json')
const sources = JSON.parse(fs.readFileSync(sp, 'utf8'))
for (const [id, patch] of Object.entries(batch.sources || {})) {
  const s = sources.find((x) => x.id === id)
  if (!s) { console.error('Unknown source', id); process.exit(1) }
  Object.assign(s, patch)
}
if (!dry) fs.writeFileSync(sp, JSON.stringify(sources, null, 1))
console.log(`${dry ? '[dry run] ' : ''}applied verification to ${applied} claims and ${Object.keys(batch.sources || {}).length} sources`)
