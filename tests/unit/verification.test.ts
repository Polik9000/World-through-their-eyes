import { describe, expect, it } from 'vitest'
import readme from '../../README.md?raw'
import { counts, items } from '../../data/research/queue.json'
// @ts-expect-error plain ESM script modules
import { loadRaw, normalise } from '../../scripts/lib/data.mjs'
// @ts-expect-error plain ESM script modules
import { validateAtlas } from '../../scripts/lib/checks.mjs'
import { buildIndex, resolveKnowledge } from '../../src/lib/resolve'

const prod = () => normalise(loadRaw())
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const errs = (d: unknown) => (validateAtlas(d) as { errors: string[] }).errors
const withClaim = (mut: (c: any) => void) => { const d = clone(prod()); mut(d.claims[0]); return errs(d).join('\n') }

describe('claim-level verification rules', () => {
  it('keeps the public count of outstanding passage checks in sync with the research queue', () => {
    const pending = prod().claims.filter((c: any) => !['passage_supports', 'expert_reviewed'].includes(c.verification.level))
    expect(counts.queued).toBe(pending.length)
    expect(items.map(i => i.claimId).sort()).toEqual(pending.map((c: any) => c.id).sort())
    expect(readme).toContain(`${counts.queued} claims still await passage-level verification`)
  })
  it('derives the documented range and review counts from the live corpus', () => {
    const { claims, sources, features } = prod()
    const years = claims.map((c: any) => c.firstDocumentedYear)
    expect(readme).toContain(`${-Math.min(...years)} BCE to ${Math.max(...years)} CE`)
    expect(readme).toContain(`| Geographical features | ${features.length} |`)
    expect(readme).toContain(`| Atlas sources | ${sources.length} |`)
    expect(readme).toContain(`| Passage checked with AI assistance | ${claims.filter((c: any) => c.verification.level === 'passage_supports' && c.verification.checkedBy === 'ai_assistant').length} |`)
    expect(readme).toContain(`${sources.filter((s: any) => s.verification === 'unreviewed').length} are unreviewed`)
  })
  it('requires a retrievable edition and an actual check at locator level too', () => {
    const d = prod()
    const source = d.sources.find((s: any) => s.id === 'tuki-1793')
    delete source.url
    source.access.urls = []
    const claim = d.claims.find((c: any) => c.id === 'tuki-chart-north-island-1793')
    claim.verification.checks.locator = 'partial'
    const errors = errs(d).join('\n')
    expect(errors).toContain('source_located" requires a url')
    expect(errors).toContain('locator_confirmed requires checks.locator = confirmed')
  })
  it('requires an edition, a real locator check and an explicit result for every dimension', () => {
    const d = prod()
    const v = d.claims.find((c: any) => c.id === 'abbasid-muscat-851').verification
    delete v.edition
    delete v.checks
    const errors = errs(d).join('\n')
    expect(errors).toContain('requires the edition')
    expect(errors).toContain('checks.locator = confirmed')
    expect(errors).toContain('checks.passageSupportsClaim = confirmed')
    for (const key of ['date', 'place', 'perspective', 'classification']) expect(errors).toContain(`supported ${key} check`)
  })
  it('rejects unsupported dates, plotted negative identifications and unexplained uncertainty', () => {
    const d = prod()
    const v = d.claims.find((c: any) => c.id === 'abbasid-muscat-851').verification
    Object.assign(v.checks, { date: 'unchecked', place: 'not_supported', perspective: 'partial' })
    v.uncertainty = ' '
    const errors = errs(d).join('\n')
    expect(errors).toContain('supported date check')
    expect(errors).toContain('supported place check')
    expect(errors).toContain('explain incomplete checks')
  })
  it('requires the actual intermediary when the original has no edition check', () => {
    const d = prod()
    const c = d.claims.find((c: any) => c.id === 'song-maritime-china-quilon-reliable-1178')
    expect(c.sourceIds).toContain('hirth-rockhill-intro')
    c.citations = c.citations.filter((ct: any) => ct.sourceId === 'lingwai-daida')
    expect(c.citations).toHaveLength(1)
    expect(errs(d).join('\n')).toContain('needs a located witness')
  })
  it('defaults a claim without a verification record to unreviewed', () => {
    const raw = loadRaw(); const { verification: _v, ...bare } = raw.claims.find((c: any) => !c.verification) ?? raw.claims[0]
    expect(normalise({ ...raw, claims: [bare] }).claims[0].verification.level).toBe('unreviewed')
  })
  it('rejects expert_reviewed without a named qualified expert', () => {
    expect(withClaim((c) => { c.verification = { level: 'expert_reviewed', checkedBy: 'ai_assistant', checkedOn: '2026-01-01', url: 'https://x.org' } })).toMatch(/expert_reviewed requires/)
  })
  it('rejects the legacy reviewStatus "expert_reviewed" when verification disagrees', () => { expect(withClaim((c) => { c.reviewStatus = 'expert_reviewed' })).toMatch(/conflicts with verification/) })
  it('rejects passage_supports without a url, date or passage note', () => {
    const m = withClaim((c) => { c.verification = { level: 'passage_supports', checkedBy: 'ai_assistant' } })
    expect(m).toMatch(/requires checkedOn/); expect(m).toMatch(/url of the edition/); expect(m).toMatch(/passageNote/)
  })
  it('rejects passage_supports when the passage check is only partial', () => {
    expect(withClaim((c) => { c.verification = { level: 'passage_supports', checkedBy: 'ai_assistant', checkedOn: '2026-01-01', url: 'https://x.org', passageNote: 'x', checks: { passageSupportsClaim: 'partial' } } })).toMatch(/passageSupportsClaim = confirmed/)
  })
  it('no production claim is expert reviewed, and every checked claim names its checker and edition', () => {
    for (const c of prod().claims) {
      expect(c.verification.level).not.toBe('expert_reviewed')
      if (c.verification.level === 'passage_supports') { expect(c.verification.checkedBy).toBe('ai_assistant'); expect(c.verification.url).toMatch(/^https?:\/\//); expect(c.verification.passageNote.length).toBeGreaterThan(20) }
    }
  })
  it('never fabricates a quotation field for AI-checked claims', () => {
    for (const c of prod().claims) if (c.verification.level === 'passage_supports') for (const ct of c.citations) expect(ct.quote).toBeUndefined()
  })
})

describe('temporal rules in the validator', () => {
  it('rejects latestPossibleYear after the documented start', () => { expect(withClaim((c) => { c.latestPossibleYear = c.firstDocumentedYear + 5 })).toMatch(/latestPossibleYear/) })
  it('rejects retrospective claims without a later evidenceYear', () => { expect(withClaim((c) => { c.retrospective = true })).toMatch(/retrospective/) })
  it('rejects an evidenceYear that differs without the retrospective flag', () => { expect(withClaim((c) => { c.evidenceYear = c.firstDocumentedYear + 50 })).toMatch(/not marked retrospective/) })
  it('rejects knowledge_lost without justification', () => { expect(withClaim((c) => { c.validUntilYear = c.firstDocumentedYear + 10; c.endKind = 'knowledge_lost'; c.interpretationNotes = null })).toMatch(/never invent/) })
  it('rejects attested_period without lastAttestedYear', () => { expect(withClaim((c) => { c.persistence = 'attested_period' })).toMatch(/lastAttestedYear/) })
})

describe('geometry honesty', () => {
  it('requires source and method for inline geometry', () => {
    const d = clone(prod()); const f = d.features.find((x: any) => x.id === 'anatolia'); delete f.geometryMethod
    expect(errs(d).join('\n')).toMatch(/geometrySource and geometryMethod/)
  })
  it('Anatolia is an approximate region, not the outline of modern Türkiye', () => {
    const f = prod().features.find((x: any) => x.id === 'anatolia'); expect(f.geometryQuality).toBe('approximate_region'); expect(f.geometry.type).toBe('inline')
  })
  it('a visit to one port is not drawn as a whole country (Brazil, Mexico replaced by points)', () => {
    const ids = prod().features.map((f: any) => f.id); expect(ids).not.toContain('brazil'); expect(ids).not.toContain('mexico'); expect(ids).toContain('cabral-landfall')
  })
  it('disputed locations are flagged', () => { const F = prod().features; for (const id of ['thule', 'cattigara']) expect(F.find((f: any) => f.id === id).disputed).toBe(true) })
  it('every feature has a geometry quality unless unlocated', () => { for (const f of prod().features) if (f.geometry.type !== 'unlocated') expect(f.geometryQuality).toBeTruthy() })
})

describe('individual perspective: Herodotus', () => {
  const d = prod(), idx = buildIndex(d)
  it('separates his own visits from reports and from admitted ignorance', () => {
    const r = resolveKnowledge(idx, 'herodotus', -430)
    expect(r.features.get('tyre')?.primary.attribution).toBe('personally_experienced')
    expect(r.features.get('meroe')?.cls).toBe('indirect')
    expect(r.features.get('scandinavia')?.cls).toBe('documented_unknown')
    expect(r.features.get('scandinavia')?.primary.attribution).toBe('personally_documented')
  })
  it('does not give him the Greek world’s knowledge unless community background is requested', () => {
    const own = resolveKnowledge(idx, 'herodotus', -430), withC = resolveKnowledge(idx, 'herodotus', -430, { includeCommunity: true })
    expect(own.features.has('iberia')).toBe(false)
    expect(withC.features.get('iberia')?.primary.attribution).toBe('community_accessible')
  })
  it('all Herodotus claims were checked against the passage', () => { for (const c of d.claims.filter((x: any) => x.perspectiveId === 'herodotus')) expect(c.verification.level).toBe('passage_supports') })
})
