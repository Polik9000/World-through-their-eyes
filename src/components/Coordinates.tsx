import { useState } from 'react'
import { parsePos, type FigurePos } from '../lib/figure'
import type { T } from '../i18n'

/** Text inputs keep the minus sign available on mobile keyboards and accept a decimal comma. */
export default function Coordinates({ t, pos, onPlace }: { t:T; pos:FigurePos | null; onPlace:(p:FigurePos)=>void }) {
  const [invalid, setInvalid] = useState(false)
  const parse = (value: FormDataEntryValue | null) => {
    const decimal = String(value).trim().replace('−','-').replace(',','.')
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(decimal) ? decimal : ''
  }
  return <details className="coordinates" data-testid="coordinates">
    <summary>{t('locationTitle')}</summary>
    <p id="coord-help" className="note">{t('locationHelp')}</p>
    <form onSubmit={event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const point = parsePos(parse(fields.get('lon'))+','+parse(fields.get('lat')))
      if (point) onPlace(point)
      else setInvalid(true)
    }}>
      {(['lat','lon'] as const).map(axis => <label key={axis}>{t(axis==='lat'?'locationLat':'locationLon')}
        <input name={axis} defaultValue={pos?.[axis]} aria-invalid={invalid} aria-describedby={invalid?'coord-error':'coord-help'} />
      </label>)}
      {invalid && <span id="coord-error" role="alert">{t('locationError')}</span>}
      <button type="submit">{t('fgPlace')}</button>
    </form>
  </details>
}
