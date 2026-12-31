import { atPoint, nationalBands } from "./knowledge/spatial"
import { benchmarks, exposureYears, nameExposure, schoolProxy } from './knowledge/earlySchool'
import { neighbourhood, STEP } from './knowledge/neighbourhood'
import { pointWindow, modernChangeYears as windowYears } from './classicHorizon'
import internet from '../../data/knowledge/internet.json'
import definitions from '../../data/settlement/modern-horizons.json'
import { MODEL, type AccessRow, type KnowledgeModel } from './knowledge/model'
import { figuresAt, schoolReach } from './knowledge/schooling'
import type { AccessScenario } from './local'
import type { ReconTier } from './resolve'
import type { RoleId } from './roles'
import type { Channel, Text, Zone, Pos, Settlement } from './settlement'
import { MAX_YEAR } from './years'

export interface ModernHorizon {
  areas: { id: string; tier: ReconTier; report?: boolean; reason: Text; refs: string[] }[]
  summary: Text
  refs: string[]
}
export const horizons = definitions.map(({id, name}) => ({id, name}))
export const isHorizon = (id: string) => id.startsWith('horizon-') || id.startsWith('area-horizon-')

type Region = typeof definitions[number]
const regionByArea = new Map(definitions.flatMap(r => r.areas.map(id => [id, r] as const)))
const text = (en: string, cs: string) => ({en, cs})
const unique = (refs: string[]) => [...new Set(refs)]

// National context only. Never input to schoolReach or the geometry of the horizon.
// Do not compare the all-ages internet share to an adult schooling threshold.
export function onlineContext(codes: string[], year:number): Text | null {
  if (year < 2000) return null
  const series: Record<string,Record<number,number>> = internet.series
  const dates = [year,year-1,year-2]
  const observations = codes.flatMap(code => {
    const y = dates.find(d => series[code]?.[d] != null)
    return y == null ? [] : [{ year:y, v:series[code][y] }]
  })
  if (!observations.length) return null
  const range = (ns:number[]) => [...new Set([Math.min(...ns),Math.max(...ns)])].join('–')
  const when = range(observations.map(o=>o.year)), usage = range(observations.map(o=>o.v))
  const n = observations.length + '/' + codes.length
  return text(
    'Internet use nationally ('+when+', '+n+' countries) '+usage+'% of the population. Local access and map use are unknown.',
    'Využívání internetu v jednotlivých zemích ('+when+', údaje za '+n+' zemí) činilo '+usage.replaceAll('.',',')+' % populace. Místní dostupnost ani práci s mapou neznáme.')
}
function schoolReason(model: KnowledgeModel, zone: Zone, row: AccessRow, year:number) {
  const a = Math.floor(row.low), b = Math.ceil(row.high)
  const share = a === b ? String(a) : a + '–' + b
  const when = row.asOf ? row.asOf + '–' + row.decade : String(row.decade)
  const measure = row.basis === 'literacy' ? text('literacy','gramotnost')
    : row.basis === 'mixed' ? text('schooling and literacy, separate indicators','školní vzdělání a gramotnost, dva samostatné ukazatele')
    : text('at least some schooling','alespoň část školní docházky')
  const gaps: Text[] = []
  const net = onlineContext(model.access[zone.areaIds[0]].countries,year)
  if (net) gaps.push(net)
  if (model.access[zone.areaIds[0]]?.partial) gaps.push(text('National data only cover this area indirectly.', 'Celostátní údaje vypovídají o této oblasti jen nepřímo.'))
  if (row.borrowed) gaps.push(text('The values come from another country.', 'Hodnoty pocházejí z jiné země.'))
  if (row.missing || row.incompleteSchool) gaps.push(text('Coverage of the countries is incomplete.', 'Údaje nepokrývají všechny země v oblasti.'))
  const refs = [...(net ? ['kn-internet'] : []), ...(row.basis !== 'literacy' ? ['kn-schooling'] : []), ...(row.basis ? ['kn-literacy'] : [])]
  return { reason: text(
    [when + ' · National estimates for ages 15+ (' + measure.en + ') · ' + share + '%.', ...gaps.map(g=>g.en),
      'Access to a map is an assumption.'].join(' '),
    [when + ' · Celostátní odhady pro věk 15+ (' + measure.cs + ') činí přibližně ' + share + ' %.', ...gaps.map(g=>g.cs),
      'Přístup k mapě model pouze předpokládá.'].join(' ')), refs }
}

