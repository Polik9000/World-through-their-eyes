// Exercise the production host guard with a local build. Never contact the live counter.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'
import { resolve, sep } from 'node:path'

const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--disable-webgl']})
const origin = 'https://polik9000.github.io'
const base = '/World-through-their-eyes/'
const root = resolve('dist')
try {
  for (const [width, height, locale, shared] of [
    [320,640,'cs',false], [390,844,'en',true], [844,390,'cs',true], [1280,760,'en',false],
  ]) {
    const ctx = await browser.newContext({locale, viewport:{width,height}, hasTouch:width<900, isMobile:width<900,
      permissions:['clipboard-write'], reducedMotion:'reduce'})
    const hits = [], errors = []
    await ctx.route('**/*', route => {
      const req = route.request(), url = new URL(req.url())
      if (url.hostname.endsWith('.goatcounter.com')) {
        hits.push({url, headers:req.headers()})
        return route.abort('blockedbyclient')
      }
      const path = resolve(root, url.pathname.slice(base.length) || 'index.html')
      if (url.origin !== origin || !url.pathname.startsWith(base) || !path.startsWith(root+sep)) return route.abort()
      return route.fulfill({path})
    })
    const page = await ctx.newPage()
    page.setDefaultTimeout(10000)
    page.on('pageerror', e => errors.push(e.message))
    const get = name => page.getByTestId(name)
    const click = name => get(name).click()
    const open = async () => { await click('open-settings'); await click('open-privacy') }
    const names = () => hits.map(h => h.url.searchParams.get('p'))
    if (width === 320) await page.addInitScript(()=>localStorage.setItem('wtte-theme','dark'))
    await page.goto(origin+base+(shared?'?secret=hidden#fg=14.42,50.08&y=1444&rl=merchant':''))
    await get('analytics-prompt').waitFor()
    await get('figure-pawn').first().waitFor()
    await page.evaluate(()=>document.fonts.ready)
    if (!shared) assert.ok(await get('figure-pawn').first().evaluate(pin=>{
      const r=pin.getBoundingClientRect()
      return pin.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }), 'Pin accessible with opt-in open')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.addScriptTag({path:createRequire(import.meta.url).resolve('axe-core')})
    const audit = async selector => {
      const failures = await page.evaluate(async selector=>(await window.axe.run(document.querySelector(selector))).violations
        .map(v=>[v.id,v.nodes[0].target]),selector)
      assert.deepEqual(failures,[])
    }
    await audit('.privacy-prompt')
    await click('privacy-details')
    await get('privacy-policy').waitFor()
    await audit('dialog')
    await page.keyboard.press('Escape')
    await click('analytics-deny')
    await get('role-select').selectOption('scholar')
    await page.reload()
    await get('figure-pawn').first().waitFor()
    assert.equal(await get('analytics-prompt').count(),0)
    await open()
    assert.deepEqual(hits,[])
    await click('analytics-allow')
    await page.keyboard.press('Escape')
    await get('role-select').selectOption('official')
    const period = page.waitForRequest(r => new URL(r.url()).searchParams.get('p') === 'period-1800-1899')
    await page.locator('#year-a').fill('1874')
    await page.locator('#year-a').press('Enter')
    await page.waitForURL(/y=1874/)
    await period
    await click('nav-compare')
    if (height < 500) await click('compare-exit')
    else await page.getByRole('button',{name:'Atlas',exact:true}).click()
    await click('figure-worldview')
    await get('wv-return').click()
    if(width>900) await page.locator('.mast-share').click()
    await open()
    await click('analytics-deny')
    await page.keyboard.press('Escape')
    await get('role-select').selectOption('traveller')
    await page.reload()
    await get('role-select').waitFor()
    assert.deepEqual(names(),[base,'role-official','period-1800-1899','use-compare','use-worldview',...(width>900?['link-copied']:[])])
    for(const {url,headers} of hits) {
      assert.equal(url.origin+url.pathname,'https://world-through-their-eyes.goatcounter.com/count')
      assert.equal(headers.referer, undefined)
      assert.equal(headers.cookie, undefined)
      assert.deepEqual([...url.searchParams.keys()],url.searchParams.get('p')===base?['p','rnd']:['p','rnd','e'])
    }
    assert.deepEqual(errors,[])
    console.log('PASS privacy',width,height,locale,names())
    await ctx.close()
  }
} finally { await browser.close() }
