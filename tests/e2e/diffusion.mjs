// Additional Czech phone checks, independent of WebGL. Run after npm run build.
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright'
const server=await preview({preview:{host:'127.0.0.1',port:4198}})
const errors=[]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-webgl']})
try {
  for(const [width,height] of [[320,640],[320,660],[375,720],[390,844]]) {
    const page=await browser.newPage({viewport:{width,height},locale:'cs-CZ',hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>localStorage.setItem('wtte-lang','cs'))
    const get=name=>page.getByTestId(name)
    const base=server.resolvedUrls.local[0]+'#m=known&fg=100.5,13.75&rl=official&y=1834'
    const target=page.locator('.world [data-geo=area-mid-atlantic]')
    const fits=async()=> {
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
      assert.ok(await get('figure-panel').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
      const map=await page.locator('.world > svg').boundingBox()
      assert.ok(map && map.height >= (height < 660 ? 100 : 120), 'Map squeezed by the open panel')
      const toolbar=await get('open-layers').boundingBox()
      assert.ok(toolbar && toolbar.y >= map.y && toolbar.y < map.y+16 && toolbar.x >= map.x+map.width-toolbar.width-16, 'Display stays at top right')
      assert.equal(await page.locator('.map-tools').count(),0)
      assert.ok(toolbar.x >= (await page.locator('.world-nav').boundingBox()).width+6, 'Zoom and display do not overlap')
      assert.ok(await page.locator('.head-tools button').evaluateAll(buttons =>
        buttons.length === 3 && buttons.every(b => b.getAttribute('aria-label') &&
          b.getBoundingClientRect().right <= innerWidth && b.getBoundingClientRect().width >= 40)))
    }
    await page.goto(base)
    await get('figure-pawn').waitFor()
    await get('figure-details-toggle').click()
    assert.equal(await get('diffusion-mode').isChecked(),false)
    assert.equal(await target.count(),0)
    await get('diffusion-mode').check()
    await page.waitForURL(/kd=1/)
    await target.first().waitFor({state:'attached'})
    await fits()
    const info=page.locator('#diffusion-info')
    await info.scrollIntoViewIfNeeded()
    assert.ok(await info.evaluate(e=>{
      const box=e.getBoundingClientRect(), panel=e.closest('.figure-panel').getBoundingClientRect()
      return box.top>=panel.top-1 && box.bottom<=panel.bottom+1
    }), 'Beta explanation must scroll into view')
    await page.reload()
    await get('diffusion-badge').waitFor()
    await get('figure-details-toggle').click()
    assert.match(await get('diffusion-mode').locator('..').textContent(),/Přenos znalostí/)
    await get('evidence-attested').click()
    await page.waitForURL(/ev=attested/)
    assert.equal(await get('spatial-note').count(),0)
    assert.equal(await target.count(),0)
    assert.equal(await get('diffusion-badge').count(),0)
    await fits()
    await get('evidence-reconstruction').click()
    await target.first().waitFor({state:'attached'})
    await get('diffusion-mode').uncheck()
    await page.waitForURL(u=>!u.hash.includes('kd='))
    assert.equal(await target.count(),0)
    await page.goto(server.resolvedUrls.local[0]+'#m=known&fg=2.12,48.8&rl=official&y=1686&f=area-mainland-southeast-asia&kd=1')
    await get('evidence-channel').first().waitFor({state:'attached'})
    assert.match(await get('evidence-channel').first().textContent(),/Siamské poselstvo/)
    await fits()
    await page.goto(server.resolvedUrls.local[0]+'#m=known&fg=14.42,50.08&rl=commoner&y=1949&kd=1')
    await page.reload()
    await get('figure-details-toggle').click()
    await get('geographic-depth').locator('summary').first().click()
    await get('depth-region').waitFor()
    assert.match(await get('spatial-note').innerText(),/CZE/)
    assert.match(await get('depth-region').innerText(),/blízkými místy/)
    assert.equal(await get('geographic-depth').locator('details').count(),6)
    await fits()
    console.log('PASS',width,height,'Czech switch, reload, attested, memory, diplomatic report and overflow')
    await page.close()
  }
  assert.deepEqual(errors,[])
} finally { await browser.close(); await server.close() }
