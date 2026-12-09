#!/usr/bin/env node
// Usage: node scripts/validate.mjs [--data <dir>] [--geometry <file>]
import path from 'node:path'
import { loadRaw, normalise, ROOT } from './lib/data.mjs'
import { validateAtlas } from './lib/checks.mjs'

const arg = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : undefined }
const dataDir = arg('--data') ? path.resolve(arg('--data')) : path.join(ROOT, 'data')
const geometry = arg('--geometry') ? path.resolve(arg('--geometry')) : path.join(ROOT, 'public', 'data', 'modern_geometry.json')
const { errors, warnings } = validateAtlas(normalise(loadRaw(dataDir, geometry)))
for (const w of warnings) console.warn('warning:', w)
for (const e of errors) console.error('ERROR:  ', e)
console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`)
process.exit(errors.length ? 1 : 0)
