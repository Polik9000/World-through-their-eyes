#!/usr/bin/env node
// Collects every user-visible English string of the dataset that the Czech UI must translate (see src/lib/l10n.ts for the runtime side).
// Usage: node scripts/i18n/extract.mjs            -> prints counts
//        node scripts/i18n/extract.mjs --missing  -> writes tmp/i18n-missing.json (strings without a Czech translation)
import fs from 'node:fs'
import path from 'node:path'
import { loadRaw, normalise, ROOT } from '../lib/data.mjs'
import { TRANSLATABLE_KEYS, SKIP_KEYS, collectStrings, splitSentences } from '../../src/lib/l10n-shared.mjs'

const raw = normalise(loadRaw())
const found = new Set()
for (const [k, v] of Object.entries(raw)) { if (k === 'modernGeometry' || k === 'meta' || k === 'sources') continue; collectStrings(v, found) }
const dictPath = path.join(ROOT, 'data', 'i18n', 'cs.json')
const dict = fs.existsSync(dictPath) ? JSON.parse(fs.readFileSync(dictPath, 'utf8')) : {}
const missing = [...new Set([...found].filter((s) => !(s in dict)).flatMap((s) => splitSentences(s)).filter((p) => !(p in dict)))]
console.log(`${found.size} translatable strings; ${missing.length} sentences still missing (${missing.reduce((n, s) => n + s.length, 0)} chars)`)
if (process.argv.includes('--missing')) { fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'tmp', 'i18n-missing.json'), JSON.stringify(missing, null, 1)) }
export { TRANSLATABLE_KEYS, SKIP_KEYS }
