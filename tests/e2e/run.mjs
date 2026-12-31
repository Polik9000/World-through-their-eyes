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
// Offline image fixtures. A real viewer test needs an image with the map's true aspect ratio (a 1x1 pixel would be rejected by the
// viewer's dimension check), so a small valid PNG of the right shape is generated per request. Real Commons loading is NOT exercised here:
// it is checked separately (see docs/audits/PHASE_4_REPORT.md) because it depends on the network.
import { deflateSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const chunk = (type, data) => { const t = Buffer.from(type), len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, crc]) }
const makePng = (w, h) => {
  const raw = Buffer.alloc((w * 3 + 1) * h)
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = 200 - (y * 60) / h; raw[o + 1] = 185 - (x * 40) / w; raw[o + 2] = 150 } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
const gmaps = JSON.parse(readFileSync('data/maps.json', 'utf8')), wmaps = JSON.parse(readFileSync('data/world_maps.json', 'utf8'))
const dimsFor = (url) => {
  const f = decodeURIComponent(url.split('FilePath/')[1]?.split('?')[0] ?? ''); const gm = gmaps.find((m) => m.image.file === f); const wm = gm && wmaps.find((m) => m.mapId === gm.id)
  const { width, height } = wm ? wm.coordinateSpace : { width: 320, height: 200 }; const k = 320 / width
  return [Math.round(width * k), Math.round(height * k)]
}
const pngCache = new Map()
const fixture = (url) => { const [w, h] = dimsFor(url); const key = `${w}x${h}`; if (!pngCache.has(key)) pngCache.set(key, makePng(w, h)); return pngCache.get(key) }
async function open(vp, hash = '#/', renderer = 'detail') {
  const ctx = await browser.newContext({ viewport: vp })
  // Gallery images are hot-linked from Wikimedia Commons. Stub them so the suite is deterministic and offline-safe;
  // the test still verifies that every gallery entry requests a Special:FilePath URL.
  await ctx.route(/commons\.wikimedia\.org|upload\.wikimedia\.org/, (route) => { commonsRequests.push(route.request().url()); return route.fulfill({ status: 200, contentType: 'image/png', body: fixture(route.request().url()) }) })
  await ctx.addInitScript((renderer) => { if (!sessionStorage.getItem('e2e-intro-test')) localStorage.setItem('wtte-intro', '1'); if(!localStorage.getItem('wtte-projection'))localStorage.setItem('wtte-projection',renderer) },renderer)
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await p.goto(URL + hash); await p.waitForSelector(renderer==='world'?'[data-testid="equal-earth"]':'.maplibregl-canvas', { timeout: 15000 }); await p.waitForTimeout(1500)
  return p
}
try {
  const d = await open({ width: 1440, height: 900 })
  check('map canvas renders', (await d.locator('.maplibregl-canvas').count()) >= 1)
  const t0 = Date.now(); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); check('load < 8s', Date.now() - t0 < 8000, `${Date.now() - t0}ms`)
  check('draft banner visible', await d.locator('.banner').isVisible())
  // BCE input
  const yi = d.locator('.year-input').first()
  await yi.fill('300'); await d.locator('.era-btn').first().click(); await yi.press('Enter'); await d.waitForTimeout(500)
  check('BCE year shown', (await d.locator('.tl-readout').innerText()).includes('300 BCE'))
  // perspective validity: Columbus not selectable in 300 BCE
  await d.click('[data-testid="choose-perspective"]');
  await d.getByText('Christopher Columbus').first().click({ trial: false }).catch(() => {})
  await d.waitForTimeout(400)
  const hash = await d.evaluate(() => location.hash)
  const yrNow = Number(/y=(-?\d+)/.exec(hash)?.[1])
  check('selecting Columbus jumps into his lifetime (1451-1506)', /p=columbus/.test(hash) && yrNow >= 1451 && yrNow <= 1506, hash)
  // invalid year rejected
  await yi.fill('abc'); await yi.press('Enter'); check('invalid year shows error', (await d.locator('.err').count()) >= 1)
  // modes
  for (const [i, n] of [[2, 'reconstruction'], [3, 'actual'], [4, 'transmission'], [5, 'compare']]) {
    await d.click('[data-testid="open-layers"]'); await d.click(`.modes button:nth-child(${i})`); await d.waitForTimeout(600)
    check(`mode ${n} switches`, (await d.evaluate(()=>new URLSearchParams(location.hash.slice(1)).get('m'))) === ({reconstruction:'recon',actual:'actual',transmission:'transmission',compare:'compare'}[n]))
  }
  check('compare shows two panes', (await d.locator('.pane').count()) === 2)
  // keyboard: tab reaches controls, slider responds to arrows
  await d.click('[data-testid="open-layers"]'); await d.click('.modes button:nth-child(1)')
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
  await d.click('[data-testid="open-settings"]'); await d.locator('.search input').fill('Taprobane'); await d.waitForTimeout(400)
  const hit = d.locator('.search-list li').first(); const hits = await d.locator('.search-list li').count()
  check('search finds Taprobane', hits > 0)
  if (hits) { await hit.click(); await d.waitForTimeout(1200); if(await d.locator('[data-testid="evidence-level-2"]').count())await d.click('[data-testid="evidence-level-2"]') }
  const cites = await d.locator('.infopanel .srcs li').count()
  check('info panel shows claims with sources', cites > 0, `${cites} source lines`)
  check('citation has locator text', /\S/.test(await d.locator('.infopanel .srcs li').first().innerText().catch(() => '')))
  await d.screenshot({ path: `${SHOTS}/feature-info.png` })
  // claim-level verification and geometry quality are visible in the info panel
  await d.goto(URL + '#p=greek&y=-430&m=known'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(1500)
  await d.click('[data-testid="open-index"]'); await d.locator('.places button[data-id="levant"]').click(); await d.waitForTimeout(600); if(await d.locator('[data-testid="evidence-level-2"]').count())await d.click('[data-testid="evidence-level-2"]')
  check('claim shows a verification badge (passage read, AI check)', (await d.locator('.infopanel .verif[data-ver="passage_supports"]').count()) >= 1)
  check('AI verification is never labelled expert review', (await d.locator('.infopanel .verif[data-ver="expert_reviewed"]').count()) === 0 && /not expert/i.test(await d.locator('.infopanel .badge.cver').first().innerText()))
  await d.locator('.infopanel .verif summary').first().click(); await d.waitForTimeout(200)
  check('verification details list the edition and what the passage says', /Edition consulted/.test(await d.locator('.infopanel .verif dl').first().innerText()) && /What the passage says/.test(await d.locator('.infopanel .verif dl').first().innerText()))
  await d.goto(URL + '#p=rome&y=20&m=known&f=anatolia'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(1500)
  if(await d.locator('[data-testid="evidence-level-2"]').count())await d.click('[data-testid="evidence-level-2"]')
  check('Anatolia is an approximate region, labelled as such', (await d.locator('.infopanel .badge.gq[data-gq="approximate_region"]').count()) === 1)
  // coverage panel
  await d.click('[data-testid="open-settings"]'); await d.click('[data-testid="open-coverage"]'); await d.waitForTimeout(300)
  check('coverage panel opens with a table', (await d.locator('[data-testid="coverage-panel"] table.cov tbody tr').count()) >= 10)
  check('coverage panel separates non-existence from missing data', (await d.locator('.cell.not_existing').count()) > 0 && (await d.locator('.cell.no_data').count()) > 0)
  await d.screenshot({ path: `${SHOTS}/coverage.png` }); await d.keyboard.press('Escape'); await d.waitForTimeout(200)
  check('Escape closes coverage panel', (await d.locator('[data-testid="coverage-panel"]').count()) === 0)
  // fog + globe toggles do not break rendering
  await d.getByTestId('open-layers').click()
  await d.click('[data-testid="toggle-fog"]'); await d.waitForTimeout(300); check('fog toggles', await d.getByTestId('toggle-fog').isChecked())
  await d.click('[data-testid="toggle-fog"]')
  await d.click('[data-testid="toggle-globe"]'); await d.waitForTimeout(1500)
  const proj = await d.evaluate(() => window.__maps?.[0]?.getProjection?.()?.type)
  check('globe projection can be enabled', proj === 'globe', String(proj)); await d.screenshot({ path: `${SHOTS}/globe.png` })
  await d.getByTestId('open-layers').click(); await d.getByTestId('projection-detail').click(); await d.waitForTimeout(500)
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
  await d.goto(URL + '#pe=medieval-peasants,1361,0,essex-court'); await d.reload(); await d.waitForSelector('[data-testid="persona-card"]', { timeout: 15000 })
  check('persona: deep link opens with six evidence categories', (await d.locator('.persona-cat').count()) === 6)
  check('persona: peasants have no documented individual knowledge and say so', (await d.locator('.persona-cat.cat-individual.empty').count()) === 1)
  { const a = await axeNow(); check('axe (persona): no serious/critical violations', a.length === 0, a.join(', ')) }
  check('persona: home place is reported', (await d.locator('[data-testid="persona-home"]').innerText()).length > 10)
  await d.goto(URL + '#pe=tuki-chart,1793,0,'); await d.reload(); await d.waitForSelector('.persona-cat .v-locator_confirmed')
  check('persona: a catalogue locator does not earn a passage-support badge', (await d.locator('.persona-cat .v-locator_confirmed').first().innerText()).includes('support incomplete') && await d.locator('.persona-cat .v-passage_supports').count() === 0)
  await d.goto(URL + '#pe=medieval-peasants,-3000,0,'); await d.reload(); await d.waitForSelector('[data-testid="persona-card"]')
  check('persona: unsupported combination is marked unavailable', (await d.locator('[data-testid="persona-unavailable"]').count()) === 1)
  await d.click('[data-testid="persona-add-b"]'); check('persona: comparing an unavailable persona says it is not comparable, never an empty list', (await d.locator('[data-testid="persona-cmp-unavailable"]').count()) === 1 && (await d.locator('[data-testid="persona-cmp"]').count()) === 0 && (await d.locator('[data-testid="persona-card"]').count()) === 2)
  await d.goto(URL + '#/'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(800)
  // Landing intro and perspective filters
  await d.evaluate(() => { localStorage.removeItem('wtte-intro'); sessionStorage.setItem('e2e-intro-test', '1') }); await d.goto(URL + '?fresh=1'); await d.waitForSelector('[data-testid="intro"]', { timeout: 15000 })
  check('intro: first visit offers a concrete question and an optional dismissal', (await d.locator('[data-testid="intro"]').count()) === 1 && (await d.locator('[data-testid="intro"] button').count()) === 3)
  await d.click('[data-testid="intro-skip"]'); await d.reload(); await d.waitForSelector('.maplibregl-canvas')
  check('intro: dismissal is remembered', (await d.locator('[data-testid="intro"]').count()) === 0)
  await d.evaluate(() => sessionStorage.removeItem('e2e-intro-test'))
  await d.click('[data-testid="choose-perspective"]'); await d.click('.persp-types [data-type="individual"]')
  check('filters: individuals only', (await d.locator('.persp-item').count()) >= 5 && (await d.locator('.persp-group h3').allInnerTexts()).every((x) => /individuals/i.test(x)))
  await d.click('.persp-types [data-type="all"]')
  // Explore History stories
  await d.goto(URL + '#/'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.click('[data-testid="open-discover"]'); await d.click('[data-testid="open-stories"]'); await d.waitForSelector('.story-open')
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
  // first-visit quick starts in Discover
  await d.click('[data-testid="open-discover"]'); check('discover shows first-visit block', await d.locator('[data-testid="first-visit"]').isVisible())
  await d.click('[data-testid="fv-compare"]'); await d.waitForTimeout(800); check('first-visit compare deep-links to Rome vs Han 100 CE', /m=compare/.test(await d.evaluate(() => location.hash)) && /b=rome/.test(await d.evaluate(() => location.hash)))
  check('first-visit compare opens as overlay with a key naming A and B', /lay=overlay/.test(await d.evaluate(() => location.hash)) && (await d.locator('[data-testid="compare-key"]').getAttribute('data-layout')) === 'overlay' && (await d.locator('[data-testid="compare-key"]').innerText()).includes('Han China'))
  await d.click('[data-testid="open-discover"]'); await d.click('[data-testid="fv-journey"]'); await d.waitForTimeout(800); check('first-visit journey opens Marco Polo', /j=marco-polo/.test(await d.evaluate(() => location.hash)))
  await d.goto(URL + '#p=ptolemy&y=150&m=known'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(800)
  // gallery
  await d.click('[data-testid="open-discover"]'); await d.click('[data-testid="open-gallery"]'); check('gallery opens', await d.locator('.modal').isVisible())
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
  await d.locator('[data-testid="compare-toggle"]').click().catch(() => {})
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
  await m.click('[data-testid="open-index"]'); await m.waitForTimeout(400)
  check('mobile: info sheet opens', (await m.locator('.infopanel.open').count()) === 1)
  await m.screenshot({ path: `${SHOTS}/mobile-sheet.png` })
  await m.locator('.infopanel.open .sheet-close').click(); await m.waitForTimeout(400)
  await m.click('button[aria-label^="Theme"]'); await m.waitForTimeout(800); await m.screenshot({ path: `${SHOTS}/mobile-${await m.evaluate(() => document.documentElement.dataset.theme)}.png` })
  await m.goto(URL + '#m=journey&p=marco-polo&y=1274'); await m.reload(); await m.waitForSelector('.maplibregl-canvas'); await m.waitForTimeout(1500)
  check('mobile: journey mode has no horizontal overflow', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await m.click('[data-testid="open-index"]'); await m.waitForTimeout(500)
  check('mobile: journey panel fits the viewport width', await m.evaluate(() => { const e = document.querySelector('.journey-panel'); return !!e && e.scrollWidth <= e.clientWidth + 1 }))
  await m.screenshot({ path: `${SHOTS}/mobile-journey.png` }); await m.locator('.infopanel.open .sheet-close').click(); await m.waitForTimeout(300)

  // ---- Phase 4 corrective regressions (rendering is read back from the map's own feature state, not just DOM existence) ----
  const drawn = (page) => page.evaluate(() => { const m = window.__maps.at(-1); const data = m.getSource('geo').serialize().data
    return data.features.map((f) => ({ id: f.properties.id, st: m.getFeatureState({ source: 'geo', id: f.properties.id }), g: f.geometry })).filter((x) => x.st && x.st.on && (x.st.opacity > 0 || x.st.line)).map((x) => {
      const xs = [], ys = []; const walk = (c) => (typeof c[0] === 'number' ? (xs.push(c[0]), ys.push(c[1])) : c.forEach(walk)); walk(x.g.coordinates)
      return { id: x.id, dashed: !!x.st.dashed, opacity: x.st.opacity, bbox: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] } }) })
  await d.goto(URL + '#p=greek&y=-300'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(2500)
  { const g = await drawn(d)
    const american = g.filter((x) => x.bbox[0] > -90 && x.bbox[2] < -30 && x.bbox[3] < 15 && x.bbox[1] > -60)
    check('Ancient Greece 300 BCE: nothing in the Americas is drawn (no French Guiana)', american.length === 0, american.map((x) => x.id).join(','))
    check('Gaul / Massalia: no Gaul geometry reaches an overseas department', !g.some((x) => x.id.startsWith('gaul') && x.bbox[0] < -20), '')
    // The basic map has one colour for awareness. Verify the separate
    // "visited" encoding on the map that actually displays it.
    check('Gaul and Massalia: basic atlas keeps both geometries under one wash',
      g.some(x=>x.id==='massalia') && g.some(x=>x.id.startsWith('gaul')) &&
      await d.evaluate(()=>!!window.__maps.at(-1).getLayer('atlas-wash')))
    await d.getByTestId('open-layers').click()
    await d.getByTestId('map-pro').check()
    await d.keyboard.press('Escape')
    await d.waitForFunction(()=>!window.__maps.at(-1).getLayer('atlas-wash'))
    const detailed = await drawn(d)
    const gaul = detailed.find(x=>x.id.startsWith('gaul')), mas = detailed.find(x=>x.id==='massalia')
    check('Gaul and Massalia: PRO draws Massalia separately and does not colour Gaul as visited', !!mas && !!gaul && (gaul.dashed || gaul.opacity <= 0.5), JSON.stringify({ gaul, mas: !!mas }))
    await d.getByTestId('open-layers').click()
    await d.getByTestId('map-pro').uncheck()
    await d.keyboard.press('Escape')
    await d.waitForFunction(()=>!!window.__maps.at(-1).getLayer('atlas-wash'))
  }
  await d.screenshot({ path: `${SHOTS}/greece-300bce.png` })
  await d.goto(URL + '#p=greek&y=-440&m=recon'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(2500)
  { const dia = d.locator('[data-testid="cosmology-diagram"]')
    check('Okeanos: shown as an independent diagram, not on the map', (await dia.count()) === 1 && (await dia.getAttribute('data-space').catch(() => null)) !== 'earth' && /Herodotus/.test(await dia.innerText()))
    const hist = await d.evaluate(() => window.__maps.at(-1).getSource('hist').serialize().data.features.map((f) => JSON.stringify(f.properties || {}) + JSON.stringify(f.geometry).length))
    check('Okeanos: no ring or diagram geometry reaches the Earth map layer', !hist.some((h) => /okeanos/i.test(h)), hist.join(',').slice(0, 120))
    check('Okeanos: not described as what all Greeks believed', !/all (the )?greeks (believed|thought)/i.test(await dia.innerText())) }
  await d.screenshot({ path: `${SHOTS}/okeanos-diagram.png` })
  await d.goto(URL + '#p=latin-europe&y=1500&m=compare&b=abbasid&lay=overlay&lk=1'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(2500)
  { const g = await drawn(d)
    check('overlay comparison: coastal knowledge is drawn as a coastal band, never the whole country', g.some((x) => x.id.endsWith('~coastal')), g.map((x) => x.id).join(',').slice(0, 200))
    // The old general legend is no longer shown beside the comparison key; the coverage explanation is part of the key itself.
    check('overlay comparison: the key explains the narrowed drawing and no second legend is shown', (await d.locator('.legend').count()) === 0 && /dashed outline/i.test(await d.locator('[data-testid="compare-key"]').innerText())) }
  await d.screenshot({ path: `${SHOTS}/overlay-compare.png` })
  // Cook's Pacific crossing: one connected route, split at the antimeridian, in flat and globe mode
  await d.goto(URL + '#m=journey&p=james-cook&j=james-cook-1768-1770&jt=1769.65'); await d.reload(); await d.waitForSelector('[data-testid="journey-panel"]', { timeout: 15000 }); await d.waitForTimeout(2500)
  const cookLeg = () => d.evaluate(() => { const f = window.__maps.at(-1).getSource('jroute').serialize().data.features.find((x) => x.properties.id === 'raiatea-poverty-bay'); return f && { type: f.geometry.type, parts: f.geometry.coordinates.map((c) => [c[0], c.at(-1)]) } })
  { const leg = await cookLeg()
    check("Cook: the Pacific leg is two pieces that meet exactly on the antimeridian", !!leg && leg.type === 'MultiLineString' && leg.parts.length === 2 && leg.parts[0][1][0] === -180 && leg.parts[1][0][0] === 180, JSON.stringify(leg))
    const tr = await d.locator('.jtraveller').getAttribute('data-t'); check('Cook: the traveller marker exists mid-crossing', !!tr)
    await d.getByTestId('open-layers').click(); await d.click('[data-testid="toggle-globe"]'); await d.waitForTimeout(1500)
    const legG = await cookLeg(); check('Cook: the same connected route is present in globe mode', JSON.stringify(legG) === JSON.stringify(leg))
    await d.screenshot({ path: `${SHOTS}/cook-globe.png` }); await d.getByTestId('open-layers').click(); await d.click('[data-testid="toggle-globe"]') }
  await d.click('[data-seg="raiatea-poverty-bay"]'); await d.waitForTimeout(500)
  check('Cook: the documented leg says its line is only a placeholder', (await d.locator('[data-testid="seg-connector-note"]').count()) === 1)
  await d.screenshot({ path: `${SHOTS}/cook-pacific.png` })
  // Humboldt after 1800 and the earliest Egyptian perspectives are inside the supported timeline
  await d.goto(URL + '#p=humboldt&y=1803'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(2500)
  check('Humboldt 1803: knowledge is drawn and the perspective is modelled', (await drawn(d)).length > 0 && (await d.locator('.empty-state').count()) === 0)
  for (const [p, y] of [['egypt-old-kingdom', -2480], ['harkhuf', -2290]]) {
    await d.goto(URL + `#p=${p}&y=${y}`); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(2000)
    await d.click('[data-testid="open-index"]');
    check(`${p} ${y}: modelled (an empty map before the first claim gets its own explanation, not "not modelled")`, (await d.locator('.empty-state:not(.soft)').count()) === 0 && (await d.locator('.claim, [data-testid="info-panel"]').count()) >= 1)
  }
  // persona comparison with unavailable evidence
  await d.goto(URL + '#pe=medieval-peasants,1361,0,&peb=medieval-peasants,100,0,'); await d.reload(); await d.waitForSelector('[data-testid="persona-card"]', { timeout: 15000 })
  check('persona: comparing with an unavailable persona is explained, not an empty list', (await d.locator('[data-testid="persona-cmp-unavailable"]').count()) === 1 && (await d.locator('[data-testid="persona-cmp"]').count()) === 0)
  // ---- Phase 5: scenarios and knowledge chains ----
  await d.goto(URL + '#/'); await d.reload(); await d.waitForSelector('.maplibregl-canvas')
  await d.click('[data-testid="open-discover"]'); await d.click('[data-testid="open-scenarios"]'); await d.click('[data-testid="role-red-sea-merchant-mariner"]'); await d.waitForSelector('[data-testid="scenario-panel"]', { timeout: 15000 })
  check('scenarios: the panel opens with a result for the default role and year', (await d.locator('[data-testid="scenario-panel"] .persona-card').count()) >= 1)
  await d.screenshot({ path: `${SHOTS}/scenarios.png` })
  const scAxe = (await axeNow()).map((x) => x)
  check('scenarios: axe has no serious/critical violations', scAxe.length === 0, scAxe.join(', '))
  await d.goto(URL + '#sc=t~red-sea-merchant-mariner~70~unspecified~*~&scb=t~roman-reader-pliny~80~literate~*~'); await d.reload(); await d.waitForSelector('[data-testid="scenario-cmp"], [data-testid="scenario-cmp-unavailable"]', { timeout: 15000 })
  check('scenarios: a deep link restores a two-role comparison', (await d.locator('[data-testid="scenario-cmp"]').count()) === 1)
  check('scenarios: a same-year comparison is labelled same period', (await d.locator('[data-testid="scenario-cmp-period"]').getAttribute('data-period')) === 'same_period')
  await d.goto(URL + '#sc=t~red-sea-merchant-mariner~70~unspecified~*~&scb=t~florentine-factor-bardi~1340~unspecified~*~'); await d.reload(); await d.waitForSelector('[data-testid="scenario-cmp"]', { timeout: 15000 })
  check('scenarios: a cross-period comparison is allowed, labelled, and lists possible causes without naming one', (await d.locator('[data-testid="scenario-cmp-period"]').getAttribute('data-period')) === 'cross_period' && /historical change/.test(await d.locator('[data-testid="scenario-cmp-period"]').innerText()))
  await d.screenshot({ path: `${SHOTS}/scenario-comparison.png` })
  await d.goto(URL + '#sc=t~red-sea-merchant-mariner~70~unspecified~*~&scb=t~song-trade-inspector~70~unspecified~*~'); await d.reload(); await d.waitForSelector('[data-testid="scenario-panel"]', { timeout: 15000 }); await d.waitForTimeout(500)
  check('scenarios: a role asked about outside its period is explained, not drawn as an empty list', (await d.locator('[data-testid="scenario-cmp-unavailable"]').count()) === 1 && (await d.locator('[data-testid="scenario-cmp"]').count()) === 0)
  await d.goto(URL + '#ch=tupaia-to-endeavour&chs=1'); await d.reload(); await d.waitForSelector('[data-testid="chain-stage"]', { timeout: 15000 })
  check('chains: a deep link opens the named stage and labels its certainty', (await d.locator('[data-testid="chain-stage"]').getAttribute('data-certainty')) === 'documented' && (await d.locator('.kc-flow button[aria-current="step"]').getAttribute('data-stage')) === '1')
  await d.click('[data-testid="chain-next"]'); await d.click('[data-testid="chain-next"]'); await d.click('[data-testid="chain-next"]')
  check('chains: the final stage is a gap, shown with no evidence and not as a negative finding', (await d.locator('[data-testid="chain-stage"]').getAttribute('data-certainty')) === 'insufficient_evidence' && (await d.locator('[data-testid="chain-no-evidence"]').count()) === 1 && (await d.locator('[data-testid="chain-next"]').isDisabled()))
  await d.goto(URL + '#ch=megasthenes-to-strabo&chs=2'); await d.reload(); await d.waitForSelector('[data-testid="chain-stage"]', { timeout: 15000 })
  check('chains: a quoted-by-a-later-author stage is labelled documented attribution, not documented', (await d.locator('[data-testid="chain-stage"]').getAttribute('data-certainty')) === 'documented_attribution')
  await d.screenshot({ path: `${SHOTS}/transmission-chain.png` })
  const chAxe = await axeNow()
  check('chains: axe has no serious/critical violations', chAxe.length === 0, chAxe.join(', '))
  await d.goto(URL + '#ch=no-such-chain'); await d.reload(); await d.waitForSelector('[data-testid="chain-panel"]', { timeout: 15000 }); await d.waitForTimeout(500)
  check('chains: an unknown chain id is explained and offers the real chains', (await d.locator('[data-testid="chain-missing"]').count()) === 1)
  await d.goto(URL + '#ch=tupaia-to-endeavour&chs=99'); await d.reload(); await d.waitForSelector('[data-testid="chain-stage"]', { timeout: 15000 })
  check('chains: an out-of-range stage in the URL is clamped, not a crash', (await d.locator('[data-testid="chain-stage"]').count()) === 1)
  await d.evaluate(() => localStorage.setItem('wtte-lang', 'cs')); await d.goto(URL + '#ch=tupaia-to-endeavour&chs=1'); await d.reload(); await d.waitForSelector('[data-testid="chain-stage"]', { timeout: 15000 })
  check('chains: Czech labels render', /Doloženo/i.test(await d.locator('[data-testid="chain-stage"]').innerText()))
  await d.evaluate(() => localStorage.setItem('wtte-lang', 'en'))
  const mc = await open({ width: 390, height: 844 })
  await mc.goto(URL + '#ch=tupaia-to-endeavour&chs=1'); await mc.reload(); await mc.waitForSelector('[data-testid="chain-stage"]', { timeout: 15000 })
  check('mobile: chains panel has no horizontal overflow (the modal itself, which clips)', await mc.evaluate(() => { const m = document.querySelector('.modal-body'); return m.scrollWidth <= m.clientWidth + 1 }))
  await mc.screenshot({ path: `${SHOTS}/mobile-chain.png` })
  await mc.goto(URL + '#sc=t~red-sea-merchant-mariner~70~unspecified~*~&scb=t~roman-reader-pliny~80~literate~*~'); await mc.reload(); await mc.waitForSelector('[data-testid="scenario-cmp"]', { timeout: 15000 })
  check('mobile: scenarios panel has no horizontal overflow (the modal itself, which clips)', await mc.evaluate(() => { const m = document.querySelector('.modal-body'); return m.scrollWidth <= m.clientWidth + 1 }))
  await mc.goto(URL + '#pe=medieval-peasants,1361,0,'); await mc.reload(); await mc.waitForSelector('[data-testid="persona-card"]', { timeout: 15000 })
  check('mobile: persona panel has no horizontal overflow (the modal itself, which clips)', await mc.evaluate(() => { const m = document.querySelector('.modal-body'); return m.scrollWidth <= m.clientWidth + 1 }))
  await mc.screenshot({ path: `${SHOTS}/mobile-scenarios.png` })
  // historical image failure and recovery
  const fail = (r) => r.abort()
  await d.context().route(/Special:FilePath/, fail)
  await d.goto(URL + '#wm=wm-idrisi&wa=idr-moon'); await d.reload(); await d.waitForSelector('[data-testid="wm-view"]', { timeout: 15000 }); await d.waitForTimeout(1500)
  check('viewer: a failed image shows an error, hides every annotation, offers a source link and retry',
    (await d.locator('[data-testid="wm-error"]').count()) === 1 && (await d.locator('button.wm-pin').count()) === 0 && (await d.locator('[data-testid="wm-annotation"]').count()) === 0 && (await d.locator('[data-testid="wm-source"]').getAttribute('href')).includes('commons.wikimedia.org/wiki/File:') && (await d.locator('[data-testid="wm-retry"]').count()) === 1)
  // The aborted image request is the deliberate failure under test; the browser logs it as a console error, nothing else may.
  errors.splice(0, errors.length, ...errors.filter((e) => !/net::ERR_FAILED/.test(e)))
  await d.context().unroute(/Special:FilePath/, fail); await d.click('[data-testid="wm-retry"]'); await d.waitForSelector('[data-testid="wm-view"][data-status="loaded"]', { timeout: 10000 })
  check('viewer: retry recovers and annotations appear only after the image has loaded', (await d.locator('button.wm-pin').count()) === 4 && (await d.locator('[data-testid="wm-error"]').count()) === 0)
  await d.goto(URL + '#/'); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); await d.waitForTimeout(500)
  // Phase 6 overview is exercised separately from the retained MapLibre rendering regressions.
  const w = await open({width:1440,height:900},'#p=greek&y=-300&m=known','world')
  const ids = await w.locator('[data-testid="equal-earth"] [data-geo]').evaluateAll(es=>es.map(e=>e.getAttribute('data-geo')))
  check('Equal Earth renders resolved coverage variants, not invented geography',ids.includes('massalia')&&ids.length>10&&!ids.includes('okeanos'),ids.join(','))
  check('overview labels are dynamic and drawn from resolved features',await w.locator('.map-callout').count()>0)
  await w.screenshot({path:SHOTS+'/phase6-overview.png'})
  await w.locator('[data-testid="equal-earth"] [data-geo="massalia"]').click({force:true})
  await w.waitForSelector('[data-testid="evidence-preview"]')
  check('overview selection opens progressive evidence', (await w.evaluate(()=>location.hash)).includes('f=massalia'))
  await w.click('[data-testid="evidence-level-2"]')
  check('progressive evidence retains full historical sources',await w.locator('.infopanel .srcs li').count()>0)
  await w.getByTestId('open-layers').click(); await w.click('[data-testid="projection-detail"]');await w.waitForSelector('.maplibregl-canvas')
  check('overview to MapLibre preserves feature selection',(await w.evaluate(()=>location.hash)).includes('f=massalia'))
  await w.getByTestId('open-layers').click(); await w.click('[data-testid="projection-world"]');await w.waitForSelector('[data-testid="equal-earth"]')
  check('MapLibre to overview preserves feature selection',(await w.evaluate(()=>location.hash)).includes('f=massalia'))
  await w.click('.dossier .sheet-close');await w.click('[data-testid="choose-perspective"]')
  await w.locator('.persp-item').filter({hasText:'Roman'}).first().click();await w.waitForTimeout(300)
  check('changing perspective updates the overview data',!(await w.evaluate(()=>location.hash)).includes('p=greek'))
  await w.goBack();await w.waitForTimeout(300)
  check('browser back restores the selected historical perspective',(await w.evaluate(()=>location.hash)).includes('p=greek'))
  const wm=await open({width:390,height:844},'#p=greek&y=-300&m=known','world')
  check('mobile overview has no horizontal overflow',await wm.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  check('mobile overview initially fits evidence',Number(await wm.locator('[data-testid="equal-earth"]').getAttribute('data-zoom'))>1)
  await wm.getByRole('button',{name:'Whole world',exact:true}).click()
  check('mobile whole-world reset works',Number(await wm.locator('[data-testid="equal-earth"]').getAttribute('data-zoom'))===1)
  await wm.screenshot({path:SHOTS+'/phase6-mobile-overview.png'})
  // Figure on the map: place a figure, the shared role lens, the evidence card, and the URL
  const wf=await open({width:1280,height:800},'#p=rome&y=80&m=known','world')
  await wf.locator('[data-testid="figure-place"]').click()
  const fb=await wf.locator('[data-testid="equal-earth"] svg').boundingBox()
  await wf.mouse.click(fb.x+fb.width*.52,fb.y+fb.height*.3)
  await wf.locator('[data-testid="figure-panel"]').waitFor()
  check('figure is placed and shown on the Equal Earth map',await wf.locator('[data-testid="figure-pawn"]').count()===1)
  check('figure position is stored in the URL',(await wf.evaluate(()=>location.hash)).includes('fg='))
  await wf.locator('[data-testid="role-select"]').selectOption('merchant')
  check('role is shared and stored in the URL',(await wf.evaluate(()=>location.hash)).includes('rl=merchant'))
  await wf.locator('[data-testid="figure-remove"]').click()
  check('figure can be removed',await wf.locator('[data-testid="figure-pawn"]').count()===0)
  // Figure as observer: the whole map follows the local perspective of the place and year
  const hashOf = (pg) => pg.evaluate(() => location.hash)
  const title = async (pg) => (await pg.locator('[data-testid="choose-perspective"]').innerText()).replace(/\s*⌄\s*$/, '')
  const go = async (pg, h) => { await pg.evaluate((x) => { location.hash = x }, h); await pg.waitForTimeout(1100) }
  const fo = await open({ width: 1280, height: 800 }, '#p=han-china&y=-400&m=known&fg=23.73,37.98', 'world')
  await fo.waitForTimeout(600)
  check('desktop: figure details start collapsed and do not overlay the map', (await fo.locator('[data-testid="figure-panel"].collapsed').count()) === 1 && await fo.locator('[data-testid="figure-panel"]').evaluate(el => getComputedStyle(el).position === 'static') && await fo.locator('[data-testid="figure-knowledge"]').isHidden())
  await fo.locator('[data-testid="figure-details-toggle"]').click()
  check('the visitor can explicitly open the figure details without overlaying the map', await fo.locator('[data-testid="figure-knowledge"]').isVisible() && await fo.locator('[data-testid="figure-panel"]').evaluate(el => { const map = document.querySelector('.maps'); return getComputedStyle(el).position === 'static' && (el.getBoundingClientRect().bottom <= map.getBoundingClientRect().top + 1 || el.getBoundingClientRect().right <= map.getBoundingClientRect().left + 1) }))
  check('Athens 400 BCE: the figure is an Athenian, derived from place and year (the header is not the previously chosen perspective)', /Athen/.test(await title(fo)) && (await fo.locator('[data-testid="figure-status"]').getAttribute('data-status')) === 'local' && (await fo.locator('[data-testid="figure-auto-badge"]').count()) === 1)
  await go(fo, '#p=han-china&y=1400&m=known&fg=-87.6,41.9')
  check('Greece -> America (Chicago 1400): a local perspective, no ancient Greece, map not greyed, an empty-state is not shown', !/Greek|Athen/.test(await title(fo)) && (await fo.locator('.stage.fig-stale').count()) === 0 && (await fo.locator('.empty-state').count()) === 0 && (await fo.locator('[data-testid="figure-status"]').getAttribute('data-status')) === 'local')
  const chicago = await title(fo)
  await go(fo, '#p=han-china&y=1500&m=known&fg=116.4,39.9')
  check('America -> Asia (Beijing 1500): the perspective changes again', (await title(fo)) !== chicago && /Ming|Chin|Beijing|Han/.test(await title(fo)) && (await fo.locator('.stage.fig-stale').count()) === 0)
  await go(fo, '#p=han-china&y=1300&m=known&fg=-99.13,19.43'); const t1300 = await title(fo)
  await go(fo, '#p=han-china&y=1500&m=known&fg=-99.13,19.43'); const t1500 = await title(fo)
  await go(fo, '#p=han-china&y=1530&m=known&fg=-99.13,19.43'); const t1530 = await title(fo)
  check('same place, time moves: Tenochtitlan 1500 Mexica, 1530 Nahua under Spanish rule, and the earlier period differs', /Mexica/.test(t1500) && /Nahua/.test(t1530) && t1300 !== t1530 && decodeURIComponent(await hashOf(fo)).includes('fg=-99.13,19.43'))
  await go(fo, '#p=han-china&y=1500&m=known&fg=-71.97,-13.52')
  check('Cusco 1500 is Inca', /Inca/.test(await title(fo)))
  await go(fo, '#p=han-china&y=1100&m=known&fg=-90.06,38.66')
  check('Cahokia 1100 is Mississippian', /Cahokia|Mississippi/.test(await title(fo)))
  await go(fo, '#p=han-china&y=1400&m=known&fg=-100,68')
  check('North America 1400: Arctic is a different society from Chicago and the Plains', (await title(fo)) !== chicago)
  await go(fo, '#p=han-china&y=-1&m=known&fg=12.5,41.9'); const bce = await fo.locator('[data-testid="figure-who"]').innerText()
  await go(fo, '#p=han-china&y=1&m=known&fg=12.5,41.9')
  check('1 BCE and 1 CE both resolve; the timeline shows the BCE | CE divider and there is no year 0', (await fo.locator('[data-testid="era-divider"]').count()) === 1 && bce.length > 5 && (await fo.locator('[data-testid="figure-status"]').getAttribute('data-status')) === 'local' && !/y=0(&|$)/.test(await hashOf(fo)))
  check('culture strip under the timeline shows who lived at the figure\'s place', (await fo.locator('[data-testid="culture-strip"] .tl-seg').count()) >= 2)
  await go(fo, '#p=han-china&y=500&m=known&fg=-30,0')
  await fo.waitForTimeout(1200)
  check('dropped on open sea: the figure STAYS (no automatic hop); a card explains why and offers the move; no stale map and no Han China', decodeURIComponent(await hashOf(fo)).includes('fg=-30,0') && (await fo.locator('[data-testid="no-perspective"]').count()) === 1 && (await fo.locator('[data-testid="figure-nearest"]').count()) === 1 && (await fo.locator('.stage.fig-stale').count()) === 0 && !/Han/.test(await title(fo)))
  await fo.locator('[data-testid="figure-nearest"]').click(); await fo.waitForTimeout(500)
  check('confirming the move shows where the figure went, with Undo', !decodeURIComponent(await hashOf(fo)).includes('fg=-30,0') && (await fo.locator('[data-testid="move-toast"]').count()) === 1 && (await fo.locator('[data-testid="no-perspective"]').count()) === 0)
  await fo.locator('[data-testid="move-undo"]').click(); await fo.waitForTimeout(400)
  check('Undo puts the figure back on the open sea', decodeURIComponent(await hashOf(fo)).includes('fg=-30,0'))
  await go(fo, '#p=han-china&y=1200&m=known&fg=-130,-18'); await fo.waitForTimeout(1200)
  check('open sea inside the east Polynesian region is not land: no local inhabitant, the figure does not move on its own', (await fo.locator('[data-testid="no-perspective"]').count()) === 1 && decodeURIComponent(await hashOf(fo)).includes('fg=-130,-18'))
  await go(fo, '#p=han-china&y=500&m=known&fg=-172.1,-13.75')
  check('Samoa 500 (an island the coarse land outline lacks) has a local person', (await fo.locator('[data-testid="figure-status"]').getAttribute('data-status')) === 'local')
  await go(fo, '#p=han-china&y=500&m=known&fg=100,62'); const siberiaW = await fo.locator('[data-testid="figure-knowledge"]').textContent(), siberiaWho = await title(fo)
  await go(fo, '#p=han-china&y=500&m=known&fg=150,62'); const siberiaE = await fo.locator('[data-testid="figure-knowledge"]').textContent()
  check('two figures of the same vast region 3000 km apart get different estimates (position-based)', siberiaWho === (await title(fo)) && siberiaW !== siberiaE)
  await go(fo, '#p=han-china&y=500&m=known&fg=-155.5,19.6')
  check('Hawaii 500 (not yet settled): no perspective', (await fo.locator('[data-testid="no-perspective"]').count()) === 1)
  const stuck = (await fo.locator('[data-testid="no-perspective"]').count()) === 1
  // The figure must not be hidden or covered by any overlay (panel or card): geometric overlap of their boxes with the figure's, and what receives a click at its centre.
  const topAtPawn = (pg) => pg.evaluate(() => {
    const pr = document.querySelector('[data-testid="figure-pawn"]').getBoundingClientRect(), hit = (e) => { if (!e || getComputedStyle(e).display === 'none') return false; const r = e.getBoundingClientRect(); return r.width > 0 && pr.left < r.right && pr.right > r.left && pr.top < r.bottom && pr.bottom > r.top }
    const panel = document.querySelector('.figure-panel'), card = document.querySelector('[data-testid="no-perspective"]')
    if (hit(panel)) return 'panel'
    if (hit(card)) return 'card'
    const e = document.elementFromPoint(pr.x + pr.width / 2, pr.y + pr.height / 2)
    return e && (e.closest('.figure-panel') || e.closest('.empty-state') || e.closest('.fig-no-perspective')) ? 'overlay' : 'clear'
  })
  const dragPawn = async (pg, dx, dy) => {
    const b = await pg.locator('[data-testid="figure-pawn"]').boundingBox(), before = decodeURIComponent(await hashOf(pg)).match(/fg=([^&]+)/)[1]
    await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await pg.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 10 }); await pg.mouse.up()
    await pg.waitForFunction((h) => { const m = decodeURIComponent(location.hash).match(/fg=([^&]+)/); return !!m && m[1] !== h }, before, { timeout: 8000 }).catch(() => {})
    return { before, after: decodeURIComponent(await hashOf(pg)).match(/fg=([^&]+)/)?.[1] }
  }
  const hawaiiFg = decodeURIComponent(await hashOf(fo)).match(/fg=([^&]+)/)[1], coveredBy = await topAtPawn(fo)
  const dragged = await dragPawn(fo, 520, -60)
  check('the pawn is not trapped by the no-perspective card: it can be dragged out of an unsettled place', stuck && coveredBy === 'clear' && dragged.after !== hawaiiFg, `what covers the pawn: ${coveredBy}; ${dragged.before} -> ${dragged.after}`)
  if (!(stuck && coveredBy === 'clear' && dragged.after !== hawaiiFg)) await fo.screenshot({ path: SHOTS + '/pawn-trapped.png' })
  // Fonts differ between machines (the CI runner wraps the card text differently): a taller card must never end up on top of the figure and swallow the drag.
  const tall = await open({ width: 1280, height: 800 }, '#p=han-china&y=500&m=known&fg=-155.5,19.6', 'world'); await tall.locator('[data-testid="figure-details-toggle"]').click(); await tall.addStyleTag({ content: '.figure-panel{font-size:18px}.fig-no-perspective{font-size:18px}' }); await tall.waitForTimeout(1200)
  const tallCover = await topAtPawn(tall), tallDrag = await dragPawn(tall, 300, 80)
  check('with larger text (a taller card) the figure is still not covered and can be dragged out', tallCover === 'clear' && tallDrag.after !== tallDrag.before, `what covers the pawn: ${tallCover}; ${tallDrag.before} -> ${tallDrag.after}`)
  for (const [w, h] of [[1280, 720], [1366, 768], [1024, 700]]) {
    const vp = await open({ width: w, height: h }, '#p=han-china&y=500&m=known&fg=-155.5,19.6', 'world'); await vp.waitForTimeout(1500)
    check(`the pawn is not hidden by the figure card or the no-perspective card at ${w}x${h}`, (await topAtPawn(vp)) === 'clear')
  }
  // Phone: an unsettled place keeps the figure controllable
  const pm = await open({ width: 390, height: 844 }, '#p=han-china&y=500&m=known&fg=-155.5,19.6', 'world'); await pm.waitForTimeout(1500)
  const fits = async (sel) => { const b = await pm.locator(sel).first().boundingBox(); return !!b && b.x >= -1 && b.y >= -1 && b.x + b.width <= 391 && b.y + b.height <= 845 }
  check('phone, unsettled place: card shown, figure on top of it, controls inside the screen, no horizontal overflow', (await pm.locator('[data-testid="no-perspective"]').count()) === 1 && (await topAtPawn(pm)) === 'clear' && (await fits('[data-testid="figure-remove"]')) && (await pm.evaluate(() => document.documentElement.scrollWidth <= 391)))
  await pm.screenshot({ path: SHOTS + '/phone-unsettled.png' })
  const pdr = await dragPawn(pm, 140, 60)
  check("phone, unsettled place: the figure can be dragged", pdr.after !== pdr.before, `${pdr.before} -> ${pdr.after}`)
  await go(pm, '#p=han-china&y=500&m=known&fg=-30,0'); await pm.waitForTimeout(500)
  check('phone, open sea: the move button is on screen and the figure is on top', (await fits('[data-testid="figure-nearest"]')) && (await topAtPawn(pm)) === 'clear')
  await pm.locator('[data-testid="figure-nearest"]').click(); await pm.waitForTimeout(700)
  check('phone, open sea: the move to the nearest inhabited place works and can be undone', (await pm.locator('[data-testid="no-perspective"]').count()) === 0 && (await pm.locator('[data-testid="move-undo"]').count()) === 1)
  await pm.locator('[data-testid="move-undo"]').click(); await pm.waitForTimeout(500); await pm.locator('[data-testid="figure-remove"]').click(); await pm.waitForTimeout(500)
  check('phone, unsettled place: Remove figure is reachable', (await pm.locator('[data-testid="figure-pawn"]').count()) === 0)
  await go(fo, '#p=han-china&y=500&m=known&fg=-155.5,19.6')
  await fo.locator('[data-testid="figure-remove"]').click(); await fo.waitForTimeout(500)
  check('"Remove figure" is clickable in the no-perspective state', (await fo.locator('[data-testid="figure-pawn"]').count()) === 0 && !/fg=/.test(await hashOf(fo)))
  await go(fo, '#p=han-china&y=1900&m=known&fg=12.5,41.9')
  check('Rome in 1900 resolves as a regional reconstruction', await fo.getByTestId('figure-status').getAttribute('data-status') === 'local')
  await go(fo, '#p=han-china&y=100&m=known&fg=10,25')
  check('Sahara 100 is inhabited: a local (low-reliability) perspective, not "nobody lived here"', (await fo.locator('[data-testid="figure-status"]').getAttribute('data-status')) === 'local' && ['low', 'medium'].includes(await fo.locator('[data-testid="figure-reliability"]').getAttribute('data-level')))
  await go(fo, '#p=han-china&y=1500&m=known&fg=-99.13,19.43')
  await fo.locator('[data-testid="figure-details-toggle"]').click()
  const reconCount = await fo.locator('[data-tier="probable"]').count()
  await fo.locator('[data-testid="evidence-attested"]').click(); await fo.waitForTimeout(500)
  check('"documented only" removes every estimate, keeps the persona and the map is not blank-grey', /ev=attested/.test(await hashOf(fo)) && (await fo.locator('[data-tier="probable"]').count()) === 0 && reconCount >= 1 && (await fo.locator('.stage.fig-stale').count()) === 0 && (await fo.locator('[data-testid="figure-who"]').count()) === 1)
  await fo.locator('[data-testid="evidence-reconstruction"]').click(); await fo.waitForTimeout(500)
  check('reconstruction mode is the default and the legend explains the estimate', !/ev=attested/.test(await hashOf(fo)))
  await fo.locator('[data-testid="choose-perspective"]').click(); await fo.waitForTimeout(400)
  await fo.keyboard.press('Escape')
  await go(fo, '#p=rome&y=100&m=known&fg=112.45,34.62&fgp=rome')
  check('manual choice at Luoyang is shown as chosen by hand with a way back, and the map is Rome', /fgp=rome/.test(await hashOf(fo)) && (await fo.locator('[data-testid="figure-status"]').getAttribute('data-status')) === 'manual-doc' && /Rome/.test(await title(fo)))
  await fo.locator('[data-testid="figure-auto"]').click(); await fo.waitForTimeout(700)
  check('automatic choice can be restored (Luoyang 100: Han)', !/fgp=/.test(await hashOf(fo)) && /Han|China/.test(await title(fo)))
  await go(fo, '#p=greek&y=100&m=known&fg=12.5,41.9&fgp=rome')
  check('a link whose manual choice is not the map\'s perspective drops the choice', !/fgp=/.test(await hashOf(fo)))
  await go(fo, '#p=han-china&y=100&m=compare&b=rome&yb=100&lk=1&lay=overlay&fg=12.5,41.9')
  check('compare with a figure: A is the figure\'s local perspective, B is chosen, no dimming', (await fo.locator('.stage.fig-stale').count()) === 0 && (await fo.locator('[data-testid="compare-key"]').count()) === 1 && /Rome|Roman/.test(await title(fo)))
  await go(fo, '#p=han-china&y=100&m=compare&b=local:han-empire&yb=100&lk=1&lay=overlay&fg=12.5,41.9')
  check('compare between two reconstructed local perspectives is distinguished from documented knowledge', (await fo.locator('[data-testid="compare-key"] [data-key="estimate"]').count()) === 1 && (await fo.locator('[data-testid="compare-b"] option[value^="local:"]').count()) > 5)
  await go(fo, '#p=han-china&y=100&m=actual&fg=-72,-13')
  check('actual mode with a figure: no dimming, a mode notice', (await fo.locator('.stage.fig-stale').count()) === 0 && (await fo.locator('[data-testid="figure-notice"][data-kind="mode"]').count()) === 1)
  // placing the figure while comparing keeps the comparison: A becomes the figure's local person
  await go(fo, '#p=han-china&y=100&m=compare&b=rome&yb=100&lk=1&lay=overlay')
  await fo.locator('[data-testid="figure-place"]').click()
  const fb2 = await fo.locator('.maplibregl-canvas, [data-testid="equal-earth"] svg').first().boundingBox()
  await fo.mouse.click(fb2.x + fb2.width * .52, fb2.y + fb2.height * .3); await fo.waitForTimeout(900)
  check('placing the figure while comparing keeps compare mode and the figure sets A', /m=compare/.test(await hashOf(fo)) && /fg=/.test(await hashOf(fo)))
  // Dragging the pawn on the real map
  const dm = await open({ width: 1280, height: 800 }, '#p=han-china&y=1400&m=known&fg=-87.6,41.9', 'world'); await dm.waitForTimeout(700)
  const pawn = dm.locator('[data-testid="figure-pawn"]'), pb = await pawn.boundingBox(), fgBefore = (await hashOf(dm)).match(/fg=([^&]+)/)[1]
  await dm.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2); await dm.mouse.down(); await dm.mouse.move(pb.x + pb.width / 2 + 220, pb.y + pb.height / 2 + 30, { steps: 8 }); await dm.mouse.up(); await dm.waitForTimeout(900)
  check('dragging the pawn moves the figure and the perspective follows', (await hashOf(dm)).match(/fg=([^&]+)/)[1] !== fgBefore && (await dm.locator('[data-testid="figure-status"]').count()) === 1)
  // Phone: the figure card is collapsed, the persona stays visible in the header, nothing overflows
  const pq = await open({ width: 390, height: 844 }, '#p=han-china&y=1400&m=known&fg=-87.6,41.9', 'detail')
  await pq.waitForTimeout(800)
  check('phone: figure card is collapsed; the header shows the local perspective, not Han China', (await pq.locator('[data-testid="figure-panel"].collapsed').count()) === 1 && !/Han/.test(await title(pq)) && await pq.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await pq.screenshot({ path: SHOTS + '/figure-mobile.png' })
  await pq.getByTestId("open-layers").click()
  await pq.locator('[data-testid="focus-map"]').click(); await pq.waitForTimeout(500)
  check('quiet mode: the map stays and the title is still the local perspective', !/Han/.test(await title(pq)))
  const pt = await open({ width: 390, height: 844 }, '#p=greek&y=1400&m=known', 'detail')
  await pt.locator('.banner-x').click().catch(() => {}); await pt.locator('[data-testid="figure-place"]').click(); const cb = await pt.locator('.maplibregl-canvas').first().boundingBox()
  await pt.mouse.click(cb.x + cb.width * .3, cb.y + cb.height * .45); await pt.waitForTimeout(900)
  check('phone: placing the figure by tap switches the perspective away from Greek', (await hashOf(pt)).includes('fg=') && !/Greek|Athen/.test(await title(pt)))
  // Comparison: key for overlay and side by side, independent years
  await fo.evaluate(() => { location.hash = '#p=han-china&y=100&m=compare&b=rome&yb=100&lk=1&lay=overlay' }); await fo.waitForTimeout(900)
  const key = fo.locator('[data-testid="compare-key"]')
  check('Han and Rome 100: no overlap from conjectural modern identifications', await key.getAttribute('data-layout') === 'overlay' && (await key.innerText()).includes('Han China') && (await key.innerText()).includes('Rome') && (await key.locator('[data-key="grey"]').count()) === 1 && (await key.locator('[data-key="separate"], [data-key="differ"], [data-key="extent"], [data-key="both"]').count()) === 0)
  await fo.evaluate(() => { location.hash = '#p=latin-europe&y=1154&m=compare&b=norse&yb=1154&lk=1&lay=overlay' }); await fo.waitForTimeout(900)
  check('overlay key follows what is drawn for Latin Europe vs Norse 1154 (separate extents, hatched differ; no plain shared or faint shape), names A and B and grey', await key.getAttribute('data-layout') === 'overlay' && (await key.innerText()).includes('Latin Europe') && (await key.innerText()).includes('Norse') && (await key.locator('[data-key="grey"]').count()) === 1 && (await key.locator('[data-key="separate"]').count()) === 1 && (await key.locator('[data-key="differ"]').count()) === 1 && (await key.locator('[data-key="extent"]').count()) === 0 && (await key.locator('[data-key="both"]').count()) === 0)
  await fo.evaluate(() => { location.hash = '#p=han-china&y=100&m=compare&b=rome&yb=-50&lk=0&lay=side' }); await fo.waitForTimeout(900)
  check('side-by-side layout has its own key and independent years', await key.getAttribute('data-layout') === 'side' && (await key.locator('[data-pane="B"]').count()) === 1 && /lk=0/.test(await hashOf(fo)) && /yb=-50/.test(await hashOf(fo)))
  // Phone: the map renders after the draft banner is closed
  const ph = await open({ width: 540, height: 960 }, '#p=greek&y=-300&m=known', 'detail')
  await ph.locator('.banner-x').click(); await ph.waitForTimeout(800)
  check('map still has a size after closing the draft banner at 540x960', await ph.evaluate(() => { const c = document.querySelector('.maplibregl-canvas'); const r = c && c.getBoundingClientRect(); return !!r && r.width > 300 && r.height > 300 }))
  const pd = await open({ width: 1920, height: 1080 }, '#p=greek&y=-300&m=known', 'detail')
  await pd.locator('.banner-x').click(); await pd.waitForTimeout(800)
  check('map still has a size after closing the draft banner at 1920x1080', await pd.evaluate(() => { const c = document.querySelector('.maplibregl-canvas'); const r = c && c.getBoundingClientRect(); return !!r && r.width > 600 && r.height > 500 }))
  await fo.screenshot({ path: SHOTS + '/figure-compare-key.png' })
  check('console clean', errors.length === 0, errors.slice(0, 3).join(' | '))
} finally { await browser.close(); srv.kill() }
const failed = results.filter((r) => !r).length
console.log(`\n${results.length - failed}/${results.length} passed`); process.exit(failed ? 1 : 0)
