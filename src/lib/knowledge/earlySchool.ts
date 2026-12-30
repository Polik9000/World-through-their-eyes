import { nationalBands } from "./spatial"
import gates from '../../../data/knowledge/global-school.json'
import type { KnowledgeModel } from './model'
import type { RoleId } from '../roles'

// Editorial bands derived from OECD How Was Life? (2014), table 5.5,
// p.96. For the selected benchmarks, first year at or above 1, 2 and
// 4 mean years of education. Null = threshold not reached in this sample.
// No estimates of the proportion attending, literacy or map use.
export const benchmarks = [1870,1900,1920,1940]
const bands: Record<string, (number|null)[]> = {
  USA:[1870,1870,1870], CAN:[1870,1870,1870], AUS:[1870,1870,1900],
  JPN:[1870,1900,1940], CHN:[1870,null,null], MEX:[1900,null,null],
  BRA:[1920,null,null], EGY:[1940,null,null],
}
export function schoolProxy(model:KnowledgeModel, area:string, role:RoleId, year:number, connected:boolean) {
  const data = model.access[area]
  if (!data || data.partial || !data.countries.length || year < (data.from ?? 1870) || year >= 1950) return null
  const band = connected || role === 'scholar' || role === 'official' ? 0 : role === 'commoner' ? 2 : 1
  // Require support in every mapped country. No transfer from a richer neighbour.
  if (!data.countries.every(c => (bands[c]?.[band] ?? Infinity) <= year)) return null
  const n = [1,2,4][band], codes = data.countries.join('/'), date = benchmarks.filter(y=>y<=year).at(-1)
  return {refs:['kn-early-school'],reason:{
    en: codes+' ('+date+'). Mean years of education met the model’s threshold for this role ('+n+'). A school map might have shown this continent. Local attendance, language and map access are unknown.',
    cs: codes+' ('+date+'). Průměrná délka vzdělání dosáhla prahu pro tuto roli (v letech: '+n+'). Světadíl se mohl objevit na školní mapě. Místní docházku, jazyk ani přístup k mapám neznáme.'
  }}
}

// A weaker channel than direct use of a school map. A name could also
// circulate through readers. No access to specific publications is implied.
const schedules: Record<string,number[][]> = gates
export const exposureYears = (area:string, code?:string) => ((code ? nationalBands[code] : schedules[area]) ?? []).map(([y])=>y)
export function nameExposure(model:KnowledgeModel, area:string, role:RoleId, year:number, connected:boolean) {
  const data = model.access[area]
  if (!data || data.partial || !data.countries.length || year < (data.from ?? 1875) || year >= 1950) return null
  const required = connected || role === 'scholar' || role === 'official' ? 1 : role === 'commoner' ? 3 : 2
  const band = (data.statCode ? nationalBands[data.statCode] : schedules[area])?.filter(([y])=>y<=year).at(-1)?.[1] ?? 0
  if (band < required) return null
  const threshold = String([0,0.5,1,2][required])
  const end = Math.floor(year/5)*5
  const dates = data.countries.join('/')+' ('+(end-5)+', '+end+'). '
  return {refs:['kn-global-school',...(area==="central-europe" && (!data.statCode || data.statCode==="AUT")?['kn-kozenn']:[])],reason:{
    en: dates+'Estimated mean schooling (ages 15–64) reached the scenario threshold of '+threshold+' years in each country. The name might have circulated by word of mouth. Local access and ability to locate it remain unknown.',
    cs: dates+'Odhad průměrné délky vzdělání ve věku 15–64 let dosáhl ve všech zemích prahu scénáře ('+threshold.replace(".",",")+' roku). Název se mohl šířit i ústně. Místní přístup ani schopnost určit polohu neznáme.'
  }}
}
