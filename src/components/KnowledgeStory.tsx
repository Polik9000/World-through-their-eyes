import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Key, Lang, T } from '../i18n'
import type { Atlas } from '../lib/types'
import type { LocalCtx, Observer } from '../lib/local'
import { areaFeatureId } from '../lib/local'
import { txt, type Land } from '../lib/settlement'
import { formatYear } from '../lib/years'
import { aroundOf, lensOf, lifeOf, whyAbsent, type Fact, type Search, type Value } from '../lib/knowledge/explain'

export interface StoryProps {
  t: T; lang: Lang; ctx: LocalCtx; land: Land; atlas: Atlas; names: Map<string, string>
  observer: Observer; featureId: string
  /** The society chosen by hand among several at the same place. */
  pick: string | null
  /** While the timeline plays, the year changes too often for a search through other years. */
  playing: boolean
}

/** Runs a search in short slices, once the reader has stopped moving the figure or the timeline. */
function useSearch<R>(start: () => Search<R>, paused: boolean): R | null {
  const [found, setFound] = useState<{ start: unknown; value: R } | null>(null)
  useEffect(() => {
    if (paused) return
    const search = start()
    let timer = window.setTimeout(function slice() {
      for (const until = performance.now() + 8; performance.now() < until;) {
        const step = search.next()
        if (step.done) { setFound({ start, value: step.value }); return }
      }
      timer = window.setTimeout(slice)
    }, 150)
    return () => window.clearTimeout(timer)
  }, [start, paused])
  return found?.start === start ? found.value : null
}

/** A line of the explanation in the language of the page. */
export function sentence({ key, text, values }: Fact, { t, lang, names }: Pick<StoryProps, 't' | 'lang' | 'names'>): string {
  if (!key) return text ? txt(text, lang) : ''
  const show = (v: Value) => typeof v === 'number' ? formatYear(v) : typeof v === 'string' ? v
    : 'path' in v ? v.path.map(a => names.get(areaFeatureId(a)) ?? a).join(' → ')
    : 'features' in v ? v.features.map(id => names.get(id) ?? id).join(', ')
    : 'roles' in v ? v.roles.map(r => `${t(`fgRole_${r.role}`)} (${t(`strength_${r.tier}`)})`).join(', ')
    : txt(v, lang)
  // Czech years end in a full stop of their own.
  return Object.entries(values ?? {}).reduce((s, [k, v]) => s.replace(`{${k}}`, () => show(v)), t(key)).replace(/\.\.(?=\s|$)/g, '.')
}

function Story({ title, facts, refs, open, props }: { title: Key; facts: Fact[]; refs: string[]; open: boolean; props: StoryProps }) {
  const { t, ctx, atlas } = props, groups: Fact[][] = []
  for (const f of facts) { const last = groups[groups.length - 1]; if (last?.[0].label === f.label) last.push(f); else groups.push([f]) }
  const sources = [...new Set([...refs, ...facts.flatMap(f => f.refs)])].flatMap(id => {
    const ref = ctx.S.bibliography[id] ?? atlas.sources.find(s => s.id === id)
    return ref ? [{ id, title: ref.title, url: ref.url }] : []
  })
  return <>
    {groups.length > 0 && <section className="story" data-testid="knowledge-story">
      <h3>{t(title)}</h3>
      <dl>{groups.map((g, i) => <div key={i}>
        <dt>{t(g[0].label)}</dt>
        {g.map((f, j) => <dd key={j} data-fact={f.key ?? 'text'} data-support={f.support}>{sentence(f, props)}{f.support && <> <small>{t(`fact_${f.support}`)}</small></>}</dd>)}
      </div>)}</dl>
    </section>}
    {sources.length > 0 && <details open={open} data-testid="evidence-links"><summary>{t('originSource')}</summary>
      <p className="note">{t('cModelLimit')}</p>
      <ul>{sources.map(s => <li key={s.id}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : <cite>{s.title}</cite>}</li>)}</ul>
    </details>}
  </>
}

/** Where a modelled estimate comes from, what keeps it, who else had it here and for how long. `said` is a sentence the page already shows. */
export function KnowledgeStory({ refs, open, said, ...props }: StoryProps & { refs: string[]; open: boolean; said?: string }) {
  const { ctx, land, observer, featureId, pick, playing } = props
  const facts = useMemo(() => lifeOf(ctx, observer, featureId), [ctx, observer, featureId])
  const around = useSearch(useCallback(() => aroundOf(lensOf(ctx, land, observer, pick), observer, featureId), [ctx, land, observer, pick, featureId]), playing)
  return <Story title="lifeTitle" facts={[...facts.filter(f => !said || f.text?.en !== said), ...(around ?? [])]} refs={[...refs, ...facts.flatMap(f => f.refs)]} open={open} props={props} />
}

/** Why a place is missing: what ended, who else had it and which way was closed. */
export function KnowledgeGap(props: StoryProps) {
  const { ctx, land, observer, featureId, pick, playing } = props
  const facts = useSearch(useCallback(() => whyAbsent(lensOf(ctx, land, observer, pick), observer, featureId), [ctx, land, observer, pick, featureId]), playing)
  return facts && <Story title="gapTitle" facts={facts} refs={[]} open={false} props={props} />
}
