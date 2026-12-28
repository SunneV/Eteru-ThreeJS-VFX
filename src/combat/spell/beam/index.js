import * as T from 'three'
import {missedTail} from '../../flight.js'
import {flightPhase,sat,smooth} from '../../plan.js'
import {createHeart} from '../body.js'
import {createCrystals} from '../crystals.js'
import {createArcs} from '../arcs.js'
import {createGround} from '../ground.js'
import {assign,flightTable} from '../table.js'
import {createFan} from './fan.js'
import {createBeamFloor} from './floor.js'
import {beamLanes} from './lanes.js'
import {createRod,createShaft} from './shaft.js'
import {createStreams} from './streams.js'

const cut=.17,linger=1.3

// A sweep hits several, but it is one beam that never goes out in between.
function merged(shots){
  const first=shots[0],last=shots.at(-1)
  return {...first,defense:'hit',hold:last.contact+last.hold-first.contact,moving:true}
}

export function createBeams({group,c,plan,cast,eventsByBeat,colors,tones}){
  const {skin,compact,variant}=c,root=new T.Group(),sweep=variant==='sweep',pillar=variant==='pillar',pulse=variant==='pulse'
  root.name='Spell beams'
  group.add(root)
  const casts=sweep?eventsByBeat.map(merged):plan.events.filter(e=>!e.secondary)
  const rows=casts.map((e,i)=>({e,i,b:plan.beats[e.beat],end:e.contact+(e.defense==='evade'?missedTail*.6:e.hold)}))
  for(const row of rows){row.from=row.e.launch;row.to=row.end+linger}
  const count=assign(rows),uniforms={...beamLanes(count),uStart:{value:Array.from({length:count},()=>new T.Vector4())}}
  const fan=sweep?createFan(root,cast,plan,casts,tones,skin):null
  createBeamFloor(root,uniforms,tones,skin,count)
  if(skin==='eclipse')createRod(root,uniforms,tones,count)
  createShaft(root,uniforms,tones,skin,count,{pulse,braid:variant==='vortex'?(compact?2:3):0})
  createStreams(root,uniforms,tones,skin,count,{compact,share:pillar?1.35:1})
  // What a pulse sends down the beam are whole bodies, one after another.
  let loads=null
  if(pulse){
    const gap=.235,parts=[]
    for(const e of casts)for(let i=0,at=e.launch;at+e.flight<=e.contact+e.hold+.001;i++,at=e.launch+i*gap)
      parts.push({e,launch:at,contact:at+e.flight,finish:at+e.flight,from:at,to:at+e.flight+.02,size:.5*e.radius,key:811+i,
        at:(t,out)=>out.lerpVectors(e.origin,e.end,sat((t-at)/e.flight))})
    loads=flightTable(parts)
    if(skin==='ice')createCrystals(root,loads,tones,{count:compact?10:18})
    else createHeart(root,loads,tones,skin,{compact})
    createArcs(root,loads,tones,skin,{compact})
    uniforms.uPulse.value.set(gap,casts[0]?.flight||.12,6,0)
  }
  // A pillar needs a hole in the sky to come through and a mark to strike.
  const gates=pillar?rows.map(()=>[true,false].map(sky=>{
    const own={uFeet:{value:new T.Vector3()}}
    return {own,...createGround(root,own,tones,skin,{sky,span:.5})}
  })).slice(0,count):null
  const start=new T.Vector3(),end=new T.Vector3(),p=new T.Vector3()
  function update(t,b,muzzle,light,anchor){
    const {uTime,uFrom,uTo,uBeam,uStart}=uniforms
    uTime.value=t
    for(const v of uBeam.value)v.x=-1
    let burning=null
    for(const row of rows){
      const {e,slot}=row,own=row.b===b
      if(gates&&own){
        const wind=sat((t-b.ready)/(e.launch-b.ready)),[gate,mark]=gates[slot],out=t-row.end
        gate.own.uFeet.value.copy(e.origin)
        mark.own.uFeet.value.set(e.end.x,0,e.end.z)
        gate.update(t,t<b.ready?0:wind**.7,out,3.1*e.radius**.7,e.seed)
        mark.update(-t,t<b.ready?0:wind**2.2,out,1.9*e.radius**.7,e.seed+3)
      }
      if(t<row.from||t>=row.to)continue
      const age=t-e.launch,after=t-e.contact,over=t-row.end,gone=sat(over/cut),u=flightPhase(e,t)
      if(pillar)start.copy(e.origin)
      else start.copy(own?muzzle:e.origin)
      if(e.moving&&own){
        // The staff leads, the light follows it.
        p.subVectors(muzzle,anchor).normalize()
        end.copy(muzzle).addScaledVector(p,cast.sweepAim.distanceTo(muzzle))
      }else end.copy(e.end)
      uStart.value[slot].set(start.x,start.y,start.z,Math.max(0,over))
      if(e.defense==='evade'&&after>0)end.addScaledVector(e.heading,9*smooth(after/.2))
      // A needle finds the way, then the power follows it all at once.
      const reach=1-(1-u)**2
      p.lerpVectors(start,end,reach)
      const swell=after<0?.17+.08*u:1+.6*Math.exp(-after*9)*Math.cos(after*19)-.75*Math.exp(-after*38)
      const girth=.35*e.radius*(pillar?2.5:pulse?1.15:variant==='vortex'?1.3:1)*swell*(1-gone)**1.4*(1+.04*Math.sin(t*37))
      // Cut off at the hand, its tail still runs into the target.
      if(skin!=='ice')start.lerp(p,smooth(gone))
      uFrom.value[slot].set(start.x,start.y,start.z,gone<1?Math.max(.02,girth):0)
      uTo.value[slot].set(p.x,p.y,p.z,e.seed%89*.113)
      uBeam.value[slot].set(age,gone,1+.6*Math.exp(-Math.max(0,after)*12)*(after>=0),after)
      if(gone<1){
        burning=row
        const power=e.radius*(1-gone)*(after<0?.4:1)
        light(end.copy(p).lerp(start,.12),9*power*(pillar?1.6:1),colors[1],8)
        light(p.lerp(start,.55),5*power,colors[1],7)
      }
    }
    const last=rows.findLast?.(row=>t>=row.from)??null
    fan?.(t,last?.e,last?.i)
    if(loads)for(const row of loads.update(t)){
      const {uHead,uWay,uMood}=loads.uniforms,k=row.slot,u=sat((t-row.launch)/row.e.flight)
      row.at(t,p)
      uHead.value[k].set(p.x,p.y,p.z,t-row.launch)
      uWay.value[k].set(row.e.heading.x,row.e.heading.y,row.e.heading.z,1)
      uMood.value[k].set(.6+.5*u,1.1,0,skin==='lunar'?.9:1)
    }
    root.visible=true
    return burning
  }
  return {root,uniforms,update}
}
