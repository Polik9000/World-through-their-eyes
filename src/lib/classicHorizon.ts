import windows from '../../data/settlement/modern-windows.json'
import definitions from '../../data/settlement/modern-horizons.json'
import type { AccessScenario } from './local'
import { haversineKm } from './reach'
import type { ReconTier } from './resolve'
import type { RoleId } from './roles'
import { neighbourhood, RADIUS, STEP } from './knowledge/neighbourhood'
import type { Channel, Text, Zone, Pos, Settlement } from './settlement'
import { MAX_YEAR } from './years'

import type { ModernHorizon } from './modern'
// Editorial windows from main d7ff63e for visitors who have not opted into diffusion.
// Site events still obey their own audience and cannot expand a regional report to a continent.
type Region = typeof definitions[number]
const regionByArea = new Map(definitions.flatMap(r => r.areas.map(id => [id, r] as const)))
const intersects = (zone: Zone, ids: string[]) => zone.areaIds.some(id => ids.includes(id))
// These are transparent scenario choices. Attainment in a large region
// cannot establish the date of first awareness in a community or household.
const schedule = new Map(windows.flatMap(row => row.areas.map(id => [id, row] as const)))
const fallback = { possible: 1945, probable: 1970 }
const roles: RoleId[] = ['commoner','traveller','merchant','official','scholar']
const roleLead: Record<RoleId,number> = { commoner:0, traveller:10, merchant:20, official:25, scholar:35 }
const text = (en: string, cs: string) => ({en, cs})
const unique = (refs: string[]) => [...new Set(refs)]

// The date is a scenario threshold, never an attestation. The distance is
// between coarse reference points. No household, border or journey is inferred.
// Contexts, limitations and the full parameters are recorded in docs/MODERN.md.
export function windowFor(zone: Zone, target: Region, role: RoleId, connected: boolean) {
  const [west,south,east,north] = zone.bbox
  const local = intersects(zone, target.areas)
  const distance = haversineKm({lon:(west+east)/2,lat:(south+north)/2}, {lon:target.label[0],lat:target.label[1]})
  const lag = local ? 0 : 5 * Math.ceil(distance / 2500)
  const japan = zone.areaIds.includes('japan')
  const period = schedule.get(zone.areaIds[0]) ?? fallback
  const lead = roleLead[role] + (connected ? 25 : 0)
  const polar = target.id === 'horizon-antarctica'
  let possible = Math.max(1825, period.possible - lead + lag)
  // Contact-specific paths can predate the general schooling scenario.
  // Never extrapolate a route to other destinations or to its reverse.
  if (target.id === 'horizon-north-america' && zone.areaIds.includes('british-isles'))
    possible = Math.min(possible, 1875)
  if (japan && target.id === 'horizon-africa')
    possible = Math.min(possible, role === 'scholar' || connected ? 1869 : 1885)
  if (intersects(zone, ['southeast-australia','northern-australia']) && target.id === 'horizon-europe')
    possible = Math.min(possible, role === 'commoner' && !connected ? 1910 : 1880)
  if (polar) possible = Math.max(connected || role === 'scholar' ? 1850 : 1915, possible + 10)
  // More than one potential avenue of access is required for a stronger
  // estimate. Late 20th-century schooling and broadcasting reduce the lag.
  const probable = Math.max(possible + 20, period.probable + lag - Math.round(lead/2))
  return {possible, probable, local}
}

// A later neighbouring scenario reduces precision as the pin approaches
// the edge. Neither a neighbour's earlier contacts nor its statistics can
// bring an estimate forward. Stagger dates to avoid a new cutoff at 84 km.
export function pointWindow(zone: Zone, target: Region, role: RoleId, connected: boolean, pos?:Pos, S?:Settlement) {
  const local=windowFor(zone,target,role,connected)
  const field=neighbourhood(zone,pos,S)
  if(!field) return local
  let {possible,probable}=local
  for(const probe of field.probes) {
    if(probe.zone===zone) continue
    const alt=windowFor(probe.zone,target,role,connected)
    const weight=(RADIUS-probe.km)/(RADIUS-STEP)
    possible=Math.max(possible,Math.round(local.possible+weight*(alt.possible-local.possible)))
    probable=Math.max(probable,Math.round(local.probable+weight*(alt.probable-local.probable)))
  }
  return {possible,probable,local:local.local}
}

