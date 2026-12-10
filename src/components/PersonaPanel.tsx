import { useEffect, useMemo, useRef } from 'react'
import type { Atlas } from '../lib/types'
import { buildIndex } from '../lib/resolve'
import { buildPersona, comparePersonas, PERSONA_CATEGORIES, type PersonaQuery, type PersonaResult } from '../lib/persona'
import { decodePersona, encodePersona } from '../lib/urlstate'
import { formatYear, isValidYear } from '../lib/years'
import type { Key, T } from '../i18n'

function Card({ t, atlas, q, label, onChange }: { t: T; atlas: Atlas; q: PersonaQuery; label: string; onChange: (q: PersonaQuery) => void }) {
  const index = useMemo(() => buildIndex(atlas), [atlas])
  const r = useMemo(() => buildPersona(index, q), [index, q])
  const persp = atlas.perspectives.filter((p) => p.type !== 'aggregate')
  const p = atlas.perspectives.find((x) => x.id === q.perspectiveId)
  return (
    <section className="persona-card" aria-label={label} data-testid="persona-card">
      <h3>{label}</h3>
      <div className="toolbar">
        <label>{t('peWho')} <select value={q.perspectiveId} onChange={(e) => onChange({ ...q, perspectiveId: e.target.value })}>{persp.map((x) => <option key={x.id} value={x.id}>{x.shortName}</option>)}</select></label>
        <label>{t('peYear')} <input type="number" value={q.year} onChange={(e) => { const y = parseInt(e.target.value, 10); if (isValidYear(y)) onChange({ ...q, year: y }) }} /></label>
        {p?.type === 'individual' && <label><input type="checkbox" checked={q.includeCommunity} onChange={(e) => onChange({ ...q, includeCommunity: e.target.checked })} /> {t('peCommunity')}</label>}
        <label>{t('peHome')} <select value={q.homeFeatureId ?? ''} onChange={(e) => onChange({ ...q, homeFeatureId: e.target.value || null })}><option value="">—</option>{atlas.features.filter((f) => f.kind !== 'mythical').map((f) => <option key={f.id} value={f.id}>{f.modernName}</option>)}</select></label>
      </div>
      {!r.available ? (
        <p className="unavailable" role="status" data-testid="persona-unavailable"><b>{t('peUnavailable')}</b> {r.detail}</p>
      ) : (
        <>
          <p className="note">{t('peTotal').replace('{n}', String(r.total)).replace('{y}', formatYear(q.year))}</p>
          {q.homeFeatureId && <p data-testid="persona-home">{r.home ? t('peHomeKnown').replace('{name}', r.home.name).replace('{cls}', r.home.cls) : t('peHomeUnknown').replace('{name}', atlas.features.find((f) => f.id === q.homeFeatureId)?.modernName ?? '')}</p>}
          <div className="persona-cats">{PERSONA_CATEGORIES.map((cat) => { const c = r.categories.find((x) => x.category === cat)!; return (
            <div key={cat} className={`persona-cat cat-${cat}${c.available ? '' : ' empty'}`} data-cat={cat}>
              <h4><span className="pcat-mark" aria-hidden="true" />{t(`peCat_${cat}` as Key)} <small>({c.items.length})</small></h4>
              <p className="note">{t(`peCatHint_${cat}` as Key)}</p>
              {c.available ? <ul>{c.items.map((i) => <li key={i.featureId}>{i.name} <small>· {i.cls} · {i.citationCount} {t('peCitations')} · <span className={`vbadge v-${i.verification}`}>{i.verification === 'unreviewed' ? t('peUnreviewed') : i.verification === 'expert_reviewed' ? t('peExpert') : t('peAiChecked')}</span></small></li>)}</ul> : <p className="unavailable">{t('peUnavailable')}: {t('peNoneInCat')}</p>}
            </div>) })}</div>
        </>
      )}
    </section>
  )
}

export default function PersonaPanel({ t, atlas, persona, personaB, onChange, onClose, onScenarios }: { t: T; atlas: Atlas; persona: string; personaB: string | null; onChange: (a: string, b: string | null) => void; onClose: () => void; onScenarios?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button')?.focus() }, [])
  const qa = decodePersona(persona) ?? { perspectiveId: 'medieval-peasants', year: 1250, includeCommunity: false, homeFeatureId: null }
  const qb = decodePersona(personaB)
  const index = useMemo(() => buildIndex(atlas), [atlas])
  const cmp = useMemo(() => (qb ? comparePersonas(buildPersona(index, qa), buildPersona(index, qb)) : null), [index, persona, personaB])
  const nm = (id: string) => atlas.features.find((f) => f.id === id)?.modernName ?? id
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t('peTitle')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }} ref={ref}>
      <div className="modal-body wide">
        <header><h2>{t('peTitle')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header>
        <p className="note">{t('peIntro')}</p>
        {onScenarios && <p><button onClick={onScenarios} data-testid="persona-to-scenarios">{t('scButton')} →</button></p>}
        <div className={`persona-grid${qb ? ' two' : ''}`}>
          <Card t={t} atlas={atlas} q={qa} label={t('peA')} onChange={(q) => onChange(encodePersona(q), personaB)} />
          {qb && <Card t={t} atlas={atlas} q={qb} label={t('peB')} onChange={(q) => onChange(persona, encodePersona(q))} />}
        </div>
        {!qb ? <p><button onClick={() => onChange(persona, encodePersona({ ...qa, perspectiveId: atlas.perspectives.find((p) => p.type !== 'aggregate' && p.id !== qa.perspectiveId)!.id }))} data-testid="persona-add-b">{t('peCompare')}</button></p>
          : <>
            <p><button onClick={() => onChange(persona, null)}>{t('peStopCompare')}</button></p>
            {cmp && !cmp.comparable && <div className="persona-cmp" data-testid="persona-cmp-unavailable"><h3>{t('peDiff')}</h3><p role="status"><b>{t('peNotComparable')}</b> {cmp.reason}</p></div>}
            {cmp && cmp.comparable && <div className="persona-cmp" data-testid="persona-cmp"><h3>{t('peDiff')}</h3>
              <p><b>{t('peShared')}:</b> {cmp.shared.map(nm).join(', ') || '—'}</p>
              <p><b>{t('peOnlyA')}:</b> {cmp.onlyA.map(nm).join(', ') || '—'}</p>
              <p><b>{t('peOnlyB')}:</b> {cmp.onlyB.map(nm).join(', ') || '—'}</p>
              <p><b>{t('peDiffCat')}:</b> {cmp.differentCategory.map(nm).join(', ') || '—'}</p></div>}
          </>}
        <p className="note">{t('peLimits')}</p>
      </div>
    </div>
  )
}
export type { PersonaResult }
