// Run after a production build. Set REVIEW_DIST to a separate baseline dist for the same captures.
import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const before = !!process.env.REVIEW_DIST
const dir = process.env.SHOTS || 'test-results/review'
mkdirSync(dir, { recursive: true })
const server = await preview({ build: {outDir: resolve(process.env.REVIEW_DIST || 'dist')}, preview: { host: '127.0.0.1', port: 4195 } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  for (const [width, height] of [[1366, 768], [390, 844]]) {
    const mobile = width < 600
    const page = await browser.newPage({ viewport: { width, height }, locale: 'cs-CZ', isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' })
    page.on('pageerror', e => { throw e })
    await page.addInitScript(() => { if (location.protocol !== 'http:') return; localStorage.setItem('wtte-intro', '1'); localStorage.setItem('wtte-lang', 'cs') })
    const shots = [
      ['rome', 'p=rome&y=2000&m=known&fg=12.5%2C41.9', '[data-testid=figure-pawn]'],
      ['modes', 'p=rome&y=2000&m=known&fg=12.5%2C41.9', '[data-testid=figure-pawn]'],
      ['compare', 'p=han-china&y=100&m=compare&b=rome&yb=100&lk=1&lay=side', '.pane:nth-child(2) .maplibregl-canvas'],
    ]
    if (!before) shots.push(
      ['worldview', 'p=rome&y=100&m=worldview&wv=ptolemy', '[data-testid=wv-map]'],
      ['journey', 'p=marco-polo&y=1280&m=journey&j=marco-polo-1271-1295&jt=1280', '.journey-panel'])
    for (const [name, hash, sel] of shots) {
      if (name !== 'modes') {
        await page.goto('about:blank')
        await page.goto(server.resolvedUrls.local[0] + '#' + hash)
        await page.locator(sel).first().waitFor({timeout:15000})
        await page.waitForLoadState('networkidle')
        // Allow the local MapLibre worker to finish tiling the land and its camera to settle before capture.
        if (await page.locator('.maplibregl-canvas').count()) await page.waitForTimeout(2100)
      } else {
        await page.getByTestId('open-layers').click()
        await page.locator('dialog .modes').waitFor()
      }
      const metrics = await page.evaluate(() => {
        const size = el => [el.clientWidth, el.clientHeight]
        return {maps:[...document.querySelectorAll('.maps .pane')].map(size), overflow:document.documentElement.scrollWidth-innerWidth}
      })
      console.log(width, name, metrics)
      await page.screenshot({path:dir+'/'+name+'-'+width+'-'+(before?'before':'after')+'.jpg',quality:90, animations:'disabled'})
    }
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
