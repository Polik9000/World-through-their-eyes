import { localInk, continentInk } from '../lib/atlasWash'
import { atlasInk } from '../lib/styles'
import { CLASS_KEYS, PALETTE, fillOpacity, type Theme } from '../lib/palette'
import type { Mode } from '../lib/urlstate'
import type { KnowledgeClass } from '../lib/types'
import type { Key, T } from '../i18n'

export function Swatch({ cls, theme }: { cls: KnowledgeClass | 'possible' | 'fog' | 'both' | 'onlyA' | 'onlyB' | 'recon'; theme: Theme }) {
  const pal = PALETTE[theme]
  const color = cls === 'fog' ? pal.land : cls === 'possible' ? pal.visited : cls === 'recon' ? pal.recon : pal[cls]
  const op = cls === 'fog' ? 1 : cls === 'possible' ? 0.25 : cls === 'recon' ? 0.4 : (['both', 'onlyA', 'onlyB'].includes(cls) ? 0.8 : fillOpacity(cls as KnowledgeClass))
  const pat = cls === 'misconception' ? 'repeating-linear-gradient(45deg,transparent 0 3px,var(--pat) 3px 4px)' : cls === 'documented_unknown' ? 'repeating-linear-gradient(45deg,transparent 0 3px,var(--pat) 3px 4px),repeating-linear-gradient(-45deg,transparent 0 3px,var(--pat) 3px 4px)'
    : cls === 'legendary' ? 'radial-gradient(var(--pat) 1.2px,transparent 1.6px) 0 0/6px 6px' : cls === 'recon' ? 'repeating-linear-gradient(45deg,transparent 0 3px,var(--pat) 3px 4px)' : 'none'
  return <span className="swatch" style={{ background: `${pat === 'none' ? '' : pat + ','}${color}`, opacity: op, borderStyle: cls === 'possible' ? 'dashed' : 'solid', borderColor: cls === 'fog' ? pal.border : color, ['--pat' as string]: pal.pattern }} aria-hidden />
}

export default function Legend({ t, theme, mode, open, onToggle, layout, estimates, simple }: { simple?: boolean; t: T; theme: Theme; mode: Mode; open: boolean; onToggle: () => void; layout: 'side' | 'overlay'; estimates?: { broad?: boolean; probable: boolean; hypothetical: boolean } }) {
  const compareOverlay = mode === 'compare' && layout === 'overlay'
  return (
    <aside className="legend" aria-label={t('legend')}>
      <button className="legend-toggle" aria-expanded={open} onClick={onToggle}>{open ? t('hideLegend') : t('legend')}</button>
      {open && (
        <div className="legend-body" tabIndex={0} role="group" aria-label={t('legend')}>
          {simple ? <>
            <ul>
              <li><span className="swatch" aria-hidden style={{background:atlasInk[theme],opacity:localInk}}/>{t('basicStrongNote')}</li>
              <li><span className="swatch" aria-hidden style={{background:atlasInk[theme],opacity:continentInk}}/>{t('basicWeakNote')}</li>
            </ul>
            <p>{t('basicEdge')}</p>
            <p>{t('basicOutline')}</p>
            <p>{t('basicSelect')}</p>
          </> : <>
          {mode === 'actual' && <p className="legend-note">{t('modeActualHint')}</p>}
          {mode === 'transmission' && (
            <ul>
              <li><span className="line solid" aria-hidden />{t('txSolid')}</li>
              <li><span className="line dashed" aria-hidden />{t('txDash')}</li>
              <li><span className="dot" aria-hidden />{t('txPoint')} · <span className="dot hollow" aria-hidden />{t('txPossible')}</li>
            </ul>
          )}
          {compareOverlay && (
            <ul>
              <li><Swatch cls="onlyA" theme={theme} />{t('onlyA')}</li><li><Swatch cls="onlyB" theme={theme} />{t('onlyB')}</li>
              <li><Swatch cls="both" theme={theme} />{t('both')}</li><li><Swatch cls="misconception" theme={theme} /><span style={{ marginLeft: 0 }}>{t('bothDiffer')}</span></li>
              <li><Swatch cls="fog" theme={theme} />{t('cls_no_evidence')}</li>
            </ul>
          )}
          {(mode === 'known' || mode === 'recon' || mode === 'transmission' || mode === 'compare') && <p className="legend-note" data-testid="coverage-legend">{t('legendCoverage')}</p>}
          {(mode === 'known' || mode === 'recon' || mode === 'transmission' || (mode === 'compare' && !compareOverlay)) && (
            <ul>
              {CLASS_KEYS.map((c) => <li key={c} title={t(`clsHint_${c}` as Key) !== `clsHint_${c}` ? t(`clsHint_${c}` as Key) : undefined}><Swatch cls={c} theme={theme} />{t(`cls_${c}` as Key)}</li>)}
              <li><Swatch cls="possible" theme={theme} />{t('cls_possible')}</li>
              <li title={t('clsHint_no_evidence')}><Swatch cls="fog" theme={theme} />{t('cls_no_evidence')}</li>
              {estimates?.broad && <li data-testid="legend-horizon"><span className="swatch" aria-hidden style={{background:PALETTE[theme].horizon}}/>{t('horizonLegend')}</li>}
              {estimates?.probable && <li data-testid="legend-probable"><Swatch cls="recon" theme={theme} />{t('legendRecon')}</li>}
              {estimates?.hypothetical && <li data-testid="legend-hypothetical"><Swatch cls="recon" theme={theme} />{t('legendReconHyp')}</li>}
              {mode === 'recon' && <li><Swatch cls="recon" theme={theme} />{t('modeReconHint')}</li>}
            </ul>
          )}
          {(estimates?.probable || estimates?.hypothetical) && <p className="legend-note" data-testid="legend-recon-note">{t('legendReconNote')}</p>}
          {mode !== 'actual' && <p className="legend-note">{t('clsHint_no_evidence')}</p>}
          {mode !== 'actual' && <p className="legend-note">{t('gqHint_approximate_region')} · {t('gqHint_modern_reference')}</p>}
          </>}
        </div>
      )}
    </aside>
  )
}
