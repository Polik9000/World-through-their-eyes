import { useEffect, useRef, useState } from 'react'
import type { Atlas, Story } from '../lib/types'
import { loadStories } from '../lib/data'
import { clsKey } from '../lib/messages'
import type { Key, T } from '../i18n'

/** Story menu (storyId null) or the docked step card. Steps only point at existing atlas data; the claims shown are read from the atlas. */
export default function StoryPanel({ t, atlas, storyId, step, onOpen, onStep, onClose }: {
  t: T; atlas: Atlas; storyId: string | null; step: number; onOpen: (id: string) => void; onStep: (story: Story, n: number) => void; onClose: () => void
}) {
  const [stories, setStories] = useState<Story[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { loadStories().then(setStories).catch((e) => setErr(String(e))) }, [])
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button')?.focus() }, [storyId])
  const story = stories?.find((s) => s.id === storyId)
  if (!storyId) {
    return (
      <div className="modal" role="dialog" aria-modal="true" aria-label={t('stTitle')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }} ref={ref}>
        <div className="modal-body">
          <header><h2>{t('stTitle')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header>
          <p className="note">{t('stIntro')}</p>
          {err && <p role="alert">{err}</p>}
          <ul className="story-list">{(atlas.storyIndex ?? []).map((s) => (
            <li key={s.id}><button className="story-open" onClick={() => onOpen(s.id)} data-story={s.id}><b>{s.title}</b><span>{s.summary}</span><small>{s.steps} {t('stSteps')}</small></button></li>))}</ul>
        </div>
      </div>
    )
  }
  if (!story) return <aside className="story-card" aria-live="polite"><p className="note">{t('loading')}</p></aside>
  const n = Math.max(0, Math.min(story.steps.length - 1, step)), st = story.steps[n]
  const claims = (st.claimIds ?? []).map((id) => atlas.claims.find((c) => c.id === id)).filter(Boolean) as Atlas['claims']
  return (
    <aside className="story-card" role="region" aria-label={story.title} data-testid="story-card" ref={ref} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <header><span className="note">{story.title} · {t('stStep').replace('{n}', String(n + 1)).replace('{m}', String(story.steps.length))}</span><button className="close" onClick={onClose} aria-label={t('stExit')}>✕</button></header>
      <h3>{st.title}</h3>
      <p>{st.text}</p>
      {st.caution && <p className="note caution" data-testid="story-caution">⚠ {st.caution}</p>}
      {claims.map((c) => (
        <div key={c.id} className="story-claim">
          <p><span className={`badge kt ${c.knowledgeType}`}>{t(clsKey(c.knowledgeType))}</span> <span className="badge">{t(`conf_${c.confidence}` as Key)}</span> {c.description}</p>
          <ul className="srcs">{c.citations.map((ct, i) => { const s = atlas.sources.find((x) => x.id === ct.sourceId); return <li key={i} className="src"><span className="src-main">{s ? <cite>{s.title.split('(')[0].slice(0, 80)}</cite> : ct.sourceId} — {ct.locator}</span>{s && <span className={`badge ver ${c.verification.level === 'passage_supports' ? 'passage_supports' : s.verification}`}>{t(`ver_${s.verification}` as Key)}</span>}</li> })}</ul>
        </div>))}
      <nav className="story-nav"><button onClick={onClose}>{t('p6OpenAtlas')} ↗</button>
        <button onClick={() => onStep(story, n - 1)} disabled={n === 0} data-testid="story-prev">{t('stPrev')}</button>
        <button onClick={() => onStep(story, n + 1)} disabled={n === story.steps.length - 1} data-testid="story-next">{t('stNext')}</button>
      </nav>
    </aside>
  )
}
