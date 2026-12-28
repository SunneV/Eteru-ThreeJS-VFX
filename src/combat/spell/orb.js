import * as T from 'three'
import {missilePoint,missedTail} from '../flight.js'
import {flightPhase,sat,smooth} from '../plan.js'
import {createArcs} from './arcs.js'
import {createAureole} from './aureole.js'
import {createHeart} from './body.js'
import {createCrystals} from './crystals.js'
import {createRags} from './rags.js'
import {createSparks} from './sparks.js'
import {createStrands} from './strands.js'
import {flightTable} from './table.js'
import {createTrace} from './trace.js'

const linger=1.75
const up=new T.Vector3(0,1,0)

// The other half of a pair: it flies the same way mirrored about the line
// between the staff and the target, so both leave and arrive together.
function mirrored(e,t,out){
  const u=flightPhase(e,t),k=Math.sin(Math.PI*u)
  missilePoint(e,'orb',t,out)
  const x=e.origin.x+(e.end.x-e.origin.x)*u,y=e.origin.y+(e.end.y-e.origin.y)*u,z=e.origin.z+(e.end.z-e.origin.z)*u
  const wave=.52*e.curve*Math.sin(2*Math.PI*u),rise=.52*k*(.47+e.curve)+.38*k
  out.set(2*(x+e.side.x*wave)-out.x,2*(y+rise+e.side.y*wave)-out.y,2*(z+e.side.z*wave)-out.z)
  if(e.defense==='evade'&&t>e.contact)out.addScaledVector(e.heading,(t-e.contact)*24)
  return out
}

// What a variant promises, told by the body itself. size, heat, unrest.
const tales={
  direct:()=>[1,1,0],
  // Climbs half asleep, holds its breath at the top and comes down awake.
  lob:u=>{
    const top=Math.exp(-(((u-.5)/.1)**2)),down=smooth((u-.52)/.2)
    return [.9-.2*top+.38*down,.5-.12*top+.95*down,down]
  },
  spiral:u=>[1+.12*Math.sin(u*9.42),1,0],
  orchard:()=>[1.05,1,0],
  // A fuse: the beats come closer and closer together.
  detonate:u=>{
    const beat=Math.max(0,Math.sin(6.2832*(1.5*u+4.5*u*u*u)))**3
    return [.86+.3*beat+.12*u,.62+.95*beat+.3*u,beat]
  },
  // A star that falls into itself: smaller, brighter, hungrier.
  supernova:u=>[1.32-.62*smooth(u*1.02),.75+1.25*u*u,u]
}

export function createOrbs({group,c,plan,colors,tones}){
  const {skin,compact,variant}=c,root=new T.Group()
  root.name='Spell orbs'
  group.add(root)
  const rows=[]
  for(const e of plan.events){
    if(e.secondary)continue
    const b=plan.beats[e.beat],finish=e.contact+(e.defense==='evade'?missedTail:0)
    const row={e,b,launch:e.launch,contact:e.contact,finish,from:b.ready,to:finish+linger,size:.6*e.radius,
      at:(t,out)=>missilePoint(e,'orb',t,out)}
    rows.push(row)
    if(variant==='spiral')rows.push({...row,twin:true,key:457,from:e.launch,size:row.size*.66,at:(t,out)=>mirrored(e,t,out)})
  }
  const table=flightTable(rows),hungry=variant==='supernova'
  if(skin==='ice')createCrystals(root,table,tones,{count:compact?14:30})
  else createHeart(root,table,tones,skin,{compact})
  const options={compact}
  createTrace(root,table,tones,skin,{compact,wide:1.15})
  if(skin!=='wind')createRags(root,table,tones,skin,options)
  createStrands(root,table,tones,skin,{compact,far:hungry?.7:1})
  if(skin==='light')createAureole(root,table,tones,options)
  createArcs(root,table,tones,skin,options)
  createSparks(root,table,tones,skin,{compact,share:variant==='detonate'?1.5:1})
  if(hungry&&skin!=='eclipse')createRags(root,table,tones,skin,{compact,as:'eclipse',big:1.1,name:'Infall'})
  if(variant==='orchard')createCrystals(root,table,tones,{stand:'orchard',beds:7,count:compact?35:63})
  const p=new T.Vector3(),q=new T.Vector3()
  function update(t,b,muzzle,light){
    for(const row of table.update(t)){
      const {e,slot}=row,{uHead,uWay,uMood}=table.uniforms,head=uHead.value[slot],mood=uMood.value[slot]
      const age=t-row.launch
      if(age<0){
        // It grows on the staff, is pressed together and waits for the hand.
        const wind=sat((t-row.b.ready)/(row.launch-row.b.ready)),held=smooth((wind-.8)/.13)
        const size=row.b===b?smooth(wind/.8)**1.5*(1-.36*held)*(1+.05*Math.sin(t*31)*wind):0
        head.set(muzzle.x,muzzle.y,muzzle.z,age)
        uWay.value[slot].set(e.heading.x,e.heading.y,e.heading.z,0)
        mood.set(size,.55+.75*wind*wind,wind,skin==='lunar'?.12*wind:wind*1.02)
        if(size>.01)light?.(p.copy(muzzle),2.6*wind*row.size,colors[1])
        continue
      }
      row.at(t,p)
      row.at(Math.min(t+.006,row.finish),q)
      q.sub(p)
      if(q.lengthSq()<1e-9)q.copy(e.heading)
      q.normalize()
      const u=sat(age/Math.max(.001,row.contact-row.launch)),[size,heat,unrest]=(tales[variant]??tales.direct)(u)
      // Let go, it springs open further than it needs and settles.
      const pop=1+.42*Math.exp(-age*9)*Math.cos(age*24)-.36*Math.exp(-age*30)
      head.set(p.x,p.y,p.z,age)
      uWay.value[slot].set(q.x,q.y,q.z,1)
      mood.set(size*pop,heat*(1+.7*Math.exp(-age*11)),unrest,skin==='lunar'?.12+.88*u:1)
      if(t<row.finish)light?.(p.addScaledVector(up,-.2),(3.4+3*row.size)*heat*(row.twin?.5:1),colors[1],5+3*row.size)
    }
    root.visible=table.active.length>0
  }
  return {root,table,update}
}

