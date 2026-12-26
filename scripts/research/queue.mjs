#!/usr/bin/env node
// Builds the machine-readable research queue: every claim still awaiting passage-level support, ranked by how much a
// mistake would matter, with the best known place to read each cited source.  Output: data/research/queue.json
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, loadRaw, normalise } from '../lib/data.mjs'

const data = normalise(loadRaw())
const S = new Map(data.sources.map((s) => [s.id, s]))
const F = new Map(data.features.map((f) => [f.id, f]))
const P = new Map(data.perspectives.map((p) => [p.id, p]))

/** Where a cited work can usually be read for free. Only routes confirmed by scripts/research/probe-sources.mjs are listed as 'automatable'. */
const ROUTES = [
  { match: /^hdt$|herodotus/i, route: 'perseus_tei', urn: 'urn:cts:greekLit:tlg0016.tlg001.perseus-eng2', automatable: true },
  { match: /^pliny-nh$/, route: 'perseus_tei', urn: 'urn:cts:latinLit:phi0978.phi001.perseus-eng1', automatable: true },
  { match: /^virgil/, route: 'perseus_tei', urn: 'urn:cts:latinLit:phi0690.phi002.perseus-lat2', automatable: true },
  { match: /^(strabo|arrian|thuc|megasthenes|ptolemy-geo|periplus)$/, route: 'internet_archive_or_loeb', note: 'Search archive.org for a public-domain translation (e.g. Hamilton–Falconer Strabo, Schoff Periplus); Loeb texts are in copyright.', automatable: false },
  { match: /^(shiji|hanshu|hou-hanshu)$/, route: 'ctext', note: 'Chinese Text Project (ctext.org) has the Chinese text; locate the chapter by title. API is rate-limited.', automatable: false },
  { match: /^(columbus|cortes|caminha|polo|rubruck|carpine|diaz-da-gama|isidore|bede|adomnan|adam-bremen|landnamabok|sagas)/, route: 'gutenberg_or_archive', note: 'Search Project Gutenberg / archive.org for a public-domain edition.', automatable: false },
]
const routeFor = (id) => {
  const s = S.get(id)
  const url = s?.url ?? s?.access?.urls?.[0]
  if (url) return { route: 'source_record', url, note: 'Check the edition and locator. A link may lead to a catalogue, abstract or OCR.', automatable: false }
  const route = ROUTES.find(r => r.match.test(id))
  if (!route) return { route: 'library_or_publisher', note: 'Locate an edition in a library or with the publisher.', automatable: false }
  const { match, ...details } = route
  return details
}

const rank = { passage_supports: 3, expert_reviewed: 4, locator_confirmed: 2, source_located: 1, unreviewed: 0 }
const items = []
for (const c of data.claims) {
  const lvl = c.verification?.level ?? 'unreviewed'
  if (rank[lvl] >= 3) continue
  const f = F.get(c.featureId), reasons = []
  let score = 10
  const add = (n, why) => { score += n; reasons.push(why) }
  if (['misconception', 'legendary', 'documented_unknown'].includes(c.knowledgeType)) add(25, `interpretive classification (${c.knowledgeType}) needs a close reading`)
  if (c.retrospective) add(15, 'retrospective testimony: date and holder need checking')
  if (f?.geometryQuality === 'modern_reference' && ['visited', 'reliable'].includes(c.knowledgeType)) add(10, 'drawn with a modern country outline')
  if (f?.geometryQuality === 'schematic_circle') add(10, 'drawn as a schematic circle')
  if (c.confidence === 'secure') add(8, 'marked secure, so an error would be consequential')
  if (c.confidence === 'disputed') add(8, 'marked disputed: competing interpretations must be recorded')
  if (c.citations.every((x) => S.get(x.sourceId)?.kind === 'secondary_academic')) add(6, 'cites only secondary scholarship')
  if (P.get(c.perspectiveId)?.type === 'individual') add(8, 'individual perspective: personal knowledge claims need explicit support')
  if (lvl === 'locator_confirmed') add(-6, 'locator already confirmed')
  const cites = c.citations.map((x) => ({ sourceId: x.sourceId, locator: x.locator, sourceKind: S.get(x.sourceId)?.kind, sourceVerification: S.get(x.sourceId)?.verification, ...routeFor(x.sourceId) }))
  const open = cites.some((x) => x.automatable)
  items.push({ claimId: c.id, perspectiveId: c.perspectiveId, featureId: c.featureId, knowledgeType: c.knowledgeType, currentLevel: lvl, priority: score, readable_now: open, reasons,
    edition: c.verification.edition, verificationUrl: c.verification.url, checks: c.verification.checks,
    uncertainty: c.verification.uncertainty, latestCorrection: c.verification.corrections?.at(-1), citations: cites })
}
items.sort((a, b) => b.priority - a.priority || a.claimId.localeCompare(b.claimId))
const bySource = {}
for (const it of items) for (const ct of it.citations) bySource[ct.sourceId] = (bySource[ct.sourceId] ?? 0) + 1
const out = {
  generatedBy: 'scripts/research/queue.mjs', schema: 'research-queue/1',
  note: 'Machine-generated. A claim leaves the queue only when a verification record at level passage_supports or higher is added (see docs/SOURCE_VERIFICATION_GUIDE.md).',
  counts: { total: data.claims.length, queued: items.length, readableViaAutomatedRoute: items.filter((i) => i.readable_now).length },
  sourcesByQueuedClaims: Object.fromEntries(Object.entries(bySource).sort((a, b) => b[1] - a[1])),
  items,
}
fs.mkdirSync(path.join(ROOT, 'data', 'research'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'data', 'research', 'queue.json'), JSON.stringify(out, null, 1))
console.log(`queue: ${items.length}/${data.claims.length} claims awaiting passage-level verification (${out.counts.readableViaAutomatedRoute} readable via an automated route)`)
