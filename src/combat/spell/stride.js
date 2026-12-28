import * as T from 'three'
import {approach,sat,stream} from '../plan.js'
import {createRags} from './rags.js'
import {createSparks} from './sparks.js'
import {createStrands} from './strands.js'
import {flightTable} from './table.js'
import {createTrace} from './trace.js'

const linger=1.1,waist=.92,shortest=.9

// Whoever runs is a flight too: the body draws its element behind it, and the
// ground keeps the way for a moment. A step only leaves the mark, a dash tears.
export function createStride({group,c,plan,colors,tones}){
  if(c.motion!=='dash'&&c.motion!=='step')return null
  const dash=c.motion==='dash',{skin,compact}=c,v=new T.Vector3(),w=new T.Vector3()
  const rows=plan.beats.flatMap(b=>{
    const heading=v.fromArray(b.stance).sub(w.fromArray(b.from)).setY(0).clone(),far=heading.length()
    if(far<shortest)return []
    heading.normalize()
    const e={seed:Math.floor(stream(c.seed,b.i+391)()*9973),heading,side:new T.Vector3(-heading.z,0,heading.x),defense:'hit'}
    return [{e,b,launch:b.start,contact:b.ready,finish:b.ready,from:b.start,to:b.ready+linger,size:.62,
      at:(t,out)=>{out.fromArray(approach(b,t,c.motion).p);out.y+=waist;return out}}]
  })
  if(!rows.length)return null
  const root=new T.Group(),table=flightTable(rows)
  root.name='Spell stride'
  group.add(root)
  createTrace(root,table,tones,skin,{compact,wide:.8,pool:dash?.7:.35})
  createRags(root,table,tones,skin,{compact,share:dash?.75:.3,big:dash?1:.7})
  if(dash){
    createStrands(root,table,tones,skin,{compact,share:.8,far:1.15})
    createSparks(root,table,tones,skin,{compact,share:.5})
  }
  const {uHead,uWay,uMood}=table.uniforms
  return {root,table,update(t,light){
    for(const row of table.update(t)){
      const age=t-row.launch,u=sat(age/(row.contact-row.launch)),{slot}=row
      row.at(Math.min(t,row.finish),v)
      uHead.value[slot].set(v.x,v.y,v.z,age)
      uWay.value[slot].set(row.e.heading.x,row.e.heading.y,row.e.heading.z,1)
      // Fast at first, then the drag lets go of what it carries.
      const drag=Math.min(1,age*22)*(1-u)**.7
      uMood.value[slot].set(.35+.65*drag,.5+.5*drag,0,1)
      if(dash&&u<1)light?.(v,2.2*drag,colors[1],4)
    }
    root.visible=table.active.length>0
  }}
}
