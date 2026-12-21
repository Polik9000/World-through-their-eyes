// Exercise actual comparison controls, not only URL fixtures.
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'

const require = createRequire(import.meta.url)
const server = await preview({ preview: { host: '127.0.0.1', port: 4193 } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const url = server.resolvedUrls.local[0]
const errors = []
const shots = process.env.SHOTS || 'test-results'
mkdirSync(shots, { recursive: true })

try {
  for (const phone of [false, true]) {
    const page = await browser.newPage({ viewport: phone ? {width:360,height:800} : {width:1366,height:768},
      locale: phone ? 'cs-CZ' : 'en-US', reducedMotion:'reduce', hasTouch:phone, isMobile:phone })
    page.setDefaultTimeout(60000)
    await page.addInitScript(lang => localStorage.setItem('wtte-lang',lang),phone?'cs':'en')
    page.on('pageerror', e => errors.push(e.message))
    const get = id => page.getByTestId(id)
    const close = async () => {
      await page.keyboard.press('Escape')
      await page.locator('dialog[open]').waitFor({state:'hidden'})
    }
    const check = async () => {
      const result = await page.evaluate(() => {
        const rect = el => el.getBoundingClientRect()
        const boxes = [...document.querySelectorAll('.maps .pane')].map(rect)
        const inside = el => rect(el).left >= -1 && rect(el).right <= innerWidth+1 && rect(el).bottom <= innerHeight+1
        const selectors = '.cmp-dock>button, .cmp-header>button, .cmp-pick, .cmp-dock>.seg, .clock .yearfield'
        return {
          paneFraction: boxes.reduce((s,b)=>s+b.width*b.height,0)/(innerWidth*innerHeight),
          controls: [...document.querySelectorAll(selectors)].every(inside),
          overlap: boxes.some(b => b.bottom > rect(document.querySelector('.cmp-dock')).top+1),
          widths: boxes.map(b=>Math.round(b.width)), heights: boxes.map(b=>Math.round(b.height)),
        }
      })
      console.log(await page.viewportSize(),result)
      assert.ok(result.paneFraction > .47)
      assert.equal(result.controls,true)
      assert.equal(result.overlap,false)
      assert.equal(result.heights.length,2)
    }
    await page.goto(url + '#p=han-china&y=100&m=compare&b=rome&lay=side')
    await page.locator('[data-testid=map-b][data-ready=true]').waitFor()
    await page.locator('[data-testid=map-a][data-ready=true]').waitFor()
    assert.equal(await get('compare-scope').count(),0, 'Two documentary views have no local observer')
    await check()
    await page.waitForFunction(()=>window.__maps?.length===2 && window.__maps.every(m=>m.loaded()))
    await page.screenshot({path: shots+'/cmp-'+(phone?'mobile':'desktop')+'.jpg'})
    await page.addScriptTag({path:require.resolve('axe-core')})
    const audit = async () => {
      const issues = await page.evaluate(async () => (await window.axe.run(document,{resultTypes:['violations']})).violations
        .filter(issue=>['serious','critical'].includes(issue.impact)).map(issue=>[issue.id,issue.nodes[0].target]))
      assert.deepEqual(issues,[])
    }
    await audit()
    if (phone) {
      for (const [width, height] of [[320,640],[390,844],[768,1024],[844,390],[360,800]]) {
        await page.setViewportSize({width,height})
        await check()
      }
    }
    await get('compare-legend').click()
    await get('compare-key').waitFor()
    await audit()
    await close()
    await get('compare-dates').click()
    await get('compare-link').uncheck()
    await page.locator('#year-b').fill('-50')
    await page.locator('#year-b').press('Enter')
    await page.waitForURL(/yb=-50&lk=0/)
    assert.equal(await page.locator('#year-a').inputValue(),'100')
    await close()
    await get('compare-overlay').click()
    await page.waitForURL(/lay=overlay/)
    await get('map-b').waitFor({state:'detached'})
    assert.equal(await page.evaluate(()=>window.__maps.length),1)
    await get('compare-toggle').click()
    await page.locator('[data-testid=compare-summary] [data-side="B"]').first().click()
    await page.waitForURL(/bf=1/)
    await get('compare-record-B').waitFor({state:'attached'})
    assert.equal(await get('compare-record-B').getAttribute('aria-pressed'),'true')
    if (phone) await page.locator('.sheet-handle').click()
    await get('compare-record-A').click()
    await page.waitForURL(u=>!u.hash.includes('bf=1'))
    await page.locator('.sheet-close').click()
    await get('compare-side').click()
    await get('map-b').waitFor()
    await get('focus-map').click()
    await get('focus-map').click()
    await get('compare-exit').click()
    await page.waitForURL(/m=known/)
    await page.goto(url+'#p=rome&y=2000&m=compare&fg=12.5,41.9')
    await get('figure-pawn').waitFor()
    assert.ok((await get('compare-b').inputValue()).startsWith('local:'))
    assert.equal(await get('figure-pawn').count(),1)
    const scope = get('compare-scope')
    await scope.waitFor()
    assert.match(await scope.innerText(),phone ? /poloha panáčka/ : /figure location/)
    assert.match(await scope.innerText(),phone ? /region bez souřadnic/ : /region, no coordinates/)
    if (phone) {
      await page.setViewportSize({width:320,height:640})
      await page.waitForFunction(()=>innerWidth===320)
      assert.ok((await scope.boundingBox()).height < 36, 'The scope label must fit in one row')
      await page.setViewportSize({width:360,height:800})
    }
    await scope.locator('summary').click()
    assert.match(await scope.locator('p').innerText(),phone ? /Vynechává zprávy/ : /omits reports/)
    await scope.locator('summary').click()
    await get('compare-overlay').click()
    assert.ok(await scope.isVisible())
    await get('compare-toggle').click()
    assert.match(await get('compare-summary').innerText(),phone ? /Vynechává zprávy/ : /omits reports/)
    await close()
    await get('compare-side').click()
    await get('compare-b').selectOption('rome')
    await get('compare-gap-B').waitFor()
    assert.equal(await scope.locator('summary').count(),0)
    assert.match(await scope.innerText(),phone ? /B · prameny/ : /B · source records/)
    await get('compare-gap-B').getByRole('button').click()
    await page.waitForURL(/lk=0/)
    assert.equal(await page.locator('#year-a').inputValue(),'2000')
    await page.close()
  }
  assert.deepEqual(errors,[])
  console.log('PASS paired views, evidence side, independent dates, compact layout, modern gaps, axe and camera cleanup')
} finally {
  await browser.close()
  await server.close()
}