function context(year:number): { summary: Text; refs: string[] } {
  if (year >= 1998) return {
    summary: text('School maps, photographs and broadcasts can give a broad picture of the world even without internet access. Shading indicates possible awareness of a continent only.',
      'Školní mapy, fotografie a vysílání mohly zprostředkovat představu o světě i bez internetu. Podbarvení vyjadřuje jen možné povědomí o světadílu.'),
    refs: ['mh-kit','mh-education','mh-satellite',...(year >= 2000 ? ['mh-web'] : []), ...(year >= 2026 ? ['mh-divide'] : [])],
  }
  if (year >= 1964) return {
    summary: text('School maps, radio and international television offered different ways to hear about a continent. Access to receivers varied.',
      'O světadílech se dalo dozvědět ze školních map, rozhlasu i mezinárodních televizních přenosů. Přijímače nebyly dostupné všude.'),
    refs: ['mh-school','mh-media','mh-satellite'],
  }
  if (year >= 1947) return {
    summary: text('Schooling and radio reports crossed borders. Enrolment and access to radio were still uneven.',
      'Výuka a rozhlasové zprávy přenášely informace přes hranice. Přístup ke škole i rozhlasu se značně lišil.'),
    refs: ['mh-school','mh-radio', ...(year >= 1950 ? ['mh-education'] : []), ...(year >= 1956 ? ['mh-media'] : [])],
  }
  return {
    summary: text('Print, schooling and news from travellers could carry names of distant regions. Access depended on language and local networks.',
      'Tisk, výuka a vyprávění cestovatelů mohly šířit názvy vzdálených oblastí. Záleželo na jazyce a místních vazbách.'),
    refs: ['mh-school',...(year >= 1821 ? ['mh-gros','mh-students'] : [])],
  }
}

function explain(zone:Zone, target:Region, year:number, local:boolean, channel?:Channel) {
  if (target.id === 'horizon-antarctica') return {
    reason: year >= 1972
      ? text('An example of a possible source is the polar ice cap in the Apollo 17 photograph. Its publication does not establish who saw it.',
        'Příkladem je polární led na fotografii z Apolla 17. Z jejího zveřejnění nevíme, kdo ji viděl.')
      : text('Reports of southern expeditions could suggest an Antarctic landmass. Its full outline here is modern.',
        'Zprávy z jižních výprav mohly naznačovat existenci antarktické pevniny. Zdejší úplný obrys je dnešní.'),
    refs: ['mh-antarctica', ...(year >= 1972 ? ['mh-photo'] : [])],
  }
  if (target.id === 'horizon-africa' && zone.areaIds.includes('japan') && year >= 1869) return {
    reason: text('Fukuzawa’s Japanese geography of 1869 included a map of Africa with little detail inland. This is a possible route of access for readers.',
      'Japonský zeměpis od Fukuzawy z roku 1869 obsahoval mapu Afriky s málo podrobnostmi o vnitrozemí. Čtenáři se o ní mohli dozvědět touto cestou.'),
    refs: ['mh-japan'],
  }
  if (target.id === 'horizon-europe' && intersects(zone,['southeast-australia','northern-australia']) && year >= 1872) return {
    reason: text('Ships carried letters. From 1872 a telegraph connection via Java sped up news from Europe, with unequal access to it.',
      'Lodě přivážely dopisy. Od roku 1872 telegraf přes Jávu urychlil přenos evropských zpráv, k nimž neměl každý stejný přístup.'),
    refs: ['mh-australia'],
  }
  if (zone.areaIds.includes('british-isles') && target.id === 'horizon-north-america' && year >= 1866) return {
    reason: text('The transatlantic cable of 1866 could speed up reports from North America. This only models possible reception.',
      'Transatlantický kabel z roku 1866 mohl urychlit přenos zpráv ze Severní Ameriky. Příjem zpráv zde pouze odhadujeme.'),
    refs: ['mh-cable'],
  }
  if (channel) return {
    reason: text('A possible source is “' + channel.name.en + '”. A report about one place might also mention the wider region.',
      'Možná cesta přenosu je „' + channel.name.cs + '“. Zpráva o jednom místě mohla zmínit i širší oblast.'),
    refs: channel.refs,
  }
  return {
    reason: local
      ? text('A map or lesson might place the home region within a wider landmass. Local residence alone cannot establish that knowledge.',
        'Mapa nebo výuka mohla zasadit domovskou oblast do širšího celku. Bydliště samo o sobě takovou znalost nedokládá.')
      : text('The model allows time for maps and reports to reach the observer’s region. The tint describes the broad region, with no inference about individual places.',
        'Model počítá se zpožděním, než mapy a zprávy dorazí do oblasti pozorovatele. Barva se vztahuje k celku. Znalost jednotlivých míst z ní nevyplývá.'),
    refs: [],
  }
}

