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
  assert.deepEqual(errors,[])
} finally { await browser.close(); await server.close() }
