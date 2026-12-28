import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire('/home/user/World-through-their-eyes/package.json')
const { chromium } = require('playwright')
const PORT=4177, BASE=`http://localhost:${PORT}/World-through-their-eyes/`
const srv = spawn('npx',['vite','preview','--port',String(PORT),'--strictPort'],{cwd:'/home/user/World-through-their-eyes',stdio:'ignore'})
let base=BASE
for(let i=0;i<60;i++){try{const r=await fetch(`http://localhost:${PORT}/`);if(r.ok||r.status==404){break}}catch{}await new Promise(r=>setTimeout(r,400))}
base=`http://localhost:${PORT}/`
console.log('base',base)
const jobs=JSON.parse(process.argv[2])
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
for(const lang of ['cs','en']) for(const j of jobs){
  const vp=j.m?{width:390,height:844}:{width:1920,height:1080}
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:j.m?3:1})
  await ctx.addInitScript((l)=>{localStorage.setItem('wtte-intro','1');localStorage.setItem('wtte-lang',l)},lang)
  const p=await ctx.newPage(); await p.goto(base+j.hash); await p.waitForTimeout(j.wait??3500)
  await p.screenshot({path:`/tmp/w/shots/${j.name}-${lang}.png`}); console.log(j.name,lang,await p.evaluate(()=>location.hash))
  await ctx.close()
}
await b.close(); srv.kill()
