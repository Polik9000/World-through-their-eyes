#!/usr/bin/env node
// Probes the public endpoints of candidate research sources and writes data/research/source-availability.json.
// Run before building or trusting an importer: availability, rate limits and terms change.
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from '../lib/data.mjs'

const UA = 'world-through-their-eyes-research/0.1 (open dataset verification; non-commercial)'
const probes = [
  { id: 'pleiades', url: 'https://pleiades.stoa.org/places/423025/json', want: 'json', note: 'Per-place JSON; bulk dumps at atlantides.org/downloads/pleiades/' },
  { id: 'perseus-cts', url: 'https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0016/tlg001/__cts__.xml', want: 'xml', note: 'TEI/CTS texts in GitHub repos canonical-greekLit / canonical-latinLit' },
  { id: 'perseus-reader', url: 'http://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0126:book=2:chapter=44', want: 'html', note: 'Legacy hopper reader (HTML)' },
  { id: 'whg', url: 'https://whgazetteer.org/api/place/?q=Ephesus', want: 'json', note: 'World Historical Gazetteer API' },
  { id: 'internet-archive-search', url: 'https://archive.org/advancedsearch.php?q=title%3Ageography+AND+creator%3Astrabo&fl%5B%5D=identifier&rows=2&output=json', want: 'json', note: 'Search API; item metadata at /metadata/<id>' },
  { id: 'gutendex', url: 'https://gutendex.com/books/?search=herodotus', want: 'json', note: 'Unofficial JSON mirror of Project Gutenberg catalogue' },
  { id: 'gutenberg', url: 'https://www.gutenberg.org/ebooks/search/?query=herodotus', want: 'html', note: 'Official catalogue; robots.txt restricts bulk crawling — use the offline catalogue feed' },
  { id: 'ctext-api', url: 'https://api.ctext.org/gettext?urn=ctp:analects/xue-er', want: 'json', note: 'Chinese Text Project API; daily request limit without a subscription' },
  { id: 'wikisource', url: 'https://en.wikisource.org/w/api.php?action=query&list=search&srsearch=Periplus&format=json', want: 'json', note: 'MediaWiki API; requires descriptive User-Agent' },
  { id: 'commons', url: 'https://commons.wikimedia.org/w/api.php?action=query&titles=File:Hereford-Karte.jpg&prop=imageinfo&iiprop=extmetadata%7Curl&format=json', want: 'json', note: 'Licence metadata per file via extmetadata' },
  { id: 'loc', url: 'https://www.loc.gov/maps/?q=ptolemy&fo=json&c=2', want: 'json', note: 'loc.gov JSON API; rights statements per item' },
  { id: 'gallica-sru', url: 'https://gallica.bnf.fr/SRU?operation=searchRetrieve&version=1.2&query=%28gallica%20all%20%22mappemonde%22%29&maximumRecords=1', want: 'xml', note: 'Gallica SRU search; reuse conditions per document' },
  { id: 'david-rumsey', url: 'https://www.davidrumsey.com/', want: 'html', note: 'No public API; image licence CC BY-NC-SA — not importable' },
]
const out = []
for (const p of probes) {
  const rec = { id: p.id, url: p.url, note: p.note, checkedOn: new Date().toISOString().slice(0, 10) }
  try {
    const r = await fetch(p.url, { headers: { 'User-Agent': UA, Accept: '*/*' }, redirect: 'follow', signal: AbortSignal.timeout(30000) })
    const body = await r.text()
    rec.http = r.status; rec.contentType = r.headers.get('content-type'); rec.bytes = body.length
    rec.parsed = p.want === 'json' ? (() => { try { JSON.parse(body); return true } catch { return false } })() : p.want === 'xml' ? body.trimStart().startsWith('<') : body.length > 200
    rec.status = r.ok && rec.parsed ? 'reachable' : 'unusable'
  } catch (e) { rec.status = 'error'; rec.error = String(e.message || e) }
  out.push(rec); console.log(p.id.padEnd(26), rec.status.padEnd(10), rec.http ?? '', rec.contentType ?? rec.error ?? '')
  await new Promise((r) => setTimeout(r, 800))
}
fs.mkdirSync(path.join(ROOT, 'data', 'research'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'data', 'research', 'source-availability.json'), JSON.stringify({ tool: 'scripts/research/probe-sources.mjs', results: out }, null, 1))
