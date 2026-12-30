// Optional documentation captures. Run against a finished production build.
import { mkdir } from 'node:fs/promises'
import { preview } from 'vite'
import { chromium } from 'playwright'
const context=process.argv.includes('--context')
const dir = process.env.SHOTS || (context ? 'docs/audits/worldview-context' : 'docs/audits/worldview-2')
const server = await preview({ preview: { host:'127.0.0.1', port:4210 } })
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--disable-webgl']})
const base = server.resolvedUrls.local[0]+'#m=worldview&'
const takes = context ? [
  ['rome',1366,820,'en','light','fg=12.5,41.9&y=100&rl=merchant'],
  ['prague',390,844,'cs','light','fg=14.42,50.08&y=1400&rl=scholar'],
  ['bamum',1366,800,'cs','dark','fg=10.9,5.73&y=1916'],
  ['ebon',390,844,'cs','dark','fg=168.72,4.63&y=1958'],
  ['links',390,844,'cs','light','fg=108.94,34.26&y=100&rl=scholar'],
  ['catawba',1366,820,'en','dark','fg=-79.97,32.81&y=1721'],
  ['yuji',390,844,'cs','light','fg=108.94,34.26&y=1136&rl=scholar'],
] : [
  ['globe', 1440,900,'cs','dark','fg=11.08,49.45&y=1492&p=latin-europe&wv=behaim&wvm=2&kd=1'],
  ['probe', 1440,900,'en','dark','fg=11.08,49.45&y=1492&p=latin-europe&wv=behaim&wvm=2&wvx=1'],
  ['longitude',1440,960,'en','light','p=ptolemy&y=150&wv=med&wvm=2&wvd=3'],
  ['mobile',390,844,'cs','dark','fg=11.08,49.45&y=1492&p=latin-europe&wv=behaim'],
  ['city',390,844,'cs','light','fg=-99.13,19.43&y=1541&wv=mendoza&wvd=2'],
  ['rings',390,844,'en','dark','p=rome&y=400&wv=purana&wvd=2&wvs=6'],
  ['korea',1366,820,'cs','light','p=rome&y=1874&wv=cheonhado&wvm=2&wvd=3'],
]
try {
  await mkdir(dir,{recursive:true})
  for (const [name,width,height,lang,theme,hash] of takes) {
    const phone=width<600
    const page=await browser.newPage({viewport:{width,height}, hasTouch:phone, isMobile:phone, reducedMotion:'reduce'})
    await page.addInitScript(([l,t])=>{
      localStorage.setItem('wtte-lang',l)
      localStorage.setItem('wtte-theme',t)
      localStorage.setItem('wtte-banner','closed')
    },[lang,theme])
    await page.goto(base+hash,{waitUntil:'networkidle'})
    await page.getByTestId(name==='links'?'wv-relations':'wv-map').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    if (name==='city' || name==='korea') await page.getByTestId('wv-pins').click()
    await page.mouse.move(1,1)
    await page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:92,animations:'disabled'})
    console.log(name,page.url().split('#')[1])
    await page.close()
  }
} finally { await browser.close(); await server.close() }
