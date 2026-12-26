#!/usr/bin/env node
// Validates the dataset and bundles it to public/data/atlas.json (consumed by the frontend).
import fs from 'node:fs'
import path from 'node:path'
import { loadRaw, normalise, ROOT } from './lib/data.mjs'
import { validateAtlas, validateSettlement } from './lib/checks.mjs'
import { horizonFeatures } from './lib/modern.mjs'
import { areaFeatures, buildSettlement, loadSettlementRaw } from './lib/settlement.mjs'
import { loadKnowledgeRaw, validateKnowledge } from './lib/knowledge.mjs'

const data = normalise(loadRaw())
const settlement = buildSettlement(loadSettlementRaw())
const land = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'land.json'), 'utf8'))
const horizons = horizonFeatures(settlement, land)
const setCheck = validateSettlement(settlement, data)
// The knowledge model is bundled with the app instead of being written to public/data. It is checked here so that a broken file stops the build.
const knowledge = validateKnowledge(loadKnowledgeRaw(), settlement, data)
const { errors, warnings } = validateAtlas(data)
errors.push(...setCheck.errors, ...knowledge.errors); warnings.push(...setCheck.warnings, ...knowledge.warnings)
warnings.forEach((w) => console.warn('warning:', w))
if (errors.length) { errors.forEach((e) => console.error('ERROR:  ', e)); console.error(`\nData build failed: ${errors.length} error(s).`); process.exit(1) }
// Settlement layer: culture zones, areas and networks. Area shapes (clipped to land) are drawn first, beneath the documented features.
data.modernGeometry = { ...data.modernGeometry, features: [...horizons, ...areaFeatures(settlement, land), ...data.modernGeometry.features] }
fs.mkdirSync(path.join(ROOT, 'public', 'data'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'settlement.json'), JSON.stringify(settlement))
const { modernGeometry, settlementRefs, journeys, worldMaps, stories, scenarios, knowledgeChains, ...atlas } = data
// Journeys are written to their own file and loaded on demand; the atlas keeps only a small index.
atlas.journeyIndex = journeys.map((j) => ({ id: j.id, perspectiveId: j.perspectiveId, title: j.title, startYear: j.startYear, endYear: j.endYear, segments: j.segments.length, stops: j.stops.length }))
atlas.worldMapIndex = worldMaps.map((w) => ({ id: w.id, mapId: w.mapId, title: w.title, annotations: w.annotations.length }))
atlas.storyIndex = stories.map((s) => ({ id: s.id, title: s.title, summary: s.summary, steps: s.steps.length }))
atlas.chainIndex = knowledgeChains.chains.map((c) => ({ id: c.id, title: c.title, stages: c.stages.length, subjectFeatureIds: c.subjectFeatureIds }))
atlas.scenarioIndex = scenarios.templates.map((t) => ({ id: t.id, title: t.title, role: t.role.label, regionFeatureId: t.region.featureId, validFrom: t.validFrom, validTo: t.validTo, items: t.items.length }))
atlas.claims = atlas.claims.map(({ _file, ...c }) => c)
atlas.meta = { schemaVersion: 2, datasetStatus: 'draft', builtFrom: 'data/*.json',
  licensing: { code: 'MIT (LICENSE)', dataset: 'CC BY 4.0 for the original historical dataset and original documentation (LICENSE-CC-BY-4.0.txt); third-party material keeps its own licence and is not relicensed — see docs/LICENSING.md', attribution: 'World Through Their Eyes contributors', datasetLicenceUrl: 'https://creativecommons.org/licenses/by/4.0/', thirdParty: [
    { what: 'Reference outlines and land', licence: 'Natural Earth, public domain' },
    { what: 'Place coordinates (where a Pleiades id is given)', licence: 'Pleiades, CC BY 3.0' },
    { what: 'Gallery map images (hot-linked, not redistributed)', licence: 'Per file on Wikimedia Commons, recorded in data/maps.json' },
    { what: 'Passages read for verification (not copied into the dataset)', licence: 'Perseus Digital Library texts, CC BY-SA; only paraphrases are stored' } ] },
  counts: { ...Object.fromEntries(Object.entries(atlas).filter(([k, v]) => Array.isArray(v) && k !== 'journeyIndex' && k !== 'worldMapIndex' && k !== 'storyIndex' && k !== 'scenarioIndex' && k !== 'chainIndex').map(([k, v]) => [k, v.length])), journeys: journeys.length, worldMaps: worldMaps.length, stories: stories.length, scenarios: scenarios.templates.length, knowledgeChains: knowledgeChains.chains.length, unsupportedScenarioRoles: scenarios.unsupportedRoles.length } }
fs.mkdirSync(path.join(ROOT, 'public', 'data'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'geometry.json'), JSON.stringify(modernGeometry))
const csPath = path.join(ROOT, 'data', 'i18n', 'cs.json')
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'cs.json'), fs.existsSync(csPath) ? JSON.stringify(JSON.parse(fs.readFileSync(csPath, 'utf8'))) : '{}')
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'journeys.json'), JSON.stringify(journeys))
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'worldmaps.json'), JSON.stringify(worldMaps))
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'stories.json'), JSON.stringify(stories))
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'scenarios.json'), JSON.stringify(scenarios))
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'knowledge_chains.json'), JSON.stringify(knowledgeChains))
const out = path.join(ROOT, 'public', 'data', 'atlas.json')
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify(atlas))
console.log(`atlas.json written (${Object.entries(atlas.meta.counts).map(([k, v]) => `${v} ${k}`).join(', ')}); ${warnings.length} warning(s)`)
