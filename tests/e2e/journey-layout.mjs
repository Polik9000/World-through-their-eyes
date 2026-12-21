// A button can exist in the DOM but still be hundreds of pixels from its stop.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright'

const journeys = JSON.parse(readFileSync('public/data/journeys.json','utf8'))
const server = await preview({ preview: { host: '127.0.0.1', port: 4196 } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] })
try {
  let total = 0
  for (const [i,j] of journeys.entries()) {
    const [width,height] = [[390,844],[1366,768],[844,390],[320,640],[768,1024]][i%5]
    const page = await browser.newPage({ viewport:{width,height}, reducedMotion:'reduce',
      locale:'cs-CZ',hasTouch:width<900,isMobile:width<900 })
    await page.addInitScript(()=>{localStorage.setItem('wtte-lang','cs');localStorage.setItem('wtte-intro','1')})
    const t = i === 0 ? 1280 : j.startYear
    await page.goto(server.resolvedUrls.local[0]+'#m=journey&p='+j.perspectiveId+'&j='+j.id+'&jt='+t)
    await page.waitForFunction(count => document.querySelectorAll('button.jstop').length === count &&
      window.__maps?.[0]?.loaded() && !window.__maps[0].isMoving(), j.stops.length)
    await page.waitForLoadState('networkidle')
    const result = await page.evaluate(stops=>{
      const map = window.__maps[0], frame = map.getContainer().getBoundingClientRect()
      const errors = [...document.querySelectorAll('button.jstop')].map(button=>{
        const stop = stops.find(s=>s.id===button.dataset.stop)
        const box = button.getBoundingClientRect(), pt = map.project(stop.coordinates)
        return Math.hypot(box.x+box.width/2-frame.x-pt.x,box.y+box.height/2-frame.y-pt.y)
      })
      const play = document.querySelector('[data-testid=j-play]').getBoundingClientRect()
      const panel = document.querySelector('.dossier').getBoundingClientRect()
      return { drift:Math.max(...errors), map:Math.round(frame.height),
        playVisible:play.bottom<=innerHeight+1 && play.top>=panel.top && play.right<=innerWidth+1,
        overflow:document.documentElement.scrollWidth-innerWidth,
        covered: Math.min(frame.bottom,panel.bottom)-Math.max(frame.y,panel.y)>1 &&
          Math.min(frame.right,panel.right)-Math.max(frame.x,panel.x)>1 }
    },j.stops)
    console.log(j.id,width,result)
    assert.ok(result.drift < 1.6, 'stop centres must match map.project to rounding precision')
    assert.ok(result.map>115 && !result.covered && result.playVisible && result.overflow<=0)
    if(i===0) {
      await page.getByTestId('j-next').tap()
      await page.waitForURL(u=>Number(new URLSearchParams(u.hash.slice(1)).get('jt')) > t)
      await page.locator('.sheet-close').tap()
      await page.getByTestId('open-index').tap()
      await page.getByTestId('j-range').waitFor()
    }
    total+=j.stops.length
    await page.close()
  }
  console.log('PASS',total,'projected stops and controls across',journeys.length,'journeys')
} finally {
  await browser.close()
  await server.close()
}
