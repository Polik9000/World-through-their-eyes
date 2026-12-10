import type { HistoricalGeometry } from '../lib/types'

/**
 * A cosmological concept drawn in its OWN coordinate space (concentric layers in a 200×200 box). It has no latitude or
 * longitude and is never placed on the Earth map. Ring sizes carry no distance information.
 */
export default function CosmologyDiagram({ d, title }: { d: NonNullable<HistoricalGeometry['diagram']>; title: string }) {
  const n = d.layers.length, step = 80 / n
  return (
    <figure className="cosmo" data-testid="cosmology-diagram">
      <svg viewBox="0 0 200 200" role="img" aria-label={`${title}. Schematic diagram, not a map.`} width="180" height="180">
        {d.layers.map((l, i) => {
          const r = 96 - i * step
          return <circle key={l.label} cx="100" cy="100" r={r} fill={i === 0 ? 'none' : 'currentColor'} fillOpacity={i === 0 ? 0 : 0.08} stroke="currentColor" strokeWidth={i === 0 ? 5 : 1.5} strokeDasharray={i === 0 ? '4 3' : undefined} />
        })}
        {d.layers.map((l, i) => l.divisions && <g key={`d${i}`}>
          <line x1="100" y1={100 - (96 - i * step - step)} x2="100" y2={100 + (96 - i * step - step)} stroke="currentColor" strokeWidth="1" />
          <text x="100" y="92" textAnchor="middle" fontSize="9" fill="currentColor">{l.divisions[0]}</text>
          <text x="100" y="116" textAnchor="middle" fontSize="9" fill="currentColor">{l.divisions[1] ?? ''}</text>
        </g>)}
      </svg>
      <figcaption>
        <ul>{d.layers.map((l) => <li key={l.label}><b>{l.label}</b>{l.note ? <> — {l.note}</> : null}</li>)}</ul>
        <small>Diagram only: not a map and not placed on the Earth.</small>
      </figcaption>
    </figure>
  )
}
