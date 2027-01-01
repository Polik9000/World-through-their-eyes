import '@fontsource-variable/dm-sans'
import '@fontsource-variable/newsreader'
import { createRoot } from 'react-dom/client'
import App from './App'
import { startAnalytics } from './lib/analytics'
import './styles.css'
import './phase6.css'
import './compare.css'
import './edition.css'

createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD) startAnalytics(import.meta.env.VITE_GOATCOUNTER_SITE)
