import * as T from 'three'
import {missilePoint,missedTail} from '../../flight.js'
import {furrowPoint} from '../../furrows.js'
import {flightPhase,sat,smooth} from '../../plan.js'
import {createCrystals} from '../crystals.js'
import {createMass} from '../mass.js'
import {createRags} from '../rags.js'
import {createSparks} from '../sparks.js'
import {flightTable} from '../table.js'
import {createTrace} from '../trace.js'
import {createCrescents} from './crescent.js'
import {createBlades} from './masses.js'

const linger=1.7

// A cut that left the blade and goes on alone. A cross is two of them, a rift
// stands upright and ploughs the floor, furrows are a whole rake of rifts.
export function createWaves({group,c,plan,colors,tones}){
  const {skin,compact,variant}=c,furrows=variant==='furrows',shape=furrows?'rift':c.wave,rift=shape==='rift'
  const root=new T.Group()
  root.name='Spell waves'
  group.add(root)
  const rows=[]
  for(const e of plan.events){
    if(e.secondary)continue
    const b=plan.beats[e.beat],finish=e.contact+(e.defense==='evade'?missedTail:0)
    const at=furrows?(t,out)=>furrowPoint(e,t,Math.min(1.05,.05+(.87+.28*e.radius)*.8),out):(t,out)=>missilePoint(e,'wave',t,out)
    const size=furrows?.62*e.radius:e.radius
    const row={e,b,launch:e.launch,contact:e.contact,finish,from:e.launch,to:finish+linger,size,at}
    for(const side of shape==='cross'?[1,-1]:[1])rows.push({...row,side,key:811+side,
      tilt:(rift?Math.PI*.5:shape==='cross'?side*.83:b.tilt)+e.roll*(rift?.35:.7)+(furrows?e.fan*.35:0)})
  }
  const table=flightTable(rows),tilt={value:Array.from({length:table.slots},()=>new T.Vector4())}
  const turning=variant==='spiral',swaying=variant==='sway',options={compact}
  createTrace(root,table,tones,skin,{compact,wide:rift?.62:1.05,low:rift?1.5:1})
  createMass(root,table,tones,skin,{compact,blade:createBlades(tilt)})
  // A blade that turns over leaves its face standing where it has been.
  if(turning||swaying)createCrescents(root,table,tilt,tones,skin,{compact,ghosts:turning?6:5,every:turning?.13:.16,last:.5})
  if(skin==='ice'||skin==='eclipse')createRags(root,table,tones,skin,{compact,share:.35,big:rift?.7:.9})
  createSparks(root,table,tones,skin,{compact,share:rift?1.5:1})
  // Where a standing cut goes through the floor, the floor answers.
  if(rift){
    const count=compact?24:furrows?46:60
    // Ice raises its own kind, everything else breaks the stone it crosses.
    const stone=skin==='ice'?tones:{...tones,uShade:{value:new T.Color('#14161c')},uBody:{value:new T.Color('#2b2d35')},uEdge:{value:new T.Color('#4b4d57')},uCore:tones.uBody}
    createCrystals(root,table,stone,{stand:'furrow',beds:count,count})
  }
  const p=new T.Vector3(),q=new T.Vector3()
  function update(t,b,muzzle,light){
    for(const row of table.update(t)){
      const {e,slot}=row,{uHead,uWay,uMood}=table.uniforms,age=t-row.launch,u=flightPhase(e,t)
      row.at(t,p)
      row.at(Math.min(t+.006,row.finish),q)
      q.sub(p)
      if(q.lengthSq()<1e-9)q.copy(e.heading)
      q.normalize()
      uHead.value[slot].set(p.x,p.y,p.z,age)
      uWay.value[slot].set(q.x,q.y,q.z,1)
      // Three quarters of the width are there in the first two frames.
      const open=1-.72*Math.exp(-age*34)-.28*Math.exp(-age*7)
      uMood.value[slot].set(Math.max(.05,open)*(1+.1*smooth(u)),1+.55*Math.exp(-age*11)+.25*u*u,u,1)
      tilt.value[slot].set(row.tilt,turning?row.side*Math.PI*2:swaying?.5*Math.sin(6.2832*u):0,rift?.48:.73,rift?1.7:1.5)
      // The light sits in the body, behind its edge.
      if(t<row.finish&&row.side>0)light?.(p.addScaledVector(q,-.35),(4.2+2*e.radius)*(furrows?.45:1)*sat(age*30),colors[1],7)
    }
    root.visible=table.active.length>0
  }
  return {root,table,update}
}
