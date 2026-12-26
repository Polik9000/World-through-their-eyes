import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import fs from 'node:fs'
const require = createRequire('/home/user/World-through-their-eyes/package.json')
const { chromium } = require('playwright')
const srv = spawn('npx',['vite','preview','--port','4180','--strictPort'],{cwd:'/home/user/World-through-their-eyes',stdio:'ignore'})
await new Promise(r=>setTimeout(r,3000))
const B='http://localhost:4180/'
const sc={
 rome:{h:'#p=rome&y=100&m=known',run:async p=>{await p.waitForTimeout(1500);await p.locator('button:has-text("Přiblížit doklady"), button:has-text("Fit evidence")').first().click();await p.waitForTimeout(3600)}},
 han:{h:'#p=han-china&y=100&m=known',run:async p=>{await p.waitForTimeout(1500);await p.locator('button:has-text("Přiblížit doklady"), button:has-text("Fit evidence")').first().click();await p.waitForTimeout(3600)}},
 cmp:{h:'#p=han-china&y=100&m=compare&b=rome&yb=100&lk=1&lay=overlay',run:async p=>{await p.waitForTimeout(4500)}},
 tl:{h:'#p=latin-europe&y=1000&m=known',run:async p=>{await p.waitForTimeout(1500);const inp=p.locator('.year-input').first();for(const y of ['1100','1200','1300','1400','1491']){await inp.fill(y);await inp.press('Enter');await p.waitForTimeout(900)};await p.waitForTimeout(1000)}},
 jour:{h:'#p=marco-polo&y=1271&m=journey&j=marco-polo-1271-1295&jt=1271',run:async p=>{await p.waitForTimeout(800);await p.locator('button:has-text("▷")').first().click().catch(()=>{});await p.waitForTimeout(5500)}},
 evid:{h:'#p=greek&y=-300&m=known&f=palibothra',run:async p=>{await p.waitForTimeout(4500)}},
}
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
fs.mkdirSync('/tmp/w/vid',{recursive:true})
let meta={}
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean)
const old=fs.existsSync('/tmp/w/vid/meta.json')?JSON.parse(fs.readFileSync('/tmp/w/vid/meta.json')):{}
for(const lang of ['cs','en']) for(const [k,s] of Object.entries(sc)){ if(ONLY.length&&!ONLY.includes(k))continue;
  const t0=Date.now()
  const ctx=await b.newContext({viewport:{width:1920,height:1080},recordVideo:{dir:'/tmp/w/vid/tmp',size:{width:1920,height:1080}}})
  await ctx.addInitScript(l=>{localStorage.setItem('wtte-intro','1');localStorage.setItem('wtte-lang',l)},lang)
  const p=await ctx.newPage(); await p.goto(B+s.h); await p.waitForTimeout(4500)
  const ss=(Date.now()-t0)/1000; await s.run(p); const dur=(Date.now()-t0)/1000-ss
  const v=p.video(); await ctx.close(); await v.saveAs(`/tmp/w/vid/${k}-${lang}.webm`)
  meta[`${k}-${lang}`]={ss,dur}; console.log(k,lang,ss.toFixed(1),dur.toFixed(1))
}
fs.writeFileSync('/tmp/w/vid/meta.json',JSON.stringify({...old,...meta})); await b.close(); srv.kill()
