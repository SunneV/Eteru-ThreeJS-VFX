// Editor data of the volley kind: its own panel (ui/volley.js), saved
// fields, the target shield and its live status.
import {shotPlan,integrityAt,hasTarget,guided} from './plan.js'
import {arrowTypes,payloadTypes,targets,releases,fieldTypes,arsenalDefaults,formations} from './catalog.js'

// [label, min, max, step, unit] of the numeric volley controls.
const ranges={
  count:['Projectiles',1,24,1,''],interval:['Interval',0,.25,.005,' s'],
  aimX:['Target X',-1.07,1.07,.01,'%'],aimY:['Target Y',-1.07,1.07,.01,'%'],
  lob:['Flight arc',0,1.42,.02,'%'],spread:['Spread',0,1,.01,'%'],
  damagePerHit:['Damage per hit',.05,1.25,.01,'%'],woundRadius:['Damage radius',.2,1.8,.01,' m'],
  healing:['Recovery / s',0,1,.01,'%'],flightSpeed:['Projectile speed',.5,2.4,.05,'×']
}
const fields={arrow:arrowTypes,payload:payloadTypes,aim:targets,cadenceMode:releases,target:fieldTypes}
// Hits, passes and local shield health at local time `local`.
function status(s,local){
  const paths=shotPlan(s)
  let now=paths[0],count=0,passed=0
  for(const p of paths){
    if(local+1e-6<p.hit)break
    now=p
    if(p.passes)passed++;else count++
  }
  return {count,passed,health:Math.round(100*integrityAt(s,local+1e-6,...now.uv as [number,number]))}
}
function parse(s,data){
  if(Object.hasOwn(formations,data.pattern))s.pattern=data.pattern
  s.count=Math.round(s.count)
  for(const [key,allowed] of Object.entries(fields))if(allowed.includes(data[key]))s[key]=data[key]
}
export const volleyControls={panel:true,rigid:true,count:true,keys:Object.keys(arsenalDefaults),options:fields,ranges,patterns:formations,
  active:hasTarget,guided,status,parse}
