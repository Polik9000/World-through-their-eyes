// Run after npm run build. SHOTS=docs/audits/observer-atlas to refresh illustrations.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {preview} from 'vite'
import {chromium} from 'playwright'
const server=await preview({preview:{host:'127.0.0.1',port:4218}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-webgl']})
const dir=process.env.SHOTS || 'test-results'
mkdirSync(dir,{recursive:true})
const errors=[]
try {
  for(const [width,height,lang,indices] of [[320,680,'cs',[0]],[390,844,'cs',[3,1,2,4,5,6]],[1366,820,'en',[7,8,9,10,11]]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600,locale:lang,reducedMotion:'reduce'})
    page.on('pageerror',e=>errors.push(e.message))
    const get=id=>page.getByTestId(id)
    const shot=async name=>{
      await page.evaluate(()=>document.fonts.ready)
      await page.screenshot({path:dir+'/'+name+'.jpg',quality:87,animations:'disabled'})
    }
    await page.addInitScript(lang=>{
      localStorage.setItem('wtte-lang',lang)
      localStorage.setItem('wtte-projection','world')
      localStorage.setItem('wtte-theme',lang==='cs'?'dark':'light')
    },lang)
    page.setDefaultTimeout(60000)
    await page.goto(server.resolvedUrls.local[0])
    for(const i of indices){
      if(i!==indices[0]) await get('open-discover').click()
      await get('observer-example').selectOption(String(i))
      const [year]= (await get('observer-example').locator('option:checked').innerText()).split(' ')
      if(i===3) await shot('welcome')
      await get('start-observer').click()
      await get('figure-worldview').waitFor()
      await page.waitForFunction(year=>{
        const q=new URLSearchParams(location.hash.slice(1))
        return q.has('fg') && q.get('y')===year
      },year)
      const hash=()=>new URLSearchParams(new URL(page.url()).hash.slice(1))
      console.log(width,i,hash().get('fg'),year,hash().get('rl'))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      const box=await get('figure-worldview').boundingBox()
      assert.ok(box.x>=0 && box.x+box.width<=width)
      if(i===0){
        await get('figure-details-toggle').click()
        await get('figure-outside').locator('summary').click()
        assert.ok(await get('figure-outside').locator('li').count()>0)
        await shot('rome')
      }
      if(i===3 || i===8){
        if(await get('figure-details-toggle').getAttribute('aria-expanded')==='false') await get('figure-details-toggle').click()
        await get('figure-who').waitFor()
        if(i===3) {
          await page.getByRole('button',{name:'Přiblížit doklady',exact:true}).click()
          await get('figure-pawn').waitFor()
          await get('figure-panel').locator('.fig-report').first().waitFor()
        }
        await shot(i===3?'samarkand':'prague')
        const before=hash()
        await page.reload()
        await get('figure-worldview').waitFor()
        for(const key of ['fg','y','rl']) assert.equal(hash().get(key),before.get(key))
      }
      if(i===11){
        if(await get('figure-details-toggle').getAttribute('aria-expanded')==='false') await get('figure-details-toggle').click()
        const chips=get('figure-continents').getByRole('button')
        assert.equal(await chips.count(),7)
        await chips.first().click()
        await page.waitForFunction(()=>new URLSearchParams(location.hash.slice(1)).get('f')?.startsWith('area-horizon-'))
        await page.locator('.dossier').waitFor()
        assert.equal(await get('figure-details-toggle').getAttribute('aria-expanded'),'false')
        await shot('evidence')
      }
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
} finally {await browser.close();await server.close()}
