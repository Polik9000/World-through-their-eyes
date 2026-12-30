import { order, zoneContains, type Pos, type Settlement, type Zone } from '../settlement'
import { haversineKm } from '../reach'
import { statisticalCode } from './spatial'
import targets from '../../../data/settlement/modern-horizons.json'

/** Sensitivity to the choice of a proxy, never observations of a neighbouring
 * population. Only the regional era uses this diagnostic. The same 95 zones
 * cover the entire period, irrespective of the selected year. */
export interface Probe { zone: Zone; pos: Pos; km: number; code: string }
interface Neighbourhood {
  probes: Probe[]
  /** Order of broad targets, as a prior for the delay and the uncertainty
   * test. Never used to infer an itinerary, a contact or a modern border. */
  order: Map<string, number>
}
const zones = new WeakMap<Settlement, Zone[]>()
const cache = new WeakMap<Settlement, Map<string,Neighbourhood>>()
const bearings = Array.from({length:12},(_,i) => [Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)])
export const STEP = 12
export const RADIUS = STEP * targets.length
export function neighbourhood(zone:Zone, pos?:Pos, S?:Settlement):Neighbourhood | undefined {
  if (!pos || !S || zone.from!==1801 || zone.areaIds.length!==1) return
  const key = zone.id+'/'+pos.lon+'/'+pos.lat
  let recent = cache.get(S)
  if (!recent) { recent=new Map(); cache.set(S,recent) }
  const hit = recent.get(key)
  if (hit) return hit
  let regions=zones.get(S)
  if (!regions) { regions=S.zones.filter(z=>z.from===1801).sort(order); zones.set(S,regions) }
  const distance=(t:typeof targets[number]) => t.id==='horizon-antarctica' ? Infinity :
    t.areas.includes(zone.areaIds[0]) ? 0 : haversineKm(pos,{lon:t.label[0],lat:t.label[1]})
  const ranking=new Map([...targets].sort((a,b)=>distance(a)-distance(b)).map((t,i)=>[t.id,i]))
  const alternatives=new Map<string,Probe>()
  const code=statisticalCode(pos)
  const east=111.2*Math.cos(pos.lat*Math.PI/180)
  for(let km=STEP;km<=RADIUS;km+=STEP) for(const [x,y] of bearings){
    const p={lon:((pos.lon+km*x/east+540)%360)-180,lat:pos.lat+km*y/111.2}
    const other=statisticalCode(p)
    // Reject the sea and unknown matches. Do not select the nearest country.
    if(!other) continue
    const z=regions.find(z=>zoneContains(S,z,p))
    if(!z || (z===zone && other===code)) continue
    const k=z.id+'/'+other
    if(!alternatives.has(k)) alternatives.set(k,{zone:z,code:other,pos:p,km})
  }
  const value={order:ranking,probes:[...alternatives.values()]}
  // Keep the two current observer positions across timeline updates.
  if(recent.size>=2) recent.delete(recent.keys().next().value!)
  recent.set(key,value)
  return value
}
