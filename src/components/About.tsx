import { useEffect, useRef } from 'react'
import type { Atlas } from '../lib/types'
import type { T } from '../i18n'

export default function About({ t, atlas, onClose }: { t: T; atlas: Atlas; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button')?.focus() }, [])
  const c = atlas.meta.counts
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t('about')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }} ref={ref}>
      <div className="modal-body">
        <header><h2>{t('about')}</h2><button className="close" onClick={onClose} aria-label={t('close')}>✕</button></header>
        <p>This atlas does not show the world as it was. It shows what people at a given time and place <em>documented</em> about the world — and how much we actually know about that.</p>
        <h3>How to read the map</h3>
        <ul>
          <li><strong>Colour and pattern</strong> show the strength and kind of documented knowledge: visited, reliable, indirect, mentioned, legendary, misconception.</li>
          <li><strong>Fog</strong> means <em>no surviving evidence in this dataset</em>. It does not mean ignorance. <strong>Dark cross-hatch</strong> means a source explicitly says the place was unknown.</li>
          <li><strong>Modern outlines</strong> (Natural Earth) are a reference layer. Ancient names rarely match modern borders; each place has interpretation notes.</li>
          <li><strong>Shape reliability</strong>: dashed outlines mark approximate regions, coastline segments and schematic circles; “modern country outline” shapes only locate a place. Each place’s panel says which kind of shape it is.</li>
          <li><strong>Verification</strong> is recorded per claim. “Passage read” means an AI assistant read the cited passage; it is not expert review. Unreviewed claims were assembled from general knowledge.</li>
          <li><strong>Reconstruction mode</strong> only shows geometry that is sourced and labelled. Nothing is invented to fill gaps.</li>
          <li><strong>Individuals</strong> are not assumed to share their community’s knowledge unless you switch on “community background”, which is tagged separately.</li>
        </ul>
        <h3>Dataset status: {atlas.meta.datasetStatus}</h3>
        <p>{t('draftBanner')} Currently {c.claims} claims, {c.features} places, {c.sources} sources, {c.perspectives} perspectives, {c.transmissions} routes, {c.events} events. Every claim carries citations with locators from the author’s knowledge; none has been reviewed by an expert. See <code>docs/HISTORICAL_METHODOLOGY.md</code> and <code>CONTRIBUTING.md</code> in the repository.</p>
        <p className="note">{t('shortcuts')}</p>
      </div>
    </div>
  )
}
