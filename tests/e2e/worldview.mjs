import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { chromium } from 'playwright'
const require = createRequire(import.meta.url)
const server = await preview({ preview: { host:'127.0.0.1', port:4199 } })
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--disable-webgl']})
const errors = []
const works = ['babylon','strabo','med','purana','tripartite','yuji','idrisi','kangnido','ptolemy','behaim','mendoza','catawba','tupaia','cheonhado','bamum','mattang']
try {
  for (const [width,height,lang] of [[1440,900,'en'],[360,800,'cs']]) {
    const phone = width < 600
    const page = await browser.newPage({ viewport:{width,height}, hasTouch:phone, isMobile:phone, reducedMotion:'reduce' })
    page.setDefaultTimeout(12000)
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(l => localStorage.setItem('wtte-lang',l),lang)
    const get = name => page.getByTestId('wv-'+name)
    const root = page.getByTestId('worldview')
    const here = server.resolvedUrls.local[0]+'#m=worldview&fg=11.08,49.45&y=1492&p=latin-europe&kd=1'
    await page.goto(here)
    await root.waitFor()
    const active = () => root.getAttribute('data-witness')
    const coast = side => get('coast-'+side).getAttribute('d')
    const choose = id => get('select').selectOption(id)
    const fits = async () => {
      const bad = await root.evaluate(el => {
        const rect = sel => el.querySelector(sel).getBoundingClientRect()
        const boxes = Array.from(el.querySelectorAll('.wv-maps, .wv-nav, .wv-header, .wv-notes, .wv-instrument, .wv-time'))
        const overlap = phone => phone && (rect('.wv-maps').bottom > rect('.wv-time').top+1 ||
          rect('.wv-time').bottom > rect('.wv-choices').top+1)
        return {
          overflow: [el,...boxes].filter(b => b.scrollWidth>b.clientWidth+1).map(b=>b.className),
          overlap: overlap(innerWidth<=900 || innerHeight<=620),
          outside: document.documentElement.scrollWidth>innerWidth+1,
        }
      })
      assert.deepEqual(bad,{overflow:[],overlap:false,outside:false},width+'px '+await active()+' '+JSON.stringify(bad))
    }
    const axe = async () => {
      if (!await page.evaluate(()=>!!window.axe)) await page.addScriptTag({path:require.resolve('axe-core')})
      const violations=await page.evaluate(async ()=>(await window.axe.run(document,{resultTypes:['violations']})).violations
        .filter(issue=>['serious','critical'].includes(issue.impact)).map(issue=>[issue.id,issue.nodes[0].target,issue.nodes[0].failureSummary]))
      assert.deepEqual(violations,[])
    }
    assert.equal(await active(),'behaim')
    assert.equal(await get('context').getAttribute('data-match'),'behaim')
    await get('pair').click()
    await fits()
    await axe()
    await root.locator('.wv-cite').click()
    assert.equal(await get('sources').evaluate(d => d.open && d.querySelector('summary') === document.activeElement),true)
    await get('sources').locator('summary').click()
    const before = [await coast('then'),await coast('now')]
    const sheet = page.locator('.wv-sheet').first()
    if (phone) {
      await sheet.scrollIntoViewIfNeeded()
      const box = await sheet.boundingBox()
      const touch=await page.context().newCDPSession(page)
      for (const [type,dx] of [['touchStart',0],['touchMove',20],['touchMove',65],['touchEnd',null]]) {
        await touch.send('Input.dispatchTouchEvent',{type,touchPoints:dx==null?[]:[{x:box.x+box.width/2+dx,y:box.y+box.height*.7,id:1}]})
      }
      await touch.detach()
    } else await get('turn').press('ArrowRight')
    await page.waitForFunction(()=>document.querySelector('[data-testid=wv-turn]').value!=='-67')
    await get('coast-now').and(page.locator('[data-preview=false]')).waitFor()
    assert.notEqual(await coast('then'),before[0])
    assert.notEqual(await coast('now'),before[1])
    await sheet.press('Home')
    await get('coast-now').and(page.locator('[data-preview=false]')).waitFor()
    assert.equal(await coast('now'), before[1])
    await get('context').locator('summary').click()
    await get('role').selectOption('scholar')
    await get('counts').waitFor()
    await page.waitForURL(/rl=scholar/)
    assert.equal(await coast('then'),before[0])
    await get('context').locator('summary').click()
    await get('probe').click()
    await fits()
    const sample = async () => [await get('sample-then').getAttribute('data-land'),await get('sample-now').getAttribute('data-land')]
    assert.deepEqual(await sample(),['false','true'])
    await sheet.press('Home')
    for(let i=0;i<9;i++) await get('turn').press('ArrowRight')
    assert.deepEqual(await sample(),['true','false'])
    await get('probe').click()
    await get('point-2').click()
    await get('target').waitFor()
    await get('pins').click()
    assert.equal(await page.locator('.wv-pin').count(),0)
    await get('pins').click()
    await page.waitForURL(/wv=behaim&wvm=2&wvd=2/)
    await page.reload()
    await get('reference').waitFor()
    assert.equal(await get('point-2').getAttribute('aria-pressed'),'true')
    assert.equal(await root.getAttribute('data-layer'),'pair')
    assert.match(page.url(),/kd=1/)
    await get('target').waitFor()
    await sheet.press('+')
    assert.equal(await sheet.getAttribute('data-zoom'),'2')
    const view = await get('map').getAttribute('viewBox')
    await sheet.press('ArrowLeft')
    assert.notEqual(await get('map').getAttribute('viewBox'),view)
    await sheet.press('Home')
    assert.equal(await sheet.getAttribute('data-zoom'),'1')
    for (const id of works) {
      await choose(id)
      assert.equal(await active(),id)
      await fits()
      const size = await get('map').boundingBox()
      assert.ok(size.height>=110 && size.width>155,JSON.stringify({id,width,size}))
      for (const i of [1,2,3]) {
        await get('point-'+i).click()
        assert.equal(await get('point-'+i).getAttribute('aria-pressed'),'true')
        assert.ok((await get('reading').innerText()).length>40)
      }
      if (['purana','babylon','behaim','mendoza','cheonhado'].includes(id)) assert.equal(await get('target').count(),0)
      if (id === 'tupaia') assert.equal(await get('target').getAttribute('data-disputed'),'true')
      if (id === 'med') {
        const path = await coast('then')
        assert.notEqual(path,await coast('now'))
        await get('interval').selectOption('0')
        assert.match(await root.locator('output').innerText(),/25°.*14[.,]47°/)
        assert.equal(await coast('then'),path)
      }
      if (await get('alternate').count()) {
        const old = await get('map').innerHTML()
        await get('alternate').click()
        assert.notEqual(await get('map').innerHTML(),old)
        await fits()
        if (id === 'purana') {
          await get('ring').selectOption('0')
          assert.equal(await root.locator('.wv-pin').count(),2)
          assert.match(await get('reading').innerText(),/conjectural drawing|spekulativní kresba/i)
          await get('ring').selectOption('6')
          await page.reload()
          await get('ring').waitFor()
          assert.equal(await get('ring').inputValue(),'6')
          assert.equal(await get('alternate').getAttribute('aria-pressed'),'true')
        }
      }
    }
    await choose('med')
    if (phone) {
      await get('time').press('ArrowRight')
      assert.equal(await active(),'purana')
      await page.setViewportSize({width:320,height:640})
      for (const id of works) { await choose(id); await fits() }
      await page.setViewportSize({width:812,height:375})
      for (const id of ['behaim','med','mendoza']) { await choose(id); await fits() }
      await page.setViewportSize({width,height})
    } else {
      // A low laptop with the default data notice used to reduce each strip
      // to smaller than a single pin. Check both panes before dismissing it.
      for (const [w,h] of [[901,621],[1024,720],[1280,720]]) {
        await page.setViewportSize({width:w,height:h})
        await fits()
        for (const pane of ['map','reference']) {
          const box = await get(pane).boundingBox()
          assert.ok(box.height>=155 && box.width>=320,JSON.stringify({w,h,pane,box}))
        }
      }
      await page.setViewportSize({width,height})
      await root.locator('.wv-time button').nth(works.indexOf('idrisi')).click()
      assert.equal(await active(),'idrisi')
      await get('modern').click()
      await get('related').click()
      assert.equal(await root.getAttribute('data-layer'),'historical')
      await get('pair').click()
      assert.equal(await active(),'ptolemy')
    }
    await choose('med')
    await page.locator('.mast .utility button[title]').filter({hasText:/☼|☾/}).click()
    await axe()
    await get('return').click()
    await page.getByTestId('figure-pawn').waitFor()
    assert.equal(await page.locator('#year-a').inputValue(),'1492')
    assert.match(page.url(),/fg=11.08%2C49.45/)
    assert.match(page.url(),/rl=scholar/)
    assert.doesNotMatch(page.url(),/wv=/)
    await page.goto(server.resolvedUrls.local[0]+'#m=worldview&fg=-99.13,19.43&y=1325&wv=mendoza')
    await get('context').waitFor()
    assert.equal(await get('context').getAttribute('data-match'),'none')
    await get('context').locator('summary').click()
    await get('visit').click()
    await page.waitForURL(/y=1541&m=known/)
    await page.getByTestId('figure-pawn').waitFor()
    // A later codex is a retrospective analogy. No unrelated globe is
    // substituted on an unsupported date, or for an ocean placement.
    const visit = query=>page.goto(server.resolvedUrls.local[0]+'#m=worldview&'+query)
    await visit('fg=-99.13,19.43&y=1492')
    await get('fit').waitFor()
    assert.equal(await active(),'mendoza')
    assert.equal(await get('fit').getAttribute('data-kind'),'analogy')
    await get('show-relations').click()
    await get('place').first().waitFor()
    await get('year').fill('0')
    await get('year').press('Enter')
    assert.equal(await get('year').getAttribute('aria-invalid'),'true')
    await get('year').fill('1541')
    await get('year').press('Enter')
    await get('fit').waitFor()
    assert.equal(await get('fit').getAttribute('data-kind'),'work')
    await visit('fg=0,0&y=1492')
    await get('absence').waitFor()
    assert.equal(await get('map').count(),0)
    await visit('fg=108.94,34.26&y=100&rl=scholar')
    await get('next-places').waitFor()
    await axe()
    const first = await get('place').first().getAttribute('data-feature')
    await get('next-places').click()
    assert.notEqual(await get('place').first().getAttribute('data-feature'),first)
    await get('role').selectOption('merchant')
    await page.waitForURL(/rl=merchant/)
    await get('place').nth(1).click()
    const selected = await get('place').nth(1).getAttribute('data-feature')
    await get('inspect').click()
    await page.waitForURL(/m=known/)
    assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('f'),selected)
    await page.close()
    console.log('PASS Worldview',width,lang,'16 works, shared rotation, controls, context, links, layout and axe')
  }
  assert.deepEqual(errors,[])
} finally { await browser.close(); await server.close() }
