// Apply the locked protocol to the saved first run, never query the engines here.
// The historical reading of the named traces, including borderline cases, is explicit below.
import { readFileSync } from 'node:fs'
import { sealed } from '../../tests/validation/sealed.mjs'
import { table } from './engines.mjs'
const data = JSON.parse(readFileSync(process.argv[2] ?? 'docs/audits/knowledge-model/sealed-first.json'))
const grades = {hypothetical:'h',probable:'p',inferred:'i',documented:'d'}
const mechanism = h => {
  if (['network','network_extended'].includes(h.ring) && h.network) return 'trade'
  if (h.ring !== 'information') return null
  const titles = (h.channels ?? []).map(c=>c.name)
  if (titles.some(t=>t.includes('Chaski messengers'))) return 'government'
  if (titles.some(t=>t.startsWith('Xuanzang,') || t.includes('printed editions'))) return 'record'
  if (titles.some(t=>t.startsWith('Mansa Musa'))) return 'encounter'
  if (titles.includes('Aden')) return 'trade'
  if (h.refs?.some(k=>['kn-schooling','kn-literacy'].includes(k))) return 'school'
  return null
}
// A1 retains the earlier Amarna correspondence, C3 describes ancestral voyages and
// Hawaiki. Neither identifies the requested connection. The classic modern calendar
// supplies generic map lag. No named local programme enters any school prediction.
function grade([id,,,,,,allowed,family], {zone,hits}) {
  if (!zone) return 'null'
  if (family==='none') return hits.length?'fail':'pass'
  if (family==='ceiling') return hits.every(h=>h.grade==='hypothetical')?'pass':'fail'
  if (!hits.length) return 'absent'
  const suitable=hits.filter(h=>allowed.includes(grades[h.grade]??'!'))
  if (!suitable.length) return 'signal'
  return suitable.some(h=>mechanism(h)===family)?'mechanism':'grade'
}
const versions=Object.keys(data)
const rows=sealed.map(q=>versions.map(v=>grade(q,data[v][q[0]])))
const count=(type,labels)=>versions.map((v,j)=>rows.filter((row,i)=>type(sealed[i][7])&&labels.includes(row[j])).length)
const positive=t=>!['none','ceiling'].includes(t)
console.log('# Locked results, first run\n\nSignal, grade and mechanism are nested highest passes. A null observer always fails. See [protocol](../../../tests/validation/PROTOCOL.md), [fixed sources](../../../tests/validation/sealed.mjs) and [raw traces](sealed-first.json). The fourth column of observations checks the shipping default separately.')
table(['Criterion',...versions],[
  ['Signal / 17',...count(positive,['signal','grade','mechanism'])],
  ['With accepted grade / 17',...count(positive,['grade','mechanism'])],
  ['Also matching mechanism / 17',...count(positive,['mechanism'])],
  ['Chronology / 5',...count(t=>t==='none',['pass'])],
  ['Audience / 2',...count(t=>t==='ceiling',['pass'])],
])
table(['Test','Mechanism',...versions],rows.map((r,i)=>[sealed[i][0],sealed[i][7],...r]))
