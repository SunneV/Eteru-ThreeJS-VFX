// Editor data of the volley kind: its own panel (ui/volley.js), saved
// fields, the target shield and its live status.
import {shotPlan,integrityAt,hasTarget,guided} from './plan.js'
import {arrowTypes,targets,releases,fieldTypes,arsenalDefaults,formations} from './catalog.js'

const fields={arrow:arrowTypes,aim:targets,cadenceMode:releases,target:fieldTypes}
// Hits, passes and local shield health at local time `local`.
function status(s,local){
  const paths=shotPlan(s)
  let now=paths[0],count=0,passed=0
  for(const p of paths){
    if(local+1e-6<p.hit)break
    now=p
    if(p.passes)passed++;else count++
  }
  return {count,passed,health:Math.round(100*integrityAt(s,local+1e-6,...now.uv))}
}
function parse(s,data){
  if(Object.hasOwn(formations,data.pattern))s.pattern=data.pattern
  s.count=Math.round(s.count)
  for(const [key,allowed] of Object.entries(fields))if(allowed.includes(data[key]))s[key]=data[key]
}
export const volleyControls={panel:true,rigid:true,count:true,keys:Object.keys(arsenalDefaults),options:fields,patterns:formations,
  active:hasTarget,guided,status,parse}
