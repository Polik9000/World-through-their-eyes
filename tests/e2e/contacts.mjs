// Contact publication audit. Follow every link in the contact reader through
// the production UI. Read expected source URLs independently from built data.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright'

const outDir = process.env.REVIEW_DIST || 'dist'
const data = JSON.parse(readFileSync(outDir+'/data/settlement.json', 'utf8'))
const contacts = data.channels.filter(c=>c.id && c.site)
const server = await preview({build:{outDir},preview:{host:'127.0.0.1',port:4198,strictPort:true}})
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-webgl']})
try {
  const page = await browser.newPage({viewport:{width:1366,height:768},locale:'en-US',reducedMotion:'reduce'})
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  await page.addInitScript(()=>{localStorage.setItem('wtte-lang','en');localStorage.setItem('wtte-intro','1')})
  await page.goto(server.resolvedUrls.local[0]+'#m=known&p=rome&y=100')
  const get=id=>page.getByTestId(id)
  for(const c of contacts) {
    await get('open-discover').click()
    await get('open-contacts').click()
    await get('contact-reader').locator('select').selectOption(c.id.split(':')[0])
    await get('visit-'+c.id).click()
    await page.waitForURL(u=>Number(new URLSearchParams(u.hash.slice(1)).get('y'))===c.from)
    await get('evidence-channel').first().waitFor()
    const names=await get('evidence-channel').locator('strong').allTextContents()
    assert.ok(names.includes(c.name.en),c.id+' did not surface its own evidence')
    const links=await get('evidence-links').locator('a').evaluateAll(as=>as.map(a=>a.getAttribute('href')))
    for(const id of c.refs) assert.ok(links.includes(data.bibliography[id].url),c.id+' lacks '+id)
    assert.ok(c.roles[await get('role-select').inputValue()],c.id+' uses a role with no baseline access')
    assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('fg'),c.site.lon+','+c.site.lat)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',contacts.length,'contact directions reached their sites, years, eligible roles and references')
} finally {
  await browser.close()
  await server.close()
}
