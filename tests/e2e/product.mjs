// Main navigation, first visit and the reduced viewport of a phone during text entry.
// The latter is a layout simulation, not an operating-system keyboard.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {chromium} from 'playwright'
import {preview} from 'vite'

const server = await preview({base:'/World-through-their-eyes/',preview:{host:'127.0.0.1',port:4224}})
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-webgl']})
const errors = []
try {
  for (const [width,height,lang,theme] of [[320,640,'cs','dark'],[390,844,'cs','light'],[844,390,'en','light'],[1440,900,'en','dark']]) {
    const phone = width<900
    const page = await browser.newPage({viewport:{width,height},locale:lang,hasTouch:phone,isMobile:phone,reducedMotion:'reduce'})
    page.on('pageerror', e=>errors.push(e.message))
    await page.addInitScript(theme=>localStorage.setItem('wtte-theme',theme),theme)
    const get = name=>page.getByTestId(name)
    await page.goto(server.resolvedUrls.local[0])
    await get('intro').waitFor()
    await get('figure-pawn').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    const position = ()=>page.evaluate(()=>{
      const params = new URLSearchParams(location.hash.slice(1))
      return ['fg','y','rl'].map(key=>params.get(key))
    })
    assert.deepEqual(await position(),['66.97,39.65','660','merchant'])
    const pinVisible = () => get('figure-pawn').evaluate(pin=>{
      const r=pin.getBoundingClientRect()
      return pin.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })
    assert.ok(await pinVisible(), 'The current person must be draggable with the invitation open')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.addScriptTag({path:createRequire(import.meta.url).resolve('axe-core')})
    const audit = async () => {
      const violations=await page.evaluate(async ()=>(await window.axe.run(document,{resultTypes:['violations']})).violations
        .map(v=>[v.id,v.nodes[0].target]))
      assert.deepEqual(violations,[])
    }
    await audit()
    await get('intro-skip').click()
    const legend = page.locator('.legend-toggle')
    if (await legend.isVisible()) {
      await legend.click()
      const body = page.locator('.legend-body')
      await body.waitFor()
      await audit()
      await legend.focus()
      await page.keyboard.press('Tab')
      assert.ok(await body.evaluate(el=>document.activeElement===el))
      if (phone) {
        const panel = await body.boundingBox(), stage = await page.locator('.stage').boundingBox()
        assert.ok(panel.y >= stage.y && panel.x>=0 && panel.x+panel.width<=width,'Legend fits the map')
      }
      await legend.click()
      assert.equal(await page.locator('.legend-body').count(),0)
    }
    if(phone) {
      await get('open-layers').tap()
      await get('focus-map').tap()
      assert.ok((await page.locator('.maps').boundingBox()).height >= height-1, 'Focus mode fills the viewport')
      await page.locator('.exit-focus').tap()
      await get('open-layers').waitFor()
    }
    const wash = get('atlas-wash')
    assert.equal(await wash.count(),1)
    assert.equal(await wash.getAttribute('pointer-events'),'none')
    if(width===1440) {
      // Render two overlapping rectangles using the actual production filter.
      // Compare alpha, not screenshot colour (the basemap and grid vary).
      const [outside, edge, single, overlap, broad, corner, coast, water, island] = await wash.evaluate(async layer => {
        const ns = 'http://www.w3.org/2000/svg'
        const svg = document.createElementNS(ns,'svg')
        svg.setAttribute('width','320')
        svg.setAttribute('height','160')
        const filter = layer.previousElementSibling.querySelector('filter').cloneNode(true)
        filter.setAttribute('x','0')
        filter.setAttribute('y','0')
        filter.setAttribute('width','320')
        filter.setAttribute('height','160')
        const ink = layer.cloneNode(false)
        // A land boundary at x=30, open water above y=20, and a tiny island.
        const landFill = layer.querySelector('path').getAttribute('fill')
        ink.innerHTML = `<rect width="320" height="160" fill="black"/>
          <rect y="20" width="320" height="120" fill="${landFill}"/>
          <rect x="80" y="20" width="240" height="120" fill="red"/>
          <rect x="30" y="20" width="160" height="120" fill="red"/>
          <rect x="130" y="20" width="160" height="120" fill="red"/>
          <rect x="190" y="3" width="4" height="4" fill="red"/>`
        svg.append(filter,ink)
        const image = new Image()
        image.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width=320
        canvas.height=160
        const ctx = canvas.getContext('2d')
        ctx.drawImage(image,0,0)
        return [[27,80],[32,80],[90,80],[160,80],[306,80],[289,21],[100,20],[100,19],[192,5]].map(([x,y])=>ctx.getImageData(x,y,1,1).data[3])
      })
      assert.equal(outside,0)
      assert.ok(edge>0 && edge<single && single>165)
      assert.equal(single,overlap)
      assert.equal(broad,single)
      assert.equal(corner,single)
      assert.equal(coast,single)
      assert.equal(water,0)
      assert.equal(island,single)
    }
    const marks = page.locator('.territory > path:first-of-type')
    assert.ok(await marks.count()>0)
    assert.equal(await page.locator('.territory path[stroke-dasharray]').count(),0)
    assert.equal(await marks.evaluateAll(paths=>new Set(paths.map(p=>p.getAttribute('fill'))).size),1)
    if(width===390) {
      const current = await position()
      await get('open-settings').click()
      await get('map-pro').check()
      await page.keyboard.press('Escape')
      assert.equal(await wash.count(),0)
      await page.reload()
      await page.locator('.territory path[stroke-dasharray]').first().waitFor()
      assert.deepEqual(await position(),current)
      await get('open-layers').click()
      assert.equal(await get('map-pro').isChecked(),true)
      await get('map-pro').uncheck()
      await wash.waitFor({state:'attached'})
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('.territory path[stroke-dasharray]').count(),0)
    }
    await page.locator('.tl-range').press('ArrowRight')
    await page.waitForURL(/y=661/)
    const before = await position()
    await get('figure-worldview').click()
    await get('worldview').waitFor()
    await get('wv-return').click()
    await get('figure-pawn').waitFor()
    assert.deepEqual(await position(),before)
    if(width===390) {
      const year = page.locator('#year-a')
      await year.focus()
      await page.setViewportSize({width,height:420})
      assert.ok((await year.boundingBox()).y<380)
      assert.ok((await page.locator('.maps').boundingBox()).height>155)
      await year.fill('700')
      await year.press('Enter')
      await page.waitForURL(/y=700/)
      await year.blur()
      await page.setViewportSize({width,height})
      await page.locator('.compact-index').tap()
      await page.locator('.dossier').waitFor()
    }
    if(!phone) {
      await page.locator('.gazetteer li button').first().press('Enter')
      await get('evidence-preview').waitFor()
      await page.goto(server.resolvedUrls.local[0]+'#p=ptolemy&y=150&m=known')
      await page.waitForFunction(()=>document.querySelector('#year-a')?.value==='150')
      await page.locator('.keyline').focus()
      assert.ok(await page.locator('.keyline').evaluate(el=>document.activeElement===el))
      await audit()
    }
    console.log('PASS product',width,height,lang,theme)
    await page.close()
  }
  // End-to-end zoom across renderers, including the distinction between an
  // explicit detail preference and the temporary automatic detail view.
  const gpu = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  try {
    const page = await gpu.newPage({viewport:{width:1250,height:800},reducedMotion:'reduce'})
    page.on('pageerror', e=>errors.push(e.message))
    await page.goto(server.resolvedUrls.local[0]+'#p=rome&y=660&m=known&fg=66.97,39.65&rl=merchant')
    const get = name=>page.getByTestId(name)
    await get('figure-pawn').waitFor()
    const svg = page.locator('.world > svg')
    await svg.press('Home')
    for(let i=0;i<6;i++) await svg.press('+')
    const ready = ()=>page.waitForFunction(()=>window.__maps?.[0]?.loaded())
    await ready()
    const styles = ()=>page.evaluate(()=>{
      const m=window.__maps[0]
      return m.getSource('geo').serialize().data.features.map(f=>m.getFeatureState({source:'geo',id:f.properties.id}))
    })
    assert.ok(await page.evaluate(()=>!!window.__maps[0].getLayer('atlas-wash')))
    assert.ok((await styles()).some(s=>s.on && s.opacity>0 && s.fill===0))
    assert.ok((await styles()).every(s=>!s.pattern && !s.dashed))
    await get('open-layers').click()
    await get('map-pro').check()
    await page.keyboard.press('Escape')
    await page.waitForFunction(()=>{
      const m=window.__maps[0]
      return m.getSource('geo').serialize().data.features.some(f=>m.getFeatureState({source:'geo',id:f.properties.id}).dashed)
    })
    assert.ok(await page.evaluate(()=>!window.__maps[0].getLayer('atlas-wash')))
    assert.ok((await styles()).some(s=>s.on && s.fill>0))
    await page.evaluate(()=>window.__maps[0].zoomTo(1,{duration:0}))
    await svg.waitFor()
    const params = new URLSearchParams(new URL(page.url()).hash.slice(1))
    assert.equal(params.get('fg'),'66.97,39.65')
    assert.equal(params.get('rl'),'merchant')
    assert.equal(params.get('y'),'660')
    await get('open-layers').click()
    await get('projection-detail').click()
    await ready()
    await page.evaluate(()=>window.__maps[0].zoomTo(1,{duration:0}))
    await page.waitForTimeout(500)
    await page.locator('.maplibregl-canvas').waitFor()
    assert.deepEqual(errors,[])
    console.log('PASS automatic and manual zoom, PRO in WebGL, return with same observer')
  } finally { await gpu.close() }
  assert.deepEqual(errors,[])
} finally { await browser.close(); await server.close() }