export function modernHorizon(zone:Zone, year:number, role:RoleId, access:AccessScenario, channels: Channel[] = [], pos?:Pos, S?:Settlement): ModernHorizon | null {
  if (year < 1801 || year > MAX_YEAR || year < zone.from || year > zone.to || access === 'restricted') return null
  const { summary, refs: contextRefs } = context(year)
  const refs = [...contextRefs, 'mh-attainment']
  const areas: ModernHorizon['areas'] = []
  for (const target of definitions) {
    const {possible,probable,local} = pointWindow(zone,target,role,access === 'connected',pos,S)
    // Channels are already filtered by the caller for place, society and year.
    // A dated report can add its own target, never a further relay or a
    // stronger tier. A temporary report can disappear when its evidence ends.
    const publication = channels.find(c=>c.targets.includes(target.id) && c.site && c.context &&
      c.from<=year && year<=c.to && ((access==='connected' && !c.event) || !!c.roles[role]))
    const channel = channels.find(c => !c.nameOnly && !c.event && c.from <= year && year <= c.to && (access === 'connected' || !!c.roles[role]) &&
      c.targets.some(id => regionByArea.get(id) === target))
    if (year < possible && !channel && !publication) continue
    const basis = publication?.context ? {reason:publication.context,refs:publication.refs}
      : explain(zone,target,year,local,channel)
    areas.push({id:target.id, tier:year >= probable ? 'probable' : 'hypothetical', reason:basis.reason, refs:unique([...basis.refs, ...refs])})
  }
  return areas.length ? {areas, summary, refs:unique(areas.flatMap(a=>a.refs))} : null
}

// Only include the selected audience's thresholds. A caller without a role
// can inspect the union. Channel opening and closing dates are added separately.
export function modernChangeYears(zone:Zone, selected?:RoleId, access?:AccessScenario, pos?:Pos, S?:Settlement): number[] {
  if (zone.to < 1801 || access === 'restricted') return []
  const years = new Set([1947,1950,1956,1964,1972,1998,2000,2026])
  if (zone.areaIds.includes('british-isles')) years.add(1866)
  if (zone.areaIds.includes('japan')) years.add(1869)
  if (intersects(zone,['southeast-australia','northern-australia'])) years.add(1872)
  const scenarios = access ? [access === 'connected'] : [false,true]
  for (const target of definitions) for (const role of selected ? [selected] : roles) for (const connected of scenarios) {
    const {possible, probable} = pointWindow(zone,target,role,connected,pos,S)
    years.add(possible); years.add(probable)
  }
  return [...years].filter(y => y >= zone.from && y <= zone.to && y <= MAX_YEAR).sort((a,b)=>a-b)
}
