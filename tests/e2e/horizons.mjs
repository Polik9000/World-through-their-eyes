import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const server = await preview({ preview: { host:'127.0.0.1', port:4194 } })
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--disable-webgl']})
const errors = []
try {
  for (const phone of [false,true]) {
    const page = await browser.newPage({ viewport:phone?{width:360,height:800}:{width:1366,height:768},
      hasTouch:phone,isMobile:phone,reducedMotion:'reduce',locale:phone?'cs-CZ':'en-US' })
    const get = name => page.getByTestId(name)
    page.on('pageerror', e=>errors.push(e.message))
    await page.addInitScript(lang=>localStorage.setItem('wtte-lang',lang),phone?'cs':'en')
    await page.goto(server.resolvedUrls.local[0])
    await get('start-observer').click()
    await get('figure-pawn').waitFor()
    await page.waitForURL(/fg=12.5%2C41.9/)
    const continents = page.locator('.world [data-geo^=area-horizon-]')
    assert.equal(await continents.count(),0)
    await get('expand-time').click()
    await get('timeline-scale').selectOption('modern')
    await get('quick-year-2000').click()
    await continents.first().waitFor()
    assert.equal(await continents.count(),7)
    assert.equal(await page.locator('.clock .tl-range').getAttribute('min'),'1800')
    const map = await page.locator('.world svg').first().boundingBox()
    console.log(phone?'phone':'desktop','observer SVG',map)
    assert.ok(map.height>175)
    const ticks = get('local-years').locator('i')
    const before = await ticks.count()
    assert.ok(before>5)
    if(phone) {
      // Pinch and pan the actual SVG, independent of the figure's drag tests.
      const svg=page.locator('.world svg').first(), world=get('equal-earth')
      const touch=await page.context().newCDPSession(page)
      const gesture=(type,offsets)=>touch.send('Input.dispatchTouchEvent',{type,
        touchPoints:offsets.map((dx,id)=>({id,x:map.x+map.width/2+dx,y:map.y+map.height*.64}))})
      await svg.press('Home')
      await gesture('touchStart',[-35,35])
      await gesture('touchMove',[-57,57])
      await gesture('touchMove',[-77,77])
      await gesture('touchEnd',[])
      await page.waitForFunction(()=>Number(document.querySelector('.world').dataset.zoom)>1.5)
      const box = await svg.getAttribute('viewBox')
      await gesture('touchStart',[0])
      await gesture('touchMove',[16])
      await gesture('touchMove',[34])
      await gesture('touchEnd',[])
      assert.notEqual(await svg.getAttribute('viewBox'),box)
      assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('fg'),'12.5,41.9')
      await svg.press('Home')
      assert.equal(Number(await world.getAttribute('data-zoom')),1)
      await touch.detach()
    }
    await page.locator('[data-geo=area-horizon-africa]').press('Enter')
    await get('knowledge-profile').waitFor({state:'attached'})
    assert.equal(await get('knowledge-profile').getAttribute('data-scope'),'Awareness')
    assert.ok(await get('evidence-links').locator('a').count()>=2)
    if(phone) await page.locator('.sheet-handle').click()
    await page.locator('.sheet-close').click()
    await get('figure-details-toggle').click()
    await get('horizon-summary').waitFor()
    await get('information-access').selectOption('restricted')
    assert.equal(await continents.count(),0)
    await get('information-access').selectOption('baseline')
    await get('evidence-attested').click()
    assert.equal(await continents.count(),0)
    assert.ok(await ticks.count()<before)
    await get('evidence-reconstruction').click()
    await get('figure-details-toggle').click()
    await get('open-settings').click()
    const form = get('coordinates')
    await form.locator('summary').click()
    await form.locator('[name=lat]').fill('90')
    await form.locator('[name=lon]').fill('-99,13')
    await form.locator('button').click()
    await form.getByRole('alert').waitFor()
    await form.locator('[name=lat]').fill('19,43')
    await form.locator('[name=lat]').press('Enter')
    await page.waitForURL(/fg=-99.13%2C19.43/)
    await get('expand-time').click()
    await get('quick-year-1492').click()
    await page.waitForURL(/y=1492/)
    assert.equal(await continents.count(),0)
    assert.equal(await page.locator('.tl-range').getAttribute('min'),'-2999')
    await page.addScriptTag({path:require.resolve('axe-core')})
    const accessibility = async () => {
      const issues = await page.evaluate(async ()=>(await window.axe.run(document,{resultTypes:['violations']})).violations
        .filter(issue=>['serious','critical'].includes(issue.impact)).map(issue=>[issue.id,issue.nodes[0].target]))
      assert.deepEqual(issues,[])
    }
    for (let i=0;i<2;i++) {
      if(i) await page.locator('.mast .utility button[title]').filter({hasText:/☼|☾/}).click()
      await get('open-layers').click()
      const contrast = await page.locator('.modes button[aria-pressed=true]').evaluate(button=>{
        const luminance = rgb => rgb.match(/\d+/g).slice(0,3).map(n=>n/255)
          .map(c=>c<=0.04045?c/12.92:((c+.055)/1.055)**2.4)
          .reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0)
        const bg = luminance(getComputedStyle(button).backgroundColor)
        return [button,button.querySelector('small')].map(e=>{
          const fg = luminance(getComputedStyle(e).color)
          return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)
        })
      })
      console.log('Selected mode contrast',contrast)
      assert.ok(contrast.every(x=>x>=4.5))
      if(!i) await page.keyboard.press('Escape')
    }
    await page.locator('[data-mode=worldview]').click()
    const work = get('worldview')
    await work.waitFor()
    const workLabel = get('wv-scope')
    await workLabel.waitFor()
    assert.match(await workLabel.innerText(),phone ? /rekonstrukce vybrané mapy.*beta/i : /map reconstruction.*beta/i)
    assert.match(await work.locator('.wv-limit').textContent(),phone ? /celé společnosti/ : /entire society/)
    for (const id of ['babylon','idrisi','kangnido','ptolemy','tupaia']) {
      await get('wv-select').selectOption(id)
      assert.equal(await work.getAttribute('data-witness'),id)
      await get('wv-map').waitFor()
      const size = await get('wv-map').boundingBox()
      assert.ok(size.height>115 && size.width>200,JSON.stringify(size))
      const reads = new Set()
      for(const pin of [1,2,3]) {
        await get('wv-point-'+pin).click()
        reads.add(await get('wv-reading').textContent())
      }
      assert.equal(reads.size,3)
      assert.ok(await get('wv-sources').locator('a').count()>0)
      await get('wv-modern').click()
      assert.equal(await work.getAttribute('data-layer'),'modern')
      assert.equal(reads.has(await get('wv-reading').textContent()),false)
      await get('wv-historical').click()
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await accessibility()
    await get('wv-modern').click()
    await page.waitForURL(/wv=tupaia&wvm=1/)
    await page.reload()
    await work.waitFor()
    assert.equal(await work.getAttribute('data-witness'),'tupaia')
    assert.equal(await work.getAttribute('data-layer'),'modern')
    assert.ok(await workLabel.isVisible())
    await get('wv-return').click()
    await get('figure-pawn').waitFor()
    assert.equal(await page.locator('#year-a').inputValue(),'1492')
    assert.match(page.url(),/fg=-99.13%2C19.43/)
    await get('open-discover').click()
    await get('open-contacts').click()
    assert.ok(await get('contact-reader').locator('option').count()>=22)
    await get('visit-taino-return:hispaniola').click()
    await get('evidence-channel').first().waitFor()
    await page.waitForURL(/y=1494/)
    assert.equal(await get('knowledge-profile').getAttribute('data-support'),'Possible')
    const limit = phone ? /zapomněli/ : /forgot the place/
    assert.match(await get('channel-limit').textContent(),limit)
    // The end of a contact is not forgetting. Spaniards had settled among the Taíno, and the story goes on in the next year.
    const year = page.locator('#year-a')
    const go = async y => {
      await year.fill(String(y))
      await year.press('Enter')
      await page.waitForURL(u=>new URLSearchParams(u.hash.slice(1)).get('y')===String(y))
    }
    for (const y of [1500,1501]) {
      await go(y)
      await get('evidence-channel').first().waitFor({state:'attached'})
      assert.equal(await get('knowledge-profile').getAttribute('data-support'),'Possible')
    }
    // Calicut met Chinese ships until 1433. Ordinary people could remember them for one generation. Then the place is gone, with the reason,
    // and scrubbing back restores it.
    await page.goto(server.resolvedUrls.local[0]+'#y=1433&fg=75.78,11.25&f=area-south-china')
    if (phone) await page.locator('.sheet-close').click()
    if (!await get('diffusion-mode').isVisible()) await get('figure-details-toggle').click()
    assert.equal(await get('diffusion-mode').isChecked(),false)
    await get('diffusion-mode').check()
    await page.waitForURL(/kd=1/)
    await get('diffusion-badge').waitFor()
    assert.match(await get('diffusion-mode').locator('..').textContent(),phone ? /experimentální beta/ : /experimental beta/)
    await page.goto(server.resolvedUrls.local[0]+'#y=1433&fg=75.78,11.25&f=area-south-china&kd=1')
    for (const [y,reason,support] of [[1433,'lifeContact','modelled'],[1463,'lifeWitnesses','modelled'],[1464,'gapFadedGuess','modelled'],[1463,'lifeWitnesses','modelled']]) {
      await go(y)
      const line = get('knowledge-story').locator(`[data-fact=${reason}]`)
      await line.waitFor({state:'attached'})
      assert.equal(await line.getAttribute('data-support'),support)
      assert.ok(await get('knowledge-story').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      assert.equal(await get('estimate-gap').count(),y === 1464 ? 1 : 0)
      assert.equal(await page.locator('.world [data-geo=area-south-china]').count(),y === 1464 ? 0 : 1)
      if (y === 1464) assert.match(await line.textContent(),phone ? /Zdroj skončil v roce 1433.*jedinou generaci \(30 let\)/ : /source ended in 1433.*one generation \(30 years\)/)
    }
    await get('open-discover').click()
    await get('open-contacts').click()
    await get('contact-reader').locator('select').selectOption('lahaina-school')
    await get('visit-lahaina-school:lahaina').click()
    await page.waitForURL(/y=1840/)
    assert.equal(await get('knowledge-profile').getAttribute('data-scope'),'Awareness')
    assert.equal(await continents.count(),5)
    // The same Taíno zone and year on both sides. B lacks the site radius.
    const pair = server.resolvedUrls.local[0]+'#m=compare&p=rome&y=1494&b=local:taino&lay=side&fg=-72.2,19.65'
    await page.goto(pair)
    await get('equal-earth').nth(1).waitFor()
    const iberia = '[data-geo=area-iberia]'
    assert.equal(await get('equal-earth').first().locator(iberia).count(),1)
    assert.equal(await get('equal-earth').nth(1).locator(iberia).count(),0)
    for (const [options, expected] of [
      ['&bf=1',phone ? /B vychází/ : /B uses/],
      ['&ev=attested',phone ? /Pouze doložené/ : /Documented only/],
      ['&access=restricted',phone ? /omezeném přístupu/ : /Restricted access/],
    ]) {
      await page.goto(pair+'&f=area-iberia'+options)
      await page.waitForFunction(pattern=>new RegExp(pattern).test(document.querySelector('[data-testid=estimate-gap]')?.textContent),expected.source)
      assert.doesNotMatch(await get('estimate-gap').textContent(),limit)
    }
    await page.goto(pair+'&fgp=rome')
    await get('compare-scope').getByText(phone ? /A · prameny/ : /A · source records/).waitFor()
    assert.equal(await get('equal-earth').first().locator(iberia).count(),0)
    await page.close()
  }
  assert.deepEqual(errors,[])
  console.log('PASS observer controls, timeline, references, contrast, five worldviews, reload, return and axe')
} finally { await browser.close(); await server.close() }
