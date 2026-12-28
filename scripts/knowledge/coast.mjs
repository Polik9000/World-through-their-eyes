// From a full checkout after data:build. Replays known cases as a geometry
// diagnostic only. This does not re-score the frozen historical validation.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { sealed } from '../../tests/validation/sealed.mjs'
import { openEngine, land, S } from './engines.mjs'

const base = process.argv[2] ?? '9133b1b'
const old = JSON.parse(execFileSync('git',['show',base + ':public/data/land.json'], {maxBuffer: 16*1024*1024}))
const engine = await openEngine()
try {
  const { locate, isLand } = await engine.use('/src/lib/settlement.ts')
  const points = JSON.parse(readFileSync('data/features.json','utf8')).filter(f=>f.geometry.geojson?.type === 'Point')
  const counts = [0,0]
  for (const f of points) {
    const [lon,lat] = f.geometry.geojson.coordinates
    const [a,b] = [old,land].map((mask,i) => {
      const hit = isLand(mask,{lon,lat})
      if (!hit) counts[i]++
      return hit
    })
    if (a !== b) console.log(f.id, a ? 'land → water' : 'water → land')
  }
  console.log('Inline points',points.length,'outside land (before, after)',counts)
  console.log('Location checks',sealed.length)
  for (const [id,lon,lat,year,role,targets] of sealed) {
    const [before,after] = [old,land].map(mask => locate(S,mask,{lon,lat},year).status)
    if (before === after) continue
    const obs = engine.observe({lon,lat},year,role)
    const present = targets.filter(t => obs?.resolution.features.has(t) || obs?.resolution.features.has('area-'+t))
    console.log(id, before, '→', after, 'target features present', present)
  }
} finally { await engine.close() }
