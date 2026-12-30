// Optional release review. Keep timings out of the pass/fail criteria.
// Run after npm run build. A fresh page keeps the data notice on screen.
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright'

const sizes = [[320,568],[360,800],[390,844],[412,860],[568,320],[696,690],[768,1024],[812,375],
  [900,700],[901,621],[960,660],[1024,720],[1190,720],[1191,715],[1280,720],[1366,768],[1600,900]]
const server = await preview({ preview:{host:'127.0.0.1',port:4219} })
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--disable-webgl']})
const href = server.resolvedUrls.local[0] + '#m=worldview&wv=behaim&wvm=2'
try {
  let checked = 0
  for (const lang of ['en','cs']) {
    const page = await browser.newPage()
    await page.addInitScript(l=>localStorage.setItem('wtte-lang',l),lang)
    await page.goto(href)
    const root = page.getByTestId('worldview')
    const select = page.getByTestId('wv-select')
    await select.waitFor()
    const works = await select.locator('option:not([value="relations"])').evaluateAll(options=>options.map(o=>o.value))
    assert.equal(works.length,16)
    for (const id of works) {
      await select.selectOption(id)
      if (id==='behaim') await page.getByTestId('wv-probe').click()
      for (const [width,height] of sizes) {
        await page.setViewportSize({width,height})
        const check = await root.evaluate(el=>{
          const rect = selector=>el.querySelector(selector).getBoundingClientRect()
          const boxes = [el,...el.querySelectorAll('.wv-maps,.wv-figure,.wv-nav,.wv-canvas,.wv-header,.wv-choices,.wv-instrument,.wv-time,.wv-notes')]
          const views = Array.from(el.querySelectorAll('.wv-sheet'),v=>[v.offsetWidth,v.offsetHeight])
          return {
            overflow:boxes.filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.className),
            outside:document.documentElement.scrollWidth>innerWidth+1,
            overlap:Math.max(rect('.wv-maps').bottom,rect('.wv-credit').bottom) > rect('.wv-time').top+1,
            views,
          }
        })
        const info = JSON.stringify({lang,id,width,height,check})
        assert.ok(!check.outside && !check.overlap && !check.overflow.length,info)
        assert.ok(check.views.length===2 && check.views.every(([w,h])=>w>=150 && h>=100),info)
        checked++
      }
    }
    await page.close()
  }
  console.log('PASS',checked,'paired layouts with the default notice')
  // Check real visits in both directions. The observer may have zero
  // entries or different counts, but changing roles must preserve the art.
  const visitor = await browser.newPage({viewport:{width:1366,height:800}})
  await visitor.addInitScript(()=>localStorage.setItem('wtte-lang','cs'))
  const get = id=>visitor.getByTestId(id)
  const sites = [['med',150],['idrisi',1154],['ptolemy',1482],['behaim',1492],['mendoza',1541],['tupaia',1769],['catawba',1721],['bamum',1916],['mattang',1958]]
  for (const [id,year] of sites) {
    await visitor.goto(server.resolvedUrls.local[0]+'#m=worldview&wv='+id+'&y=100&kd=1&p=rome')
    await get('wv-context').locator('summary').click()
    await get('wv-visit').click()
    await visitor.waitForURL(new RegExp('y='+year+'&m=known'))
    await get('figure-pawn').waitFor()
    if (await get('figure-details-toggle').getAttribute('aria-expanded') === 'false') await get('figure-details-toggle').click()
    await get('figure-who').waitFor()
    assert.equal(await get('figure-status').getAttribute('data-status'),'local')
    const link = new URL(visitor.url())
    const params = new URLSearchParams(link.hash.slice(1))
    assert.ok(params.has('fg'))
    assert.equal(params.get('kd'),'1')
    params.set('m','worldview')
    link.hash = params.toString()
    await visitor.goto(link.toString())
    await get('worldview').waitFor()
    assert.equal(await get('wv-context').getAttribute('data-match'),id)
    assert.equal(await get('worldview').getAttribute('data-witness'),id)
    await get('wv-context').locator('summary').click()
    await get('wv-counts').waitFor()
    const before = await get('wv-map').innerHTML()
    for (const role of ['commoner','merchant','traveller','official','scholar']) {
      await get('wv-role').selectOption(role)
      assert.equal(await get('wv-role').inputValue(),role)
      assert.equal(await get('wv-map').innerHTML(),before,id+' geometry changed for '+role)
    }
  }
  await visitor.close()
  console.log('PASS nine visits and five roles at each site')

  const page = await browser.newPage({viewport:{width:1440,height:900}})
  await page.goto(href+'&fg=11.08,49.45&y=1492&p=latin-europe')
  await page.getByTestId('wv-coast-now').waitFor()
  const measurements = await page.evaluate(async () => {
    const turn = document.querySelector('[data-testid=wv-turn]')
    const coast = document.querySelector('[data-testid=wv-coast-now]')
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set
    const frame = () => new Promise(resolve=>requestAnimationFrame(resolve))
    const times = []
    for (let i=-5; i<30; i++) {
      const t = performance.now()
      set.call(turn,i*3-80)
      turn.dispatchEvent(new Event('input',{bubbles:true}))
      await frame()
      if (i>=0) times.push(performance.now()-t)
    }
    const moving = coast.getAttribute('d').length
    const preview = coast.dataset.preview
    times.sort((a,b)=>a-b)
    return {medianToNextFrameMs:times[15],p95ToNextFrameMs:times[28],preview,moving}
  })
  const settled = page.locator('[data-testid=wv-coast-now][data-preview=false]')
  await settled.waitFor()
  const full = (await settled.getAttribute('d')).length
  console.log(browser.version(),{...measurements,full})
} finally { await browser.close(); await server.close() }
