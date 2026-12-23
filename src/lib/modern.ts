import definitions from '../../data/settlement/modern-horizons.json'
import { MODEL, type AccessRow, type KnowledgeModel } from './knowledge/model'
import { figuresAt, schoolReach, SCHOOL_SERIES_FROM, type SchoolStep } from './knowledge/schooling'
import type { AccessScenario } from './local'
import type { ReconTier } from './resolve'
import type { RoleId } from './roles'
import type { Channel, Text, Zone } from './settlement'
import { MAX_YEAR } from './years'

export interface ModernHorizon {
  areas: { id: string; tier: ReconTier; reason: Text; refs: string[] }[]
  summary: Text
  refs: string[]
}
export const horizons = definitions.map(({id, name}) => ({id, name}))
export const isHorizon = (id: string) => id.startsWith('horizon-') || id.startsWith('area-horizon-')

type Region = typeof definitions[number]
const regionByArea = new Map(definitions.flatMap(r => r.areas.map(id => [id, r] as const)))
const intersects = (zone: Zone, ids: string[]) => zone.areaIds.some(id => ids.includes(id))
const roles: RoleId[] = ['commoner','traveller','merchant','official','scholar']
const text = (en: string, cs: string) => ({en, cs})
const unique = (refs: string[]) => [...new Set(refs)]

interface Window { possible?: number; probable?: number; steps: SchoolStep[] }
/**
 * From which year a continent can be assumed, and on what evidence. The dates come from schooling and radio figures for the region, never from a distance:
 * a school map shows all inhabited continents at once. Antarctica has dates of its own, because there was nothing to teach before it had been sighted.
 */
function windowFor(model: KnowledgeModel, zone: Zone, target: Region, role: RoleId, connected: boolean): Window {
  const { possible, probable } = schoolReach(model, zone.areaIds[0], role, connected)
  const steps = [possible, probable].filter((s): s is SchoolStep => !!s)
  if (!steps.length) return { steps }
  if (target.id !== 'horizon-antarctica') return { possible: Math.min(...steps.map(s => s.from)), probable: probable?.from, steps }
  // Sightings of 1840-41 first reached people who followed voyages of discovery. General readers had the press reports of the expeditions of the 1910s,
  // everybody else the photograph of 1972.
  const reader = role === 'scholar' || connected
  return { possible: Math.max(reader ? 1850 : 1915, Math.min(...steps.map(s => s.from))),
    probable: probable && Math.max(reader || role === 'official' || role === 'merchant' ? 1915 : 1972, probable.from), steps }
}

/** Shares in words: one number where the countries of the region agree, a range where they differ. */
function share(low: number, high: number): Text {
  const a = Math.round(low), b = Math.round(high)
  if (!b) return text('fewer than 1%', 'méně než 1 %')
  if (!a) return text(`up to ${b}%, depending on the country,`, `podle země nejvýš ${b} %`)
  return a === b ? text(`about ${b}%`, `asi ${b} %`) : text(`${a} to ${b}%, depending on the country,`, `podle země ${a} až ${b} %`)
}
/** Soviet republics whose literacy comes from the census tables (data/knowledge/soviet-literacy.csv). */
const SOVIET = new Set(['RUS', 'UKR', 'BLR', 'GEO', 'AZE', 'ARM', 'KAZ', 'UZB', 'TJK', 'TKM'])
const soviet = (model: KnowledgeModel, zone: Zone, decade: number) => decade >= 1900 && decade < 1990 && !!model.access[zone.areaIds[0]]?.countries.some(c => SOVIET.has(c))
/** "Around 1900, up to 3%, depending on the country, of adults here had been to school." An older figure says so, and so does one that leaves somebody out. */
function figures(model: KnowledgeModel, zone: Zone, row: AccessRow): Text {
  const s = share(row.low, row.high), when = row.asOf ? text(`The latest figure is from ${row.asOf}:`, `Poslední údaj je z roku ${row.asOf}:`) : text(`Around ${row.decade},`, `Kolem roku ${row.decade}`)
  const did = row.basis === 'literacy' ? text('could read', 'umělo číst') : row.basis === 'mixed' ? text('had been to school or could read', 'prošlo školou nebo umělo číst') : text('had been to school', 'prošlo školou')
  const gap = model.access[zone.areaIds[0]]?.partial ? text(' The figures cover whole countries, mostly people who lived elsewhere.', ' Údaje platí pro celé státy, tedy hlavně pro lidi žijící jinde.')
    : row.missing || row.borrowed ? text(' Part of the region has no figures.', ' Pro část oblasti údaje chybí.') : text('', '')
  return text(`${when.en} ${s.en} of adults here ${did.en}.${gap.en}`, `${when.cs} ${did.cs} ${s.cs} zdejších dospělých.${gap.cs}`)
}
const figureRefs = (model: KnowledgeModel, zone: Zone, row: AccessRow) =>
  [...(row.basis !== 'literacy' ? ['kn-schooling'] : []), ...(soviet(model, zone, row.decade) ? ['kn-soviet-literacy'] : row.basis ? ['kn-literacy'] : [])]
