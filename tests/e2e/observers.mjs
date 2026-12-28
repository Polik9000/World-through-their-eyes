import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({preview:{host:'127.0.0.1',port:4212}})
const url = server.resolvedUrls.local[0]
const shots = process.env.SHOTS || 'test-results'
mkdirSync(shots,{recursive:true})
const errors = []
try {
  for (const svg of [false,true]) {
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
      args:svg ? ['--disable-webgl'] : ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
    try {
      for (const phone of [false,true]) {
        const lang = phone ? 'cs' : 'en', theme = svg === phone ? 'dark' : 'light'
        const viewport = phone ? {width:390,height:844} : {width:1366,height:768}
        const page = await browser.newPage({viewport,locale:phone?'cs-CZ':'en-US',hasTouch:phone,isMobile:phone,reducedMotion:'reduce'})
        page.setDefaultTimeout(45000)
        page.on('pageerror',e=>errors.push(e.message))
        const get = name => page.getByTestId(name)
        const params = () => new URLSearchParams(new URL(page.url()).hash.slice(1))
        const pins = get('figure-pawn')
        const ready = async () => {
          await pins.nth(1).waitFor()
          if (!svg) await page.waitForFunction(()=>window.__maps?.length===2 && window.__maps.every(m=>m.loaded()))
          assert.equal(await pins.count(),2)
          assert.deepEqual(await pins.evaluateAll(p=>p.map(e=>e.dataset.side)),['A','B'])
        }
        const snap = name => page.screenshot({path:shots+'/observers-'+name+'-'+lang+'-'+theme+'.jpg',quality:88})
        const checkFit = async () => {
          const sizes = await page.locator('.maps .pane').evaluateAll(elements=>elements.map(e=>e.getBoundingClientRect().height))
          assert.equal(sizes.length,2)
          assert.ok(Math.min(...sizes) >= (phone?235:450))
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
          for (const pin of await pins.all()) assert.ok(await pin.evaluate(el=>{
            const b = el.getBoundingClientRect(), pane = el.closest('.pane').getBoundingClientRect()
            return b.left >= pane.left && b.right <= pane.right && b.top >= pane.top && b.bottom <= pane.bottom
          }), 'pin on its own map')
        }
        await page.addInitScript(({lang,theme})=>{
          localStorage.setItem('wtte-lang',lang)
          localStorage.setItem('wtte-theme',theme)
          localStorage.setItem('wtte-banner','closed')
          Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.shared=text}}})
        },{lang,theme})
        await page.goto(url+'#m=compare&p=rome&y=100&fg=12.5,41.9&rl=merchant&b=han-china&fgb=112.45,34.62&rlb=official')
        await ready()
        await checkFit()
        if (svg) await page.locator('.toast').waitFor({state:'hidden'})
        await snap('pair')
        if (!phone) {
          const pin = await pins.nth(1).boundingBox()
          const x = pin.x + pin.width/2, y = pin.y + pin.height/2
          await page.mouse.move(x,y)
          await page.mouse.down()
          await page.mouse.move(x-32,y+12,{steps:6})
          await page.mouse.up()
          await page.waitForURL(u=>new URLSearchParams(u.hash.slice(1)).get('fgb')!=='112.45,34.62')
          assert.equal(params().get('fg'),'12.5,41.9')
        }
        await get('edit-B').click()
        await get('observer-editor').waitFor()
        await snap('edit')
        assert.ok(await get('observer-editor').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
        await page.addScriptTag({path:createRequire(import.meta.url).resolve('axe-core')})
        const issues = await page.evaluate(async ()=>(await window.axe.run(document,{resultTypes:['violations']})).violations
          .filter(v=>['serious','critical'].includes(v.impact)).map(v=>[v.id,v.nodes[0].target]))
        assert.deepEqual(issues,[])
        await get('observer-role').selectOption('scholar')
        await get('observer-access').selectOption('connected')
        await get('observer-diffusion').check()
        await get('observer-evidence').selectOption('attested')
        await get('observer-editor').locator('.viewer-fields .viewer-actions input[type=checkbox]').uncheck()
        await page.locator('#observer-year').fill('947')
        await page.locator('#observer-year').press('Enter')
        await get('coordinates').locator('summary').click()
        await page.locator('[name=lon]').fill('52,340001')
        await page.locator('[name=lat]').fill('27,67')
        await get('coordinates').locator('button').click()
        await page.waitForURL(/fgb=52.340001/)
        assert.deepEqual(['fg','rl','y','yb','rlb','accessb','evb','kdb','kd'].map(k=>params().get(k)),
          ['12.5,41.9','merchant','100','947','scholar','connected','attested','1',null])
        await get('edit-A').click()
        await get('share-observers').click()
        const shared = page.url()
        assert.equal(await page.evaluate(()=>window.shared),shared)
        await page.reload()
        await ready()
        assert.equal(page.url(),shared)
        await get('edit-B').click()
        assert.equal(await get('observer-role').inputValue(),'scholar')
        await get('swap-observers').click()
        await page.waitForURL(/fgb=12.5/)
        assert.equal(params().get('y'),'947')
        assert.equal(params().get('kd'),'1')
        await get('copy-observer').click()
        await page.waitForURL(u=>new URLSearchParams(u.hash.slice(1)).get('fg')==='12.5,41.9')
        await get('observer-editor').locator('details:not(.coordinates) summary').click()
        await get('sync-role').check()
        await get('observer-role').selectOption('traveller')
        await page.waitForURL(/rlb=traveller/)
        await page.keyboard.press('Escape')
        await page.reload()
        await ready()
        assert.equal(params().get('sync'),'role')
        await get('compare-overlay').click()
        await page.waitForFunction(()=>document.querySelectorAll('.pane').length===1 && document.querySelectorAll('[data-testid=figure-pawn]').length===2)
        await get('compare-side').click()
        await ready()
        await get('figure-place-b').click()
        const map = page.locator(svg ? '.world > svg' : '.maplibregl-canvas').nth(1)
        const box = await map.boundingBox()
        await page.mouse.click(box.x+box.width*.62,box.y+box.height*.55)
        await page.waitForURL(u=>new URLSearchParams(u.hash.slice(1)).get('fgb')!=='12.5,41.9')
        assert.equal(params().get('fg'),'12.5,41.9')
        if (svg) {
          await page.goto(url+'#m=compare&y=1834&fg=100.5,13.75&fgb=100.5,13.75&rl=official&rlb=official&kdb=1')
          const target = '[data-geo=area-mid-atlantic]'
          await get('equal-earth').nth(1).locator(target).first().waitFor({state:'attached'})
          assert.equal(await get('equal-earth').first().locator(target).count(),0)
          await page.goto(url+'#m=compare&y=1882&fg=126.66,37.48&fgb=126.58,37.47')
          await get('compare-gap-B').waitFor()
          assert.equal(await get('compare-gap-A').count(),0)
          assert.equal(params().get('fgb'),'126.58,37.47')
          await page.locator('.toast').waitFor({state:'hidden'})
          await snap('coast')
          await get('edit-B').click()
          await get('move-nearby').click()
          await get('compare-gap-B').waitFor({state:'detached'})
          assert.equal(params().get('fg'),'126.66,37.48')
          await get('undo-nearby').click()
          await get('compare-gap-B').waitFor()
          assert.equal(params().get('fgb'),'126.58,37.47')
        }
        await page.goto(url+'#p=greek&y=100&m=known&fg=12.5,41.9&fgp=rome')
        await get('figure-status').waitFor({state:'attached'})
        await page.waitForURL(u=>!new URLSearchParams(u.hash.slice(1)).has('fgp'))
        assert.equal(await get('figure-status').getAttribute('data-status'),'local')
        await page.close()
        console.log('PASS independent observers',lang,theme,svg?'SVG':'WebGL')
      }
    } finally { await browser.close() }
  }
  assert.deepEqual(errors,[])
} finally { await server.close() }
