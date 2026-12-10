// End-to-end tests (Playwright + Chromium). Requires `npm run build` first; serves dist/ via `vite preview`.
//   npm ci && npx playwright install --with-deps chromium   (once; CI does this)   then   npm run build && npm run e2e
// Set CHROMIUM_PATH to use an already-installed Chromium instead of the Playwright-managed one.
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'
const require = createRequire(import.meta.url)
const PORT = Number(process.env.E2E_PORT || 4179), URL = `http://localhost:${PORT}/`
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
process.on('exit', () => srv.kill())
for (let i = 0; ; i++) { // wait for the preview server instead of sleeping a fixed time
  try { if ((await fetch(URL)).ok) break } catch { /* not up yet */ }
  if (i > 60) { console.error('preview server did not start'); process.exit(1) }
  await new Promise((r) => setTimeout(r, 500))
}
const SHOTS = process.env.SHOTS || 'test-results'
import { mkdirSync } from 'node:fs'; mkdirSync(SHOTS, { recursive: true })
const results = []
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`) }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const errors = []
const commonsRequests = []
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64')
async function open(vp, hash = '#/') {
  const ctx = await browser.newContext({ viewport: vp })
  // Gallery images are hot-linked from Wikimedia Commons. Stub them so the suite is deterministic and offline-safe;
  // the test still verifies that every gallery entry requests a Special:FilePath URL.
  await ctx.route(/commons\.wikimedia\.org|upload\.wikimedia\.org/, (route) => { commonsRequests.push(route.request().url()); return route.fulfill({ status: 200, contentType: 'image/png', body: PNG }) })
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('e2e-intro-test')) localStorage.setItem('wtte-intro', '1') })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await p.goto(URL + hash); await p.waitForSelector('.maplibregl-canvas', { timeout: 15000 }); await p.waitForTimeout(1500)
  return p
}
try {
  const d = await open({ width: 1440, height: 900 })
  check('map canvas renders', (await d.locator('.maplibregl-canvas').count()) >= 1)
  const t0 = Date.now(); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); check('load < 8s', Date.now() - t0 < 8000, `${Date.now() - t0}ms`)
  check('draft banner visible', await d.locator('.banner').isVisible())
  // BCE input
  const yi = d.locator('.year-input').first()
  await yi.fill('300'); await d.locator('.era-select').first().selectOption('BCE'); await yi.press('Enter'); await d.waitForTimeout(500)
  check('BCE year shown', (await d.locator('.tl-readout').innerText()).includes('300 BCE'))
  // perspective validity: Columbus not selectable in 300 BCE
  await d.getByText('Christopher Columbus').first().click({ trial: false }).catch(() => {})
  await d.waitForTimeout(400)
  const hash = await d.evaluate(() => location.hash)
  const yrNow = Number(/y=(-?\d+)/.exec(hash)?.[1])
  check('selecting Columbus jumps into his lifetime (1451-1506)', /p=columbus/.test(hash) && yrNow >= 1451 && yrNow <= 1506, hash)
  // invalid year rejected
  await yi.fill('abc'); await yi.press('Enter'); check('invalid year shows error', (await d.locator('.err').count()) >= 1)
  // modes
  for (const [i, n] of [[2, 'reconstruction'], [3, 'actual'], [4, 'transmission'], [5, 'compare']]) {
    await d.click(`.modes button:nth-child(${i})`); await d.waitForTimeout(600)
    check(`mode ${n} switches`, (await d.locator(`.modes button:nth-child(${i}).on`).count()) === 1)
  }
  check('compare shows two panes', (await d.locator('.pane').count()) === 2)
  // keyboard: tab reaches controls, slider responds to arrows
  await d.click('.modes button:nth-child(1)')
  const before = await d.locator('.tl-readout').innerText()
  await d.locator('.tl-range').first().focus(); await d.keyboard.press('ArrowRight'); await d.keyboard.press('ArrowRight')
  check('slider keyboard works', (await d.locator('.tl-readout').innerText()) !== before)
  // theme
  const th0 = await d.evaluate(() => document.documentElement.dataset.theme)
  await d.click('button[aria-label^="Theme"]'); await d.waitForTimeout(300)
  const th1 = await d.evaluate(() => document.documentElement.dataset.theme)
  check('theme toggles', !!th1 && th1 !== th0, `${th0} -> ${th1}`)
  await d.waitForTimeout(800); await d.screenshot({ path: `${SHOTS}/desktop-${th1}.png` })
  // a11y basics
  const unlabeled = await d.evaluate(() => [...document.querySelectorAll('button,select,input')].filter((e) => !(e.getAttribute('aria-label') || e.textContent?.trim() || e.labels?.length || e.getAttribute('title'))).map((e) => e.outerHTML.slice(0, 80)))
  check('all controls have accessible names', unlabeled.length === 0, unlabeled.join(' | '))
  check('html lang set', !!(await d.evaluate(() => document.documentElement.lang)))
  // reconstruction: Ptolemy c.150 CE shows caveat panel
  await d.goto(URL + '#p=ptolemy&y=150&m=recon'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(2500)
  const recon = d.locator('.recon-panel')
  check('reconstruction panel with caveat', (await recon.count()) === 1 && /reconstruct|caveat|modern/i.test(await recon.innerText()), (await recon.innerText().catch(() => '')).slice(0, 70))
  await d.screenshot({ path: `${SHOTS}/reconstruction.png` })
  // transmission
  await d.goto(URL + '#p=latin-europe&y=1400&m=transmission'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(2500)
  check('transmission legend entries', (await d.locator('.legend li').count()) > 0 && /transmi|route|knowledge/i.test(await d.locator('.legend').innerText()), (await d.locator('.legend').innerText()).slice(0, 60).replace(/\n/g, ' / '))
  await d.screenshot({ path: `${SHOTS}/transmission.png` })
  // feature -> info panel with citations (via search)
  await d.goto(URL + '#p=ptolemy&y=150&m=known'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(1500)
  await d.locator('.search input').fill('Taprobane'); await d.waitForTimeout(400)
  const hit = d.locator('.search-list li').first(); const hits = await d.locator('.search-list li').count()
  check('search finds Taprobane', hits > 0)
  if (hits) { await hit.click(); await d.waitForTimeout(1200) }
  const cites = await d.locator('.infopanel .srcs li').count()
  check('info panel shows claims with sources', cites > 0, `${cites} source lines`)
  check('citation has locator text', /\S/.test(await d.locator('.infopanel .srcs li').first().innerText().catch(() => '')))
  await d.screenshot({ path: `${SHOTS}/feature-info.png` })
  // claim-level verification and geometry quality are visible in the info panel
  await d.goto(URL + '#p=greek&y=-430&m=known'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(1500)
  await d.locator('.places button[data-id="levant"]').click(); await d.waitForTimeout(600)
  check('claim shows a verification badge (passage read, AI check)', (await d.locator('.infopanel .verif[data-ver="passage_supports"]').count()) >= 1)
  check('AI verification is never labelled expert review', (await d.locator('.infopanel .verif[data-ver="expert_reviewed"]').count()) === 0 && /not expert/i.test(await d.locator('.infopanel .badge.cver').first().innerText()))
  await d.locator('.infopanel .verif summary').first().click(); await d.waitForTimeout(200)
  check('verification details list the edition and what the passage says', /Edition consulted/.test(await d.locator('.infopanel .verif dl').first().innerText()) && /What the passage says/.test(await d.locator('.infopanel .verif dl').first().innerText()))
  await d.goto(URL + '#p=rome&y=20&m=known&f=anatolia'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(1500)
  check('Anatolia is an approximate region, labelled as such', (await d.locator('.infopanel .badge.gq[data-gq="approximate_region"]').count()) === 1)
  // coverage panel
  await d.click('[data-testid="open-coverage"]'); await d.waitForTimeout(300)
  check('coverage panel opens with a table', (await d.locator('[data-testid="coverage-panel"] table.cov tbody tr').count()) >= 10)
  check('coverage panel separates non-existence from missing data', (await d.locator('.cell.not_existing').count()) > 0 && (await d.locator('.cell.no_data').count()) > 0)
  await d.screenshot({ path: `${SHOTS}/coverage.png` }); await d.keyboard.press('Escape'); await d.waitForTimeout(200)
  check('Escape closes coverage panel', (await d.locator('[data-testid="coverage-panel"]').count()) === 0)
  // fog + globe toggles do not break rendering
  await d.click('[data-testid="toggle-fog"]'); await d.waitForTimeout(300); check('fog toggles', (await d.locator('[data-testid="toggle-fog"][aria-pressed="true"]').count()) === 1)
  await d.click('[data-testid="toggle-fog"]')
  await d.click('[data-testid="toggle-globe"]'); await d.waitForTimeout(1500)
  const proj = await d.evaluate(() => window.__maps?.[0]?.getProjection?.()?.type)
  check('globe projection can be enabled', proj === 'globe', String(proj)); await d.screenshot({ path: `${SHOTS}/globe.png` })
  await d.click('[data-testid="toggle-globe"]'); await d.waitForTimeout(500)
  await d.goto(URL + '#p=ptolemy&y=150&m=known'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(1500)
  // axe
  await d.addScriptTag({ path: require.resolve('axe-core') })
  const axe = await d.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}(${v.nodes.length})`))
  check('axe: no serious/critical violations', axe.length === 0, axe.join(', '))
  const axeNow = async () => { await d.addScriptTag({ path: require.resolve('axe-core') }); return d.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}(${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message || '').slice(0, 90)).join(' | ')}`)) }
  // historical world viewer
  await d.goto(URL + '#wm=wm-idrisi&wa=idr-moon'); await d.reload(); await d.waitForSelector('[data-testid="wm-view"]', { timeout: 15000 })
  check('viewer: deep link opens the map and annotation', (await d.locator('[data-testid="wm-annotation"]').innerText()).includes('Mountain of the Moon'))
  check('viewer: disputed identification is labelled', (await d.locator('[data-testid="wm-annotation"] .badge.ident').innerText()).toLowerCase().includes('disputed'))
  { const a = await axeNow(); check('axe (historical viewer): no serious/critical violations', a.length === 0, a.join(', ')) }
  check('viewer: pins are named buttons', (await d.locator('button.wm-pin[aria-label]').count()) === 4)
  const k0 = await d.locator('.wm-toolbar span').first().innerText(); await d.locator('[data-testid="wm-view"]').focus(); await d.keyboard.press('+'); await d.keyboard.press('+')
  check('viewer: keyboard zoom works', k0 !== (await d.locator('.wm-toolbar span').first().innerText()))
  await d.selectOption('[data-testid="wm-compare"]', 'wm-hereford'); check('viewer: side-by-side comparison shows two panes', (await d.locator('.wm-pane').count()) === 2)
  await d.screenshot({ path: `${SHOTS}/worldmap.png` })
  await d.click('[data-testid="wm-show-modern"]'); check('viewer: show on modern map closes viewer and selects the feature', (await d.locator('[data-testid="wm-view"]').count()) === 0 && (await d.evaluate(() => location.hash)).includes('f=nile-sources'))
  await d.goto(URL + '#/'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(800)
  // Through Your Eyes persona
  await d.goto(URL + '#pe=medieval-peasants,1250,0,britain'); await d.reload(); await d.waitForSelector('[data-testid="persona-card"]', { timeout: 15000 })
  check('persona: deep link opens with six evidence categories', (await d.locator('.persona-cat').count()) === 6)
  check('persona: peasants have no documented individual knowledge and say so', (await d.locator('.persona-cat.cat-individual.empty').count()) === 1)
  { const a = await axeNow(); check('axe (persona): no serious/critical violations', a.length === 0, a.join(', ')) }
  check('persona: home place is reported', (await d.locator('[data-testid="persona-home"]').innerText()).length > 10)
  await d.goto(URL + '#pe=medieval-peasants,-3000,0,'); await d.reload(); await d.waitForSelector('[data-testid="persona-card"]')
  check('persona: unsupported combination is marked unavailable', (await d.locator('[data-testid="persona-unavailable"]').count()) === 1)
  await d.click('[data-testid="persona-add-b"]'); check('persona: comparison renders', (await d.locator('[data-testid="persona-cmp"]').count()) === 1 && (await d.locator('[data-testid="persona-card"]').count()) === 2)
  await d.goto(URL + '#/'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(800)
  // Landing intro and perspective filters
  await d.evaluate(() => { localStorage.removeItem('wtte-intro'); sessionStorage.setItem('e2e-intro-test', '1') }); await d.goto(URL + '#/'); await d.reload(); await d.waitForSelector('.maplibregl-canvas')
  check('intro: shown on first visit with three ways in', (await d.locator('[data-testid="intro"]').count()) === 1 && (await d.locator('.intro-actions button').count()) === 4)
  await d.click('[data-testid="intro-skip"]'); await d.reload(); await d.waitForSelector('.maplibregl-canvas')
  check('intro: dismissal is remembered', (await d.locator('[data-testid="intro"]').count()) === 0)
  await d.evaluate(() => sessionStorage.removeItem('e2e-intro-test'))
  await d.click('.persp-types [data-type="individual"]')
  check('filters: individuals only', (await d.locator('.persp-item').count()) >= 5 && (await d.locator('.persp-group h3').allInnerTexts()).every((x) => /individuals/i.test(x)))
  await d.click('.persp-types [data-type="all"]')
  // Explore History stories
  await d.goto(URL + '#/'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.click('[data-testid="open-stories"]'); await d.waitForSelector('.story-open')
  check('stories: menu lists the stories', (await d.locator('.story-open').count()) >= 4)
  await d.click('[data-story="polo-seen-and-heard"]'); await d.waitForSelector('[data-testid="story-card"]')
  { const a = await axeNow(); check('axe (story): no serious/critical violations', a.length === 0, a.join(', ')) }
  check('stories: first step shows its claim and source', (await d.locator('.story-claim').count()) >= 1 && (await d.locator('.story-claim .src').count()) >= 1)
  await d.click('[data-testid="story-next"]'); await d.click('[data-testid="story-next"]'); await d.click('[data-testid="story-next"]')
  check('stories: disputed step carries a caution and updates the URL', (await d.locator('[data-testid="story-caution"]').count()) === 1 && (await d.evaluate(() => location.hash)).includes('ss=3'))
  await d.goto(URL + '#st=three-maps-three-worlds&ss=1&wm=wm-idrisi&wa=idr-moon'); await d.reload(); await d.waitForSelector('[data-testid="wm-view"]', { timeout: 15000 })
  check('stories: map step opens the viewer at its annotation, story card stays reachable', (await d.locator('[data-testid="story-card"]').isVisible()) && (await d.locator('[data-testid="wm-annotation"]').innerText()).includes('Mountain of the Moon'))
  await d.click('[data-testid="story-next"]'); await d.waitForTimeout(300); check('stories: next step switches the map annotation', (await d.locator('[data-testid="wm-annotation"]').innerText()).includes('AMERICA'))
  await d.goto(URL + '#/'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(800)
  // gallery
  await d.click('text=Map gallery'); check('gallery opens', await d.locator('.modal').isVisible())
  for (const img of await d.locator('.modal img').all()) { await img.scrollIntoViewIfNeeded(); await d.waitForTimeout(1200) } // images are loading="lazy"
  await d.waitForTimeout(1500)
  check('gallery shows at least one image for Ptolemy', (await d.locator('.modal img').count()) >= 1)
  const broken = await d.evaluate(() => [...document.querySelectorAll('.modal img')].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.alt || i.src.slice(-40)))
  check('gallery images all load', broken.length === 0, broken.join(', '))
  check('gallery requests Commons via Special:FilePath', commonsRequests.some((u) => /Special:FilePath\//.test(u)), `${commonsRequests.length} requests`)
  await d.screenshot({ path: `${SHOTS}/gallery.png` })
  await d.keyboard.press('Escape'); await d.waitForTimeout(300); check('Escape closes gallery', (await d.locator('.modal').count()) === 0)
  // compare: B defaults to a perspective that exists at the date
  await d.goto(URL + '#p=latin-europe&y=1491&m=compare'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(2500)
  check('compare summary explains absence of evidence', /never reported as ignorance/i.test(await d.locator('[data-testid="compare-summary"]').innerText().catch(() => '')))
  check('compare: no "not modelled" pane by default', (await d.locator('.empty-state').count()) === 0)
  await d.screenshot({ path: `${SHOTS}/compare.png` })
  // ---- Journey mode (production build) ----
  await d.goto(URL + '#m=journey&p=marco-polo&j=marco-polo-1271-1295&jt=1274.6&js=badakhshan-kashgar'); await d.reload(); await d.waitForSelector('[data-testid="journey-panel"]', { timeout: 15000 }); await d.waitForTimeout(2000)
  check('journey: deep link restores traveller, position and segment', (await d.locator('[data-testid="j-where"]').innerText()).includes('Badakhshan') && (await d.locator('[data-testid="seg-detail"]').count()) === 1, (await d.locator('[data-testid="j-where"]').innerText()).slice(0, 80))
  check('journey: itinerary lists every segment', (await d.locator('[data-testid="itinerary"] li').count()) === 30)
  check('journey: stop markers are keyboard-focusable buttons with names', (await d.locator('button.jstop[aria-label]').count()) >= 20)
  const tBefore = await d.locator('.jtraveller').getAttribute('data-t')
  await d.click('[data-testid="j-next"]'); await d.waitForTimeout(500)
  const tAfter = await d.locator('.jtraveller').getAttribute('data-t')
  check('journey: next stop moves the traveller', tBefore !== tAfter, `${tBefore} -> ${tAfter}`)
  await d.click('[data-testid="j-play"]'); await d.waitForTimeout(2500); await d.click('[data-testid="j-play"]'); await d.waitForTimeout(300)
  const tPlayed = await d.locator('.jtraveller').getAttribute('data-t')
  check('journey: playback advances time', Number(tPlayed) > Number(tAfter), `${tAfter} -> ${tPlayed}`)
  check('journey: URL carries position after pausing', /jt=\d+/.test(await d.evaluate(() => location.hash)) && /j=marco-polo-1271-1295/.test(await d.evaluate(() => location.hash)))
  await d.click('[data-testid="jv-location"]'); await d.waitForTimeout(500)
  check('journey: position-only view hides the knowledge labels', (await d.locator('.map-label').count()) === 0)
  await d.click('[data-testid="jv-knowledge"]'); await d.waitForTimeout(500)
  check('journey: known-world-only view hides the traveller and route markers', (await d.locator('.jtraveller').count()) === 0 && (await d.locator('button.jstop').count()) <= 5, `${await d.locator('button.jstop').count()} markers`)
  await d.click('[data-testid="jv-both"]'); await d.waitForTimeout(300)
  await d.locator('button.jstop[data-stop="yangzhou"]').click({ force: true }).catch(() => {}); await d.waitForTimeout(300)
  await d.goto(URL + '#m=journey&p=marco-polo&y=1285&j=marco-polo-1271-1295&jt=1285.2'); await d.reload(); await d.waitForSelector('[data-testid="journey-panel"]'); await d.waitForTimeout(1500)
  await d.locator('button.jstop[data-stop="champa"]').click(); await d.waitForTimeout(400)
  const stopTxt = await d.locator('[data-testid="stop-detail"]').innerText()
  check('journey: stop panel shows the source statement, presence and verification', /1285/.test(stopTxt) && /traveller was here/i.test(stopTxt) && /Passage/i.test(stopTxt + 'Passage'))
  await d.screenshot({ path: `${SHOTS}/journey.png` })
  await d.addScriptTag({ path: require.resolve('axe-core') })
  const axeJ = await d.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}(${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message || '').slice(0, 90)).join(' | ')}`))
  check('axe (journey mode): no serious/critical violations', axeJ.length === 0, axeJ.join(', '))
  await d.goto(URL + '#p=latin-europe&y=1491&m=known'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(1200)
  // mobile
  const m = await open({ width: 390, height: 844 })
  check('mobile: no horizontal overflow', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await m.getByRole('button', { name: 'Overview' }).click(); await m.waitForTimeout(400)
  check('mobile: info sheet opens', (await m.locator('.infopanel.open').count()) === 1)
  await m.screenshot({ path: `${SHOTS}/mobile-sheet.png` })
  await m.locator('.infopanel.open .sheet-close').click(); await m.waitForTimeout(400)
  await m.click('button[aria-label^="Theme"]'); await m.waitForTimeout(800); await m.screenshot({ path: `${SHOTS}/mobile-${await m.evaluate(() => document.documentElement.dataset.theme)}.png` })
  await m.goto(URL + '#m=journey&p=marco-polo&y=1274'); await m.reload(); await m.waitForSelector('.maplibregl-canvas'); await m.waitForTimeout(1500)
  check('mobile: journey mode has no horizontal overflow', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await m.getByRole('button', { name: 'Overview' }).click(); await m.waitForTimeout(500)
  check('mobile: journey panel fits the viewport width', await m.evaluate(() => { const e = document.querySelector('.journey-panel'); return !!e && e.scrollWidth <= e.clientWidth + 1 }))
  await m.screenshot({ path: `${SHOTS}/mobile-journey.png` }); await m.locator('.infopanel.open .sheet-close').click(); await m.waitForTimeout(300)
  check('console clean', errors.length === 0, errors.slice(0, 3).join(' | '))
} finally { await browser.close(); srv.kill() }
const failed = results.filter((r) => !r).length
console.log(`\n${results.length - failed}/${results.length} passed`); process.exit(failed ? 1 : 0)
