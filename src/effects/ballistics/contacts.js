// One contact per landing projectile; breaches of a shield blast.
import {shotPlan,hasTarget,planIntegrity,guided} from './plan.js'

export function volleyContacts(s){
  const events=[],paths=shotPlan(s)
  const count=paths.length,projected=guided(s),barrier=hasTarget(s)
  for(const p of paths){
    if(p.passes)continue
    const breach=barrier&&planIntegrity(paths,s,p.hit,p.uv[0],p.uv[1])<=0
    const type=breach?'blast':s.element==='Woda'?'splash':s.element==='Ziemia'?'quake':'impact'
    const dx=p.end[0]-p.p2[0],dy=p.end[1]-p.p2[1],d=Math.hypot(dx,dy)||1
    const power=(breach?1.26:s.arrow==='bolt'||type==='quake'?.88:.59)/Math.sqrt(1+count*.18)
    events.push({at:p.hit/s.duration,type,power,span:breach?.31:Math.min(.2,.099+1.1*(s.interval||0)),
      x:projected?dx/d:.75,y:projected?dy/d:s.pattern==='rain'?-.97:0,
      index:p.i,point:projected?p.end:undefined,breach})
  }
  return events
}
