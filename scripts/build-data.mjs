#!/usr/bin/env node
// Validates the dataset and bundles it to public/data/atlas.json (consumed by the frontend).
import fs from 'node:fs'
import path from 'node:path'
import { loadRaw, normalise, ROOT } from './lib/data.mjs'
import { validateAtlas } from './lib/checks.mjs'

const data = normalise(loadRaw())
const { errors, warnings } = validateAtlas(data)
warnings.forEach((w) => console.warn('warning:', w))
if (errors.length) { errors.forEach((e) => console.error('ERROR:  ', e)); console.error(`\nData build failed: ${errors.length} error(s).`); process.exit(1) }
const { modernGeometry, ...atlas } = data
atlas.claims = atlas.claims.map(({ _file, ...c }) => c)
atlas.meta = { schemaVersion: 2, datasetStatus: 'draft', counts: Object.fromEntries(Object.entries(atlas).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])) }
fs.mkdirSync(path.join(ROOT, 'public', 'data'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'geometry.json'), JSON.stringify(modernGeometry))
const out = path.join(ROOT, 'public', 'data', 'atlas.json')
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify(atlas))
console.log(`atlas.json written (${Object.entries(atlas.meta.counts).map(([k, v]) => `${v} ${k}`).join(', ')}); ${warnings.length} warning(s)`)
