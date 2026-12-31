import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright'

// Mount the production build at the Pages project path, including on reload.
const base = '/World-through-their-eyes/'
const server = await preview({ base, preview: { host: '127.0.0.1', port: 4192 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-webgl'] })
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, locale: 'cs-CZ', isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  // Simulate a browser that still has the old schema at the public URL.
  const paths = new Set()
  page.on('request', request => {
    const path = new URL(request.url()).pathname
    if (path.endsWith('.json')) paths.add(path)
  })
  await page.route('**/data/settlement.json', route => route.fulfill({ json: { zones: [] } }))
  const world = page.getByTestId('equal-earth')
  await page.goto(url + '#p=rome&y=100&m=known')
  await world.waitFor()
  assert.equal(new URL(page.url()).pathname, base)
  for (const name of ['atlas', 'geometry', 'land', 'borders', 'settlement', 'cs']) {
    const bytes = readFileSync('dist/data/' + name + '.json')
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
    const asset = 'assets/' + hash + '/' + name + '.json'
    assert.ok(paths.has(base + asset), 'Missing versioned Pages request for ' + name)
    assert.deepEqual(readFileSync('dist/' + asset), bytes)
  }
  assert.ok([...paths].every(path => path.startsWith(base + 'assets/')))
  await page.locator('.year-input').fill('117')
  await page.locator('.year-input').press('Enter')
  await page.waitForURL(/p=rome&y=117/)
  await page.evaluate(() => localStorage.setItem('wtte-intro', '1'))
  await page.goto('about:blank')
  await page.goto(url)
  await world.waitFor()
  await page.waitForURL(/p=rome&y=117/)
  assert.equal(await page.locator('.year-input').inputValue(), '117')
  for (const [width, height] of [[320, 640], [360, 800], [390, 844], [768, 1024]]) {
    await page.setViewportSize({ width, height })
    const bounds = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect()
      const svg = rect('.world svg'), tools = rect('.view-menu')
      return [document.documentElement.scrollWidth <= innerWidth, svg.height > 120, tools.top >= svg.top && tools.top <= svg.top+16, tools.left >= rect('.world-nav').right,
        tools.bottom <= innerHeight, rect('.legend').bottom <= tools.top || rect('.legend').top >= tools.bottom - 1]
    })
    console.log(width, bounds)
    assert.ok(bounds.every(Boolean))
  }
  await page.getByTestId('open-layers').click()
  await page.getByTestId('projection-detail').click()
  await page.getByText(/WebGL/).waitFor()
  await world.waitFor()
  assert.match(page.url(), /p=rome&y=117/)
  await page.goto(url + '#p=greek&y=-300&m=known')
  await page.waitForFunction(() => document.querySelector('.year-input')?.value === '300')
  await page.goto(url + '#p=han-china&y=100&m=compare&b=rome')
  await page.waitForURL(/p=han-china&y=100&m=compare/)
  await world.nth(1).waitFor()
  assert.equal(await world.count(), 2)
  assert.equal(await page.getByTestId('compare-b').inputValue(), 'rome')
  await page.goto(url + '#p=greek&y=-300&m=known&fg=14.42,50.08')
  await page.getByTestId('figure-pawn').waitFor()
  await page.goto('about:blank')
  await page.goto(url)
  await page.getByTestId('figure-pawn').waitFor()
  await page.waitForURL(/fg=14.42%2C50.08/)
  await page.getByTestId('figure-remove').click()
  await page.getByTestId('figure-place').click()
  const box = await page.locator('.world svg').boundingBox()
  await page.touchscreen.tap(box.x + box.width * .52, box.y + box.height * .3)
  await page.getByTestId('figure-pawn').waitFor()
  await page.goto('about:blank')
  await page.goto(url + '#p=han-china&y=100&m=compare&b=rome')
  await page.waitForURL(/p=han-china&y=100&m=compare/)
  await world.nth(1).waitFor()
  assert.equal(await world.count(), 2)
  assert.equal(await page.getByTestId('compare-b').inputValue(), 'rome')
  // A link to a place the atlas does not have opens the rest of the view and says so (it used to leave a blank page).
  for (const missing of ['nowhere', 'area-nowhere']) {
    await page.goto('about:blank')
    await page.goto(url + '#p=abbasid&y=977&m=known&f=' + missing)
    await page.waitForURL(/#p=abbasid&y=977&m=known$/)
    await page.locator('.toast').waitFor()
    await world.first().waitFor()
  }
  await page.evaluate(() => { location.hash = '#p=abbasid&y=978&m=known&f=nowhere' })
  await page.waitForURL(/#p=abbasid&y=978&m=known$/)
  await world.first().waitFor()
  assert.deepEqual(errors, [])
  await page.route('**/assets/*/settlement.json', route => route.fulfill({ json: { zones: [] } }))
  await page.reload()
  await page.getByRole('alert').getByRole('button').waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS return visit, mobile controls, deep link and WebGL fallback')
} finally {
  await browser.close()
  await server.close()
}
