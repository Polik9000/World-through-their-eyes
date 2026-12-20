import { haversineKm } from './reach'
import type { Channel, NetMember, Network, Pos } from './settlement'

/** A broad comparison without a location is insufficient to imply access to a port or court. */
export const inContactRange = (c: Channel, pos?: Pos) =>
  !c.site || (!!pos && haversineKm(c.site, pos) <= c.site.radiusKm)

// Conservative limits on the *existing* broad exchange hypotheses, not a reconstruction
// of road itineraries. Overlapping segments are allowed. Never expand a second time
// from a place the observer merely heard of. See docs/CONTACTS.md for sources and limits.
const segments: Record<string, string[][]> = {
  'silk-roads': [
    ['south-china', 'north-china', 'mongolian-plateau', 'tarim-dzungaria'],
    ['tarim-dzungaria', 'central-asia-steppe', 'turan-afghanistan'],
    ['turan-afghanistan', 'indus-punjab', 'iran-plateau'],
    ['iran-plateau', 'mesopotamia', 'caucasus', 'levant', 'anatolia', 'arabia'],
    ['anatolia', 'levant', 'balkans-greece', 'italy'],
  ],
  'steppe-corridor': [
    ['manchuria-amur', 'north-china', 'mongolian-plateau', 'tarim-dzungaria'],
    ['mongolian-plateau', 'central-asia-steppe', 'siberia-west', 'tarim-dzungaria'],
    ['central-asia-steppe', 'pontic-steppe', 'caucasus', 'east-european-forest'],
  ],
  'indian-ocean': [
    ['swahili-coast', 'zambezi-southeast-africa', 'east-african-lakes', 'madagascar', 'ethiopia-horn', 'arabia'],
    ['nile-egypt', 'ethiopia-horn', 'arabia', 'indus-punjab', 'deccan-south-india', 'mesopotamia'],
    ['deccan-south-india', 'sri-lanka', 'ganges', 'mainland-southeast-asia', 'maritime-southeast-asia'],
    ['maritime-southeast-asia', 'mainland-southeast-asia', 'wallacea', 'philippines', 'south-china'],
  ],
  'east-asian-maritime': [
    ['manchuria-amur', 'korea', 'japan', 'north-china', 'south-china'],
    ['south-china', 'mainland-southeast-asia', 'maritime-southeast-asia', 'philippines'],
  ],
  'pacific-voyaging': [
    ['new-guinea', 'melanesia', 'micronesia'],
    ['melanesia', 'western-polynesia', 'eastern-polynesia'],
    ['eastern-polynesia', 'hawaii', 'new-zealand'],
  ],
}

export function networkInRange(n: Network, atOrigin: (m: NetMember) => boolean): Network {
  const parts = segments[n.id]
  if (!parts) return n
  const origins = new Set([...n.core, ...n.extended].filter(atOrigin).map(m => m.area))
  const allowed = new Set(parts.filter(part => part.some(id => origins.has(id))).flat())
  const within = (m: NetMember) => allowed.has(m.area)
  return { ...n, core: n.core.filter(within), extended: n.extended.filter(within) }
}