const antarcticStart = (role: RoleId, connected: boolean) => role === 'scholar' || connected ? 1850 : 1915
// A terminal opportunity to hear a name. Early and late indicators are
// tested separately. Never interpolate different educational measurements.
function opportunity(model:KnowledgeModel, area:string, role:RoleId, year:number, connected:boolean) {
  return !!(year<1950
    ? schoolProxy(model,area,role,year,connected) ?? nameExposure(model,area,role,year,connected)
    : schoolReach(model,area,role,year,connected).possible)
}
type Limit = 'time' | 'boundary' | 'confidence'
// Several nearby names may already circulate at the first qualifying
// observation. For the other names test up to four previous model years.
// These are scenario delays, not four independent annual observations.
const delay = (rank:number) => Math.max(0,rank-2)
function opportunityAge(model:KnowledgeModel, area:string, role:RoleId, year:number, connected:boolean) {
  let age=-1
  while(age<delay(definitions.length-1) && opportunity(model,area,role,year-age-1,connected)) age++
  return age
}
// A favourable proxy inside a coarse polygon need not cover its periphery.
// Require agreement at progressively wider scales for more distant names.
// A neighbour may only withhold a school estimate or lower its confidence.
function uncertainty(original:KnowledgeModel, model:KnowledgeModel, zone:Zone, year:number,
  role:RoleId, connected:boolean, pos?:Pos, S?:Settlement) {
  const limits=new Map<string,Limit>()
  if(original.access!==MODEL.access) return limits
  const field=neighbourhood(zone,pos,S)
  if(!field) return limits
  const age=opportunityAge(model,zone.areaIds[0],role,year,connected)
  const checks=field.probes.map(p=>{
    const alt=p.zone.areaIds[0], local=atPoint(original,alt,p.pos)
    return {km:p.km,age:opportunityAge(local,alt,role,year,connected),
      firm:schoolReach(local,alt,role,year,connected).probable && schoolReach(original,alt,role,year,connected).probable}
  })
  for(const [id,rank] of field.order) {
    const radius=(rank+1)*STEP
    if(delay(rank)>age) limits.set(id,'time')
    else if(checks.some(p=>p.km<=radius && p.age<delay(rank))) limits.set(id,'boundary')
    else if(checks.some(p=>p.km<=radius && !p.firm)) limits.set(id,'confidence')
  }
  return limits
}
const limitReason = {
  confidence: text('The stronger estimate depends on which regional or national series is used. We keep this as a possibility.',
    'Silnější odhad závisí na výběru oblasti či celostátní řady. Povědomí proto připouštíme jen jako možnost.'),
  time: text('The educational indicator has only recently met the threshold. The model introduces more distant names over several years. The actual date is unknown.',
    'Ukazatel vzdělání dosáhl prahu teprve nedávno. Vzdálenější názvy model přidává postupně během několika let. Skutečné datum neznáme.'),
  boundary: text('Nearby statistical or regional estimates disagree or lack data. A national average is too uncertain here to assign this name.',
    'V okolí se statistické nebo regionální odhady rozcházejí či chybějí. Celostátní průměr zde pro odhad znalosti tohoto názvu nestačí.'),
}