function schoolReason(model: KnowledgeModel, zone: Zone, year: number, steps: SchoolStep[]): { reason: Text; refs: string[] } {
  const step = steps.filter(s => s.from <= year).at(-1) ?? steps[0], row = figuresAt(model, zone.areaIds[0], year) ?? step.row
  if (step.basis === 'backcast') {
    const s = share(step.row.low, step.row.high)
    return { reason: text(`In 1870, ${s.en} of adults here had been to school. Some people must have learnt from maps a generation earlier too.`,
      `V roce 1870 prošlo školou ${s.cs} zdejších dospělých. Část lidí se tedy musela setkat s mapou už o generaci dřív.`), refs: ['kn-schooling'] }
  }
  const had = figures(model, zone, row), sets = row.radioHigh ?? row.radio, radio = row.decade >= SCHOOL_SERIES_FROM && sets != null && sets >= model.params.radioPerHundred
  const count = radio && Math.round(row.radio ?? sets) !== Math.round(sets) ? text(`${Math.round(row.radio!)} to ${Math.round(sets)}`, `${Math.round(row.radio!)} až ${Math.round(sets)}`) : text(`${Math.round(sets ?? 0)}`, `${Math.round(sets ?? 0)}`)
  const means = row.decade < SCHOOL_SERIES_FROM ? text('A printed map or a geography book could show them the continent.', 'Světadíl jim mohla ukázat tištěná mapa nebo zeměpisná kniha.')
    : text(`${radio ? `There were ${count.en} radio receivers per 100 people. ` : ''}${radio ? 'A lesson, a map or a broadcast' : 'A lesson or a map'} could introduce the continent.`,
      `${radio ? `Na 100 obyvatel připadalo ${count.cs} rozhlasových přijímačů. ` : ''}O světadílu se mohli dozvědět ${radio ? 'z výuky, z mapy nebo z vysílání' : 'z výuky nebo z mapy'}.`)
  return { reason: text(`${had.en} ${means.en}`, `${had.cs} ${means.cs}`), refs: [...figureRefs(model, zone, row), ...(radio ? ['kn-chat'] : [])] }
}
/** Why the figures do not support a continent for these people yet. Null where they do, and before 1801, when only a map or a dated contact could show it. */
export function schoolGap(zone: Zone, year: number, role: RoleId, connected: boolean, id: string, model: KnowledgeModel = MODEL): { reason: Text; support: 'modelled' | 'missing'; refs: string[] } | null {
  const target = definitions.find(d => d.id === id), P = model.params
  if (!target || year < 1801 || year > MAX_YEAR) return null
  const { possible, steps } = windowFor(model, zone, target, role, connected)
  if (possible != null && possible <= year) return null
  if (target.id === 'horizon-antarctica' && steps.some(s => s.from <= year)) return { support: 'modelled', refs: ['mh-antarctica'], reason: text(
    'Long stretches of its coast were first followed in 1840–41. The model counts on readers of voyages from 1850 and on everybody else from 1915, after the expeditions of Amundsen and Scott.',
    'Delší úseky jejího pobřeží lidé poprvé sledovali v letech 1840–41. Model počítá se čtenáři cestopisů od roku 1850 a s ostatními od roku 1915, po výpravách Amundsena a Scotta.') }
  const data = model.access[zone.areaIds[0]], row = figuresAt(model, zone.areaIds[0], year), first = data?.series[0]?.decade
  if (!row) return { support: 'missing', refs: ['kn-schooling', 'kn-literacy'], reason: first
    ? text(`The atlas has no figures on reading or schooling here before ${first}.`, `Údaje o gramotnosti ani o škole atlas pro tuto oblast před rokem ${first} nemá.`)
    : text('The atlas has no figures on reading or schooling here.', 'Údaje o gramotnosti ani o škole atlas pro tuto oblast nemá.') }
  const had = figures(model, zone, row), [some, most] = P.schoolShare[connected ? 'scholar' : role], radio = year >= 1920, early = year < P.literacyFrom && row.high >= some
  const rule = early
    ? text(`The model relies on reading only from ${P.literacyFrom} on, the time of the first dated school maps.`, `O čtení se model opírá až od roku ${P.literacyFrom}, z té doby jsou první datované školní mapy.`)
    : data.partial && role === 'commoner' && !connected
      ? text(`For ordinary people of a remote region the model waits until ${most}% of the country had been to school and there were ${P.radioPerHundred} radio receivers per 100 people.`,
        `U obyčejných lidí v odlehlé oblasti model čeká, až školou projde ${most} % obyvatel země a na 100 lidí připadne ${P.radioPerHundred} rozhlasových přijímačů.`)
      : text(`For this role the model waits until ${some}% had been to school${radio ? ` or there were ${P.radioPerHundred} radio receivers per 100 people` : ''}.`,
        `U této role model čeká, až školou projde ${some} %${radio ? ` nebo na 100 lidí připadne ${P.radioPerHundred} rozhlasových přijímačů` : ''}.`)
  // Where the figures stopped decades ago, nobody knows how far schooling had come since.
  return { support: !early && row.asOf && year - row.asOf >= 20 ? 'missing' : 'modelled', refs: figureRefs(model, zone, row), reason: text(`${had.en} ${rule.en}`, `${had.cs} ${rule.cs}`) }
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

function explain(model:KnowledgeModel, zone:Zone, target:Region, year:number, steps:SchoolStep[], channel?:Channel) {
  if (target.id === 'horizon-antarctica') return {
    reason: year >= 1972
      ? text('An example of a possible source is the polar ice cap in the Apollo 17 photograph. Its publication does not establish who saw it.',
        'Příkladem je polární led na fotografii z Apolla 17. Z jejího zveřejnění nevíme, kdo ji viděl.')
      : text('Reports of southern expeditions could suggest an Antarctic landmass. Its full outline here is modern.',
        'Zprávy z jižních výprav mohly naznačovat existenci antarktické pevniny. Zdejší úplný obrys je dnešní.'),
    refs: ['mh-antarctica', ...(year >= 1972 ? ['mh-photo'] : [])],
  }
  if (target.id === 'horizon-europe' && intersects(zone,['southeast-australia','northern-australia']) && year >= 1872 && year < 1900) return {
    reason: text('Ships carried letters. From 1872 a telegraph connection via Java sped up news from Europe, with unequal access to it.',
      'Lodě přivážely dopisy. Od roku 1872 telegraf přes Jávu urychlil přenos evropských zpráv, k nimž neměl každý stejný přístup.'),
    refs: ['mh-australia'],
  }
  if (zone.areaIds.includes('british-isles') && target.id === 'horizon-north-america' && year >= 1866 && year < 1900) return {
    reason: text('The transatlantic cable of 1866 could speed up reports from North America. This only models possible reception.',
      'Transatlantický kabel z roku 1866 mohl urychlit přenos zpráv ze Severní Ameriky. Příjem zpráv zde pouze odhadujeme.'),
    refs: ['mh-cable'],
  }
  if (channel && !steps.some(s => s.from <= year)) return {
    reason: text('A possible source is “' + channel.name.en + '”. A report about one place might also mention the wider region.',
      'Možná cesta přenosu je „' + channel.name.cs + '“. Zpráva o jednom místě mohla zmínit i širší oblast.'),
    refs: channel.refs,
  }
  return schoolReason(model, zone, year, steps)
}

export function modernHorizon(zone:Zone, year:number, role:RoleId, access:AccessScenario, channels: Channel[] = [], model: KnowledgeModel = MODEL): ModernHorizon | null {
  if (year < 1801 || year > MAX_YEAR || year < zone.from || year > zone.to || access === 'restricted') return null
  const { summary, refs: contextRefs } = context(year)
  const refs = [...contextRefs, 'mh-attainment']
  const areas: ModernHorizon['areas'] = []
  for (const target of definitions) {
    const {possible,probable,steps} = windowFor(model,zone,target,role,access === 'connected')
    // Channels are already filtered by the caller for place, society and year. A dated report can add its own target, never a further relay or a
    // stronger tier. When its evidence ends, the knowledge model keeps it as living memory (knowledge/memory.ts).
    const publication = channels.find(c=>c.targets.includes(target.id) && c.site && c.context &&
      c.from<=year && year<=c.to && (access==='connected' || !!c.roles[role]))
    const channel = channels.find(c => c.from <= year && year <= c.to && (access === 'connected' || !!c.roles[role]) &&
      c.targets.some(id => regionByArea.get(id) === target))
    if ((possible == null || year < possible) && !channel && !publication) continue
    const basis = publication?.context ? {reason:publication.context,refs:publication.refs}
      : explain(model,zone,target,year,steps,channel)
    areas.push({id:target.id, tier:probable != null && year >= probable ? 'probable' : 'hypothetical', reason:basis.reason, refs:unique([...basis.refs, ...refs])})
  }
  return areas.length ? {areas, summary, refs:unique(areas.flatMap(a=>a.refs))} : null
}

// Only include the selected audience's thresholds. A caller without a role
// can inspect the union. Channel opening and closing dates are added separately.
export function modernChangeYears(zone:Zone, selected?:RoleId, access?:AccessScenario, model: KnowledgeModel = MODEL): number[] {
  if (zone.to < 1801 || access === 'restricted') return []
  const years = new Set([1947,1950,1956,1964,1972,1998,2000,2026])
  if (zone.areaIds.includes('british-isles')) years.add(1866)
  if (intersects(zone,['southeast-australia','northern-australia'])) years.add(1872)
  const scenarios = access ? [access === 'connected'] : [false,true]
  for (const target of definitions) for (const role of selected ? [selected] : roles) for (const connected of scenarios) {
    const {possible, probable} = windowFor(model,zone,target,role,connected)
    if (possible != null) years.add(possible)
    if (probable != null) years.add(probable)
  }
  return [...years].filter(y => y >= zone.from && y <= zone.to && y <= MAX_YEAR).sort((a,b)=>a-b)
}
