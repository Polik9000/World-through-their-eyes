// Production-bundle regression checks. Uses the same Chromium override as run.mjs.
import { preview } from 'vite'
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const server = await preview({preview:{host:'127.0.0.1',port:4191}})
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']})
const hash = (pos,year,role='scholar',suffix='') => '#p=greek&m=known&fg='+pos+'&y='+year+'&rl='+role+suffix
const pawn = p => p.getByTestId('figure-pawn')
async function open(phone,projection='world') {
  const page = await browser.newPage({viewport:phone?{width:360,height:844}:{width:1280,height:800},hasTouch:phone,reducedMotion:'reduce'})
  page.setDefaultTimeout(45000)
  await page.addInitScript(({projection,phone})=>{
    if(phone)localStorage.setItem('wtte-lang','cs')
    localStorage.setItem('wtte-intro','1')
    localStorage.setItem('wtte-projection',projection)
    localStorage.setItem('wtte-banner','closed')
  },{projection,phone})
  await page.goto(url+hash('47.51,-18.88',1800))
  await pawn(page).waitFor()
  await page.waitForFunction(()=>document.querySelector('[data-testid=figure-who]')?.textContent.match(/Malagasy|Malgašové/))
  return page
}
async function audit(p) {
  await p.addScriptTag({path:require.resolve('axe-core')})
  const issues=await p.evaluate(async()=> (await window.axe.run(document,{resultTypes:['violations']})).violations.map(v=>[v.impact,v.id,v.nodes[0].target]))
  console.log('axe',issues)
  assert.deepEqual(issues,[])
}
async function drag(p,phone,mode) {
  const world = mode==='world'
  if(!world) {
    if(mode==='globe') { await p.getByTestId('open-layers').click(); await p.getByTestId('toggle-globe').click() }
    await p.evaluate(()=>window.__maps.at(-1).jumpTo({center:[47.51,-18.88],zoom:3}))
    await p.waitForFunction(globe=>window.__maps.at(-1).getProjection().type===(globe?'globe':'mercator'),mode==='globe')
  }
  await p.waitForTimeout(500)
  const snapshot=()=>p.evaluate(()=>{
    const r=document.querySelector('.maps').getBoundingClientRect()
    const svg=document.querySelector('.world>svg')
    const map=window.__maps?.at(-1)
    return [r.x,r.y,r.width,r.height,svg?.getAttribute('viewBox') ?? [map.getCenter().toArray(),map.getZoom()]]
  })
  const before=await snapshot()
  const b=await pawn(p).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2
  assert.ok(await p.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('[data-testid=figure-pawn]'),[x,y]),'pawn must be on top')
  const dx=world?(phone?14:32):100
  const touch=await p.context().newCDPSession(p)
  const send=(type,d=0)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+d,y}]})
  if(phone)await send('touchStart')
  else {await p.mouse.move(x,y);await p.mouse.down()}
  for(const d of [dx/2,dx,0,dx]) {
    if(phone)await send('touchMove',d)
    else await p.mouse.move(x+d,y)
    assert.deepEqual(await snapshot(),before)
    await p.waitForFunction(([expected])=>Math.abs(document.querySelector('[data-testid=figure-pawn]').getBoundingClientRect().x-expected)<3,[b.x+d],{timeout:4000})
    const actual=(await pawn(p).boundingBox()).x-b.x
    assert.ok(Math.abs(actual-d)<3,`${mode} ${phone} moved ${actual} instead of ${d}`)
  }
  if(phone)await send('touchEnd')
  else await p.mouse.up()
  await p.getByTestId('no-perspective').waitFor()
  await p.waitForTimeout(850)
  assert.deepEqual(await snapshot(),before)
  assert.ok(await p.getByTestId('figure-nearest').isVisible())
  assert.ok(await p.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('[data-testid=figure-pawn]'),[x+dx,y]),'pawn must stay on top after drop')
  // Start a second gesture with the ocean header mounted. Releasing it must
  // restore the original society without shifting the map or the camera.
  if(phone) {
    await send('touchStart',dx)
    await send('touchMove',dx/2)
    await send('touchMove',0)
    await send('touchEnd')
  } else {
    await p.mouse.down()
    await p.mouse.move(x,y,{steps:4})
    await p.mouse.up()
  }
  await p.waitForFunction(()=>document.querySelector('[data-testid=figure-who]')?.textContent.match(/Malagasy|Malgašové/),null,{timeout:5000})
  await p.waitForTimeout(850)
  assert.deepEqual(await snapshot(),before)
  const back=await pawn(p).boundingBox()
  assert.ok(Math.hypot(back.x-b.x,back.y-b.y)<3,'return drop drifted')
  console.log('coast',phone?'touch':'mouse',mode,decodeURIComponent(p.url()))
}
async function contacts(p) {
  for(const [pos,y,role,area] of [
    ['-100,47',1791,'merchant','british-isles'],['-100,34',1800,'merchant','iberia'],
    ['-75.16,39.95',1800,'traveller','british-isles'],
    ['-75.16,39.95',1800,'scholar','gaul-france'],['-71.08,42.35',1700,'merchant','british-isles'],
    ['-71.25,46.8',1700,'merchant','gaul-france'],['-38.5,-12.97',1800,'merchant','iberia']]) {
    await p.goto(url+hash(pos,y,role))
    const path=p.locator('[data-geo="area-'+area+'"] path').first()
    await path.waitFor({timeout:5000})
    assert.ok((await path.boundingBox()).width>1)
    assert.ok(Number(await path.getAttribute('fill-opacity'))>0)
    console.log('rendered',pos,y,role,area)
    await p.goto(url+hash(pos,y,role,'&ev=attested'))
    await path.waitFor({state:'detached',timeout:5000})
  }
  await p.goto(url+hash('47.51,-18.88',2026,'commoner'))
  await p.getByTestId('figure-details-toggle').click()
  const access=p.getByTestId('information-access')
  await access.selectOption('connected')
  await p.locator('[data-geo="area-british-isles"]').waitFor()
  await access.selectOption('restricted')
  await p.locator('[data-geo="area-british-isles"]').waitFor({state:'detached'})
  await audit(p)
}
try {
  const errors=[]
  for(const mode of ['world','detail','globe']) for(const phone of [false,true]) {
    let p
    try {
      p=await open(phone,mode==='world'?'world':'detail')
      await drag(p,phone,mode)
      if(mode==='world') {
        if(phone)await audit(p)
        else await contacts(p)
      }
    } catch(e) { console.error(mode,phone,e); errors.push(e) }
    finally {await p?.close()}
  }
  assert.equal(errors.length,0)
} finally { await browser.close(); await server.close() }