/** Explain the absence of a current estimate without turning a data gap into forgetting. */
export function schoolGap(zone: Zone, year: number, role: RoleId, connected: boolean, id: string, model: KnowledgeModel = MODEL, pos?: Pos, S?: Settlement): { reason: Text; support: 'modelled' | 'missing'; refs: string[] } | null {
  if (!definitions.some(d => d.id === id) || year < 1801 || year > MAX_YEAR) return null
  if (id === 'horizon-antarctica' && year < antarcticStart(role, connected)) return { support: 'modelled', refs: ['mh-antarctica'], reason: text(
    'After the coastal surveys of 1840–41 the model allows readers of voyages from 1850 and others from 1915.',
    'Po průzkumu pobřeží v letech 1840–41 model počítá se čtenáři cestopisů od roku 1850 a s ostatními od roku 1915.') }
  const original=model
  model = atPoint(model,zone.areaIds[0],pos)
  const area = zone.areaIds[0], row = figuresAt(model, area, year)
  const target = definitions.find(d=>d.id===id)!
  const channel = schoolProxy(model,area,role,year,connected) ?? nameExposure(model,area,role,year,connected)
  if ((channel && id !== 'horizon-antarctica') || (row && schoolReach(model,area,role,year,connected).possible)) {
    const start = regionByArea.has(area) ? pointWindow(zone,target,role,connected,pos,S).possible : -Infinity
    if (year >= start) {
      const limit=uncertainty(original,model,zone,year,role,connected,pos,S).get(id)
      if (!limit || limit==='confidence') return null
      return {support:'modelled',refs:[...(channel?.refs ?? schoolReason(model,zone,row!,year).refs),'kn-stat-map'],reason:limitReason[limit]}
    }
    return {support:'modelled',refs:channel?.refs ?? schoolReason(model,zone,row!,year).refs,reason:text(
      'The regional scenario allows this destination from '+start+'. Earlier awareness is uncertain.',
      'Regionální scénář zahrnuje tento cíl od roku '+start+'. Dřívější povědomí je nejisté.')}
  }
  const code = model.access[area]?.statCode
  if (!channel && code && year>=1875 && year<1950 && !model.access[area].partial &&
      year>=(model.access[area].from ?? 1875) && (nationalBands[code]?.filter(([y])=>y<=year).at(-1)?.[1] ?? -1)>=0)
    return {support:'modelled',refs:['kn-global-school','kn-stat-map'],reason:text(
      code+' · The paired schooling estimates fall below the threshold for this role. Local knowledge remains uncertain.',
      code+' · Dvojice odhadů školní docházky nedosahuje prahu pro tuto roli. Místní znalost je nejistá.')}
  if (!row) return { support: 'missing', refs: ['kn-schooling','kn-literacy'], reason: text(
    'No usable schooling or literacy figures here for this decade. This does not imply ignorance or forgetting.',
    'Pro tuto oblast a desetiletí chybějí použitelné údaje o škole či gramotnosti. Z mezery nelze vyvodit neznalost ani zapomenutí.') }
  const had = schoolReason(model, zone, row, year)
  const pair = model.params.schoolShare[connected ? 'scholar' : role]
  const threshold = pair[model.access[area].partial && role === 'commoner' && !connected ? 1 : 0]
  return { support: 'modelled', refs: had.refs, reason: text(had.reason.en + ' The model requires ' + threshold + '% for this role.',
    had.reason.cs + ' Model u této role vyžaduje ' + threshold + ' %.') }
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
    refs: ['mh-school','mh-media','mh-satellite',...(year >= 1975 ? ['kn-site-india'] : [])],
  }
  if (year >= 1947) return {
    summary: text('Schooling and radio reports crossed borders. Enrolment and access to radio were still uneven.',
      'Výuka a rozhlasové zprávy přenášely informace přes hranice. Přístup ke škole i rozhlasu se značně lišil.'),
    refs: ['mh-school','mh-radio', ...(year >= 1949 ? ['kn-relays'] : []), ...(year >= 1950 ? ['mh-education'] : []), ...(year >= 1956 ? ['mh-media'] : [])],
  }
  return {
    summary: text('Print, schooling and news from travellers could carry names of distant regions. Access depended on language and local networks.',
      'Tisk, výuka a vyprávění cestovatelů mohly šířit názvy vzdálených oblastí. Záleželo na jazyce a místních vazbách.'),
    refs: ['mh-school',...(year >= 1821 ? ['mh-gros','mh-students'] : [])],
  }
}

