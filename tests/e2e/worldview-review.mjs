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
    const works = await select.locator('option').evaluateAll(options=>options.map(o=>o.value))
    assert.equal(works.length,10)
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
