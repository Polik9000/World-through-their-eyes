import { useEffect, useState } from 'react'
import { analytics, choiceKey, type Consent } from '../lib/analytics'
import type { T } from '../i18n'
import { Folio } from './Folio'

export function useConsent() {
  const [status, setStatus] = useState(analytics.status)
  useEffect(() => {
    function refresh() {
      const current = analytics.status()
      if (current !== 'allow') analytics.cancel()
      setStatus(current)
    }
    const sync = (e: StorageEvent) => { if (!e.key || e.key === choiceKey) refresh() }
    refresh()
    analytics.visit()
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('focus', refresh)
      analytics.cancel()
    }
  }, [])
  function choose(choice: 'allow' | 'deny') {
    analytics.choose(choice)
    const current = analytics.status()
    setStatus(current)
    if (current === 'allow') analytics.visit()
  }
  return { status, choose }
}

type Props = { t: T; status: Consent; choose: (value: 'allow' | 'deny') => void }
function Choices({ t, status, choose }: Props) {
  if (status === 'unavailable' || status === 'blocked') return null
  return <div className="privacy-choices">
    {status !== 'deny' && <button data-testid="analytics-deny" onClick={() => choose('deny')}>
      {t(status === 'pending' ? 'privacyDeny' : 'privacyWithdraw')}
    </button>}
    {(status === 'pending' || status === 'deny') &&
      <button data-testid="analytics-allow" onClick={() => choose('allow')}>{t('privacyAllow')}</button>}
  </div>
}

export function PrivacyPrompt(props: Props & { open: () => void }) {
  const { t, open } = props
  return <section className="privacy-prompt" aria-label={t('privacyTitle')} data-testid="analytics-prompt">
    <span>{t('privacyAsk')}</span>
    <div><button className="privacy-link" onClick={open} data-testid="privacy-details"><span>{t('privacyShort')}</span>{t('privacyTitle')}</button>
      <Choices {...props}/></div>
  </section>
}

export function Privacy(props: Props & { close: () => void }) {
  const { t, status, close } = props
  return <Folio title={t('privacyTitle')} closeLabel={t('close')} onClose={close}>
    <article className="privacy-policy" data-testid="privacy-policy">
      <h3>{t('privacyStats')}</h3>
      <p>{t('privacyWhy')}</p>
      <p role="status">{t(`privacy_${status}`)}</p>
      <Choices {...props}/>
      <p>{t('privacyChange')}</p>
      <h3>{t('privacyOperator')}</h3>
      <p>Tobiáš Otta · <a href="mailto:tobiasotta09@gmail.com">tobiasotta09@gmail.com</a></p>
      <h3>{t('privacyLocal')}</h3>
      <p>{t('privacyPreferences')}</p>
      <p>{t('privacyLinks')}</p>
      <h3>GoatCounter</h3>
      <p>{t('privacyData')}</p>
      <p>{t('privacyRetention')} <a href="https://www.goatcounter.com/help/privacy" rel="noreferrer" target="_blank">GoatCounter</a></p>
      <h3>{t('privacyHosting')}</h3>
      <p>{t('privacyHostText')} <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noreferrer">GitHub</a></p>
      <p>{t('privacyImages')} <a href="https://foundation.wikimedia.org/wiki/Policy:Privacy_policy" target="_blank" rel="noreferrer">Wikimedia</a></p>
      <h3>{t('privacyRightsTitle')}</h3>
      <p>{t('privacyRights')} <a href="https://uoou.gov.cz/" target="_blank" rel="noreferrer">{t('privacyOffice')}</a>.</p>
    </article>
  </Folio>
}
