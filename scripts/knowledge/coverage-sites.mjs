// Development diagnostics. Run in each built checkout with the same candidate data directory as argument.
import {readFileSync} from 'node:fs'
import {openEngine,ROLES,known,strength} from './engines.mjs'
const read = f=>JSON.parse(readFileSync(process.argv[2]+'/'+f+'.json','utf8'))
const hubs=read('hubs'),audiences=read('audiences')
const sites={
  'greenland-pupils':[-45.5,60.98],'greenland-government':[-45.5,60.98],
  'tasman-east':[151.1,-33.85],'tasman-west':[174.76,-36.85],'hawaii-air':[-157.86,21.31],
  'japan-brazil':[135.19,34.69],'otago-gold':[170.5,-45.87],'victoria-gold':[144.96,-37.81],
  'italian-ports':[12.5,41.9],'shandong-labour':[117,36.66]
}
const e=await openEngine()
try {
 for(const classic of [true,false]){
  for(const a of [...hubs.slice(hubs.findIndex(h=>h.id==='cairo-mali')),...audiences.filter(a=>['manaus-wharf','timbuktu-gold'].includes(a.id))]){
   const [lon,lat]=sites[a.id]??[], pos=a.site??{lon,lat}
   const year=a.year??a.from
   for(const role of ROLES){
    const readAt=(evidence,access)=>e.observe(pos,year,role,{ctx:{...e.ctx,classic,access},evidence})
    const view=readAt('reconstruction','baseline')
    const targets=a.targets?.map(t=>'area-'+t)??a.claims.map(id=>e.ctx.index.atlas.claims.find(c=>c.id===id).featureId)
    const snapshot=o=>known(o).filter(([id])=>targets.includes(id)).map(([id,f])=>id+'='+strength(f)).sort()
    console.log(JSON.stringify({classic,id:a.id,role,year,eligible:a.role===role||!!a.roles?.[role],
      active:view?.channels.some(c=>c.id===a.id)||known(view).some(([,f])=>f.primary.claim.recon?.audienceId===a.id),
      visible:snapshot(view),strict:snapshot(readAt('attested','baseline')),restricted:snapshot(readAt('reconstruction','restricted'))}))
   }
  }
 }
} finally {await e.close()}
