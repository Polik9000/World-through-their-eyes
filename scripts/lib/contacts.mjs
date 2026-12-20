// A historical event can support different local interpretations, at different times.
// Compile the authored directions ONLY. A report never becomes the origin of another.
import fs from 'node:fs'
import path from 'node:path'

const validYear = n => Number.isInteger(n) && n !== 0 && n >= -3000 && n <= 2026
const bilingual = t => ['en', 'cs'].every(k => typeof t?.[k] === 'string' && t[k].trim())
const ids = a => Array.isArray(a) && a.length && new Set(a).size === a.length && a.every(s => typeof s === 'string' && s.length)
const minYear = (y, lag) => y < 0 && y + lag >= 0 ? y + lag + 1 : y + lag
const allowedRoles = ['merchant', 'official', 'scholar', 'commoner', 'traveller']

/** Standard channel checks (including origin scope, targets and bibliography)
 * still run on the result. Check the additional constraints before compilation. */
export function compileContacts({ sites, events }, bibliography) {
  const channels = [], seen = new Set(), used = new Set(), sources = new Set()
  for (const [site, { lon, lat, radiusKm, zones, areas }] of Object.entries(sites)) {
    if (!Number.isFinite(lon) || Math.abs(lon) > 180 || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
        !Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 300)
      throw Error(`contact site ${site}: invalid centre or radius`)
    if (Number(!!zones) + Number(!!areas) !== 1 || !ids(zones ?? areas))
      throw Error(`contact site ${site}: specify zones or areas`)
  }
  for (const { id, name, context, evidenceYear, refs, directions } of events) {
    if (!/^[a-z][a-z0-9-]*$/.test(id ?? '') || seen.has(id)) throw Error(`contact ${id}: missing or duplicate id`)
    seen.add(id)
    if (!bilingual(name) || !bilingual(context) || !validYear(evidenceYear) || !directions?.length)
      throw Error(`contact ${id}: missing name, context, valid anchor year or directions`)
    if (!ids(refs) || !refs.every(k => k.startsWith('contact-') && Object.hasOwn(bibliography, k)))
      throw Error(`contact ${id}: missing or invalid sources`)
    for (const ref of refs) sources.add(ref)
    const keys = new Set()
    for (const { origin, targets, relay, lag, to, roles } of directions) {
      const key = `${id}:${origin}`
      if (!Object.hasOwn(sites, origin) || !ids(targets) || keys.has(key)) throw Error(`contact ${key}: unknown site, duplicate direction or empty targets`)
      used.add(origin)
      keys.add(key)
      const { zones, areas, lon, lat, radiusKm } = sites[origin]
      const from = minYear(evidenceYear, lag)
      if (!Number.isInteger(lag) || lag < 0 || !validYear(from) || !validYear(to) || to < from)
        throw Error(`contact ${key}: invalid lag or dates`)
      if (!roles || !Object.keys(roles).length || Object.entries(roles).some(([r, t]) =>
        !allowedRoles.includes(r) || !['probable', 'hypothetical'].includes(t)))
        throw Error(`contact ${key}: invalid role or tier`)
      if (relay !== undefined && (!relay || targets.includes(relay) || !lag || Object.values(roles).includes('probable')))
        throw Error(`contact ${key}: a relay needs an intermediate area, a lag, and hypothetical tiers`)
      channels.push({
        id: key, name, context, evidenceYear, from, to, refs, targets, roles,
        site: { lon, lat, radiusKm }, ...(zones ? { zones } : { areas }), ...(relay ? { relay } : {}),
      })
    }
  }
  for (const k of Object.keys(sites)) if (!used.has(k)) throw Error(`unused contact site ${k}`)
  for (const k of Object.keys(bibliography)) if (!sources.has(k)) throw Error(`unused contact source ${k}`)
  return { channels, bibliography }
}

export function loadContacts(dir) {
  const read = file => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
  const result = compileContacts(read('contacts.json'), read('contact-sources.json'))
  const areas = new Map(read('areas.json').map(a => [a.id, a]))
  const zones = new Map(read('zones.json').map(z => [z.id, z]))
  for (const c of result.channels) {
    for (const id of c.zones ?? []) {
      const z = zones.get(id)
      if (!z || z.from > c.from || z.to < c.to) throw Error(`contact ${c.id}: inactive zone ${id}`)
    }
    for (const id of [...(c.areas ?? []), ...c.targets, ...(c.relay ? [c.relay] : [])]) {
      const a = areas.get(id)
      if (!a || !a.phases.some(p => p.from <= c.from && p.to >= c.from))
        throw Error(`contact ${c.id}: unknown or unsettled area ${id}`)
    }
  }
  return result
}