export function modernHorizon(zone:Zone, year:number, role:RoleId, access:AccessScenario, channels: Channel[] = [], model: KnowledgeModel = MODEL, pos?: Pos, S?: Settlement): ModernHorizon | null {
  if (year < 1801 || year > MAX_YEAR || year < zone.from || year > zone.to || access === 'restricted') return null
  const { summary, refs: contextRefs } = context(year)
  const connected = access === 'connected'
  const original = model
  model = atPoint(model,zone.areaIds[0],pos)
  const { possible, probable } = schoolReach(model, zone.areaIds[0], role, year, connected)
  const statRefs = model.access[zone.areaIds[0]]?.statCode ? ['kn-stat-map'] : []
  const ceiling = model===original || schoolReach(original,zone.areaIds[0],role,year,connected).probable
  const statistics = possible && schoolReason(model, zone, possible.row, year)
  const proxy = !statistics && (schoolProxy(model, zone.areaIds[0], role, year, connected)
    ?? nameExposure(model, zone.areaIds[0], role, year, connected))
  const limits = statistics || proxy ? uncertainty(original,model,zone,year,role,connected,pos,S) : null
  const active = channels.filter(c => c.from <= year && year <= c.to && ((connected && !c.event) || !!c.roles[role]))
  const areas: ModernHorizon['areas'] = []
  for (const target of definitions) {
    const polar = target.id === 'horizon-antarctica'
    const from = antarcticStart(role, connected)
    const firmFrom = connected || ['scholar','official','merchant'].includes(role) ? 1915 : 1972
    const timing = pointWindow(zone,target,role,connected,pos,S)
    const dated = regionByArea.has(zone.areaIds[0])
    const limit=limits?.get(target.id)
    const eligible = (!dated || year >= timing.possible) && (!limit || limit==='confidence')
    const current = statistics && eligible && (!polar || year >= from) ? statistics : null
    const firm = !!(current && probable && ceiling && !limit && (!dated || year >= timing.probable) && (!polar || year >= firmFrom))
    const publication = active.find(c => c.targets.includes(target.id) && c.site && c.context)
    const channel = active.find(c => !c.nameOnly && !c.event && c.targets.some(id => regionByArea.get(id) === target))
    const report = publication ?? channel
    // Keep the existing regional and distance delays. A local publication
    // outranks this proxy, which cannot create a report or polar knowledge.
    if (!current && !report) {
      if (proxy && !polar && eligible)
        areas.push({id:target.id,tier:'hypothetical',reason:proxy.reason,refs:[...proxy.refs,...statRefs,...contextRefs]})
      continue
    }
    const basis = current && (firm || !report) ? current : {
      reason: publication?.context ?? text('The report “' + report!.name.en + '” might also have mentioned the wider region.',
        'Zpráva „' + report!.name.cs + '“ mohla zmínit i širší oblast.'),
      refs: report!.refs,
    }
    const reason = basis===current && probable && limit==='confidence'
      ? text(basis.reason.en+' '+limitReason.confidence.en,basis.reason.cs+' '+limitReason.confidence.cs)
      : current && basis === current && !firm && probable && dated && year < timing.probable
      ? text(basis.reason.en+' Regional timing still limits this to a hypothesis.',
          basis.reason.cs+' Podle regionálního scénáře zatím připouštíme jen hypotézu.')
      : basis.reason
    areas.push({ id:target.id, tier:firm ? 'probable' : 'hypothetical', report:!!report, reason,
      refs:unique([...basis.refs, ...(basis===current ? statRefs : []), ...contextRefs, ...(polar ? ['mh-antarctica', ...(year>=1972 ? ['mh-photo'] : [])] : [])]) })
  }
  return areas.length ? {areas, summary, refs:unique(areas.flatMap(a=>a.refs))} : null
}

// A new observation, its expiry and the polar cut-offs can all change the result.
export function modernChangeYears(zone:Zone, selected?:RoleId, access?:AccessScenario, model: KnowledgeModel = MODEL, pos?: Pos, S?: Settlement): number[] {
  if (zone.to < 1801 || access === 'restricted') return []
  model = atPoint(model,zone.areaIds[0],pos)
  const years = new Set([1947,1949,1950,1956,1964,1972,1975,1998,...Array.from({length:27},(_,i)=>2000+i)])
  const data = model.access[zone.areaIds[0]]
  if (data?.from) years.add(data.from)
  const area = zone.areaIds[0], connected = access !== 'baseline'
  const role = selected ?? 'scholar'
  const old = schoolProxy(model, area, role, 1949, connected)
  if (old) for (const y of benchmarks) years.add(y)
  for (const y of exposureYears(area,data?.statCode)) {
    if (!selected || !access || nameExposure(model,area,role,y,connected) || nameExposure(model,area,role,y-1,connected)) years.add(y)
  }
  for (const y of windowYears(zone,selected,access,pos,S)) {
    if (y >= 1950 || old || nameExposure(model,area,role,y,connected)) years.add(y)
  }
  for (const row of data?.series ?? []) {
    years.add(row.decade)
    years.add(row.decade + 10)
    if (row.decade < 1920) {
      if (!selected || selected === 'scholar' || access === 'connected') years.add(1850)
      years.add(1915)
    }
  }
  // Point-specific support can change in a neighbouring series, including
  // when the local series is unchanged. Record the staggered activation years.
  const field=neighbourhood(zone,pos,S)
  if (field) {
    const inputs=[{area,model},...field.probes.map(p=>({area:p.zone.areaIds[0],model:atPoint(MODEL,p.zone.areaIds[0],p.pos)}))]
    for(const input of inputs){
      const series=input.model.access[input.area]
      const dates=[series?.from ?? 1870,...benchmarks,...exposureYears(input.area,series?.statCode),
        ...Array.from({length:8},(_,i)=>1950+i*10)]
      const supported=(y:number)=>opportunity(input.model,input.area,role,y,connected)
      for(const y of dates) {
        years.add(y)
        if(!selected || !access || (supported(y) && !supported(y-1)))
          for(let i=1;i<=delay(definitions.length-1);i++) years.add(y+i)
      }
    }
  }
  return [...years].filter(y => y >= Math.max(1801, zone.from) && y <= zone.to && y <= MAX_YEAR).sort((a,b)=>a-b)
}
