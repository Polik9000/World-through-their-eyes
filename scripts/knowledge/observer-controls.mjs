// Fixed independently of the site table. Within each point, roles and dates
// are correlated. These test scope and direction, not historical ground truth.
import { openEngine, ROLES, known } from './engines.mjs'
const controls = [
  // site, longitude, latitude, year, destinations with no proposed transmission
  ['Fès', -5, 34.04, 1300, ['hawaii','central-mexico']],
  ['Djenné', -4.55, 13.91, 1475, ['south-china','new-zealand']],
  ['Khami', 28.38, -20.16, 1450, ['south-china','british-isles']],
  ['Kano', 8.52, 12, 1540, ['central-mexico','new-zealand']],
  ['Tula', -99.34, 20.06, 1100, ['iberia','italy']],
  ['Palenque', -92.05, 17.48, 700, ['iberia','central-europe']],
  ['Moundville', -87.63, 33, 1250, ['iberia','british-isles']],
  ['Tapajós', -54.71, -2.47, 1400, ['iberia','north-china','south-china','british-isles']],
  ['Kermanshah', 47.06, 34.31, 620, ['new-zealand','central-mexico']],
  ['Kaifeng', 114.31, 34.8, 1000, ['hawaii','central-mexico']],
  ['Kyzyl', 94.43, 51.72, 1620, ['hawaii','new-zealand']],
  ['Katherine', 132.26, -14.46, 1750, ['british-isles','central-mexico']],
  ['Levuka', 178.83, -17.68, 1450, ['iberia','central-mexico']],
  ['Brno', 16.61, 49.19, 1400, ['central-mexico','greater-antilles']],
  ['Basel', 7.59, 47.56, 1491, ['central-mexico','greater-antilles']],
  ['Open Pacific', -135, 5, 1780, null]
]
const e = await openEngine()
try {
  const { anythingAbout } = await e.use('/tests/fixtures/atlas-world.ts')
  for (const classic of [true,false]) {
    const failures = [], otherEvidence = []
    for (const [site,lon,lat,year,excluded] of controls) for (const role of ROLES) {
      const o = e.observe({lon,lat},year,role,{ctx:{...e.ctx,classic}})
      const reasons = known(o).map(([id])=>id).filter(id=>excluded?.includes(id.slice(5)) && id.startsWith('area-'))
      if (o && excluded) {
        const all = anythingAbout(o,excluded)
        if (all.length) otherEvidence.push({site,role,all})
      }
      if (!!o !== !!excluded || reasons.length) failures.push({site,role,observer:!!o,reasons})
    }
    console.log(JSON.stringify({classic,total:controls.length*ROLES.length,failures,otherEvidence}))
    if (failures.length || otherEvidence.length) process.exitCode = 1
  }
} finally { await e.close() }
