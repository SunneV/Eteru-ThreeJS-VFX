import * as T from 'three'
import {missedTail} from '../../flight.js'
import {flightPhase,sat,smooth} from '../../plan.js'
import {createCollars} from './collars.js'
import {createArcs} from '../arcs.js'
import {gatherUniforms,createGather} from '../gather.js'
import {createGround} from '../ground.js'
import {createLevity} from '../levity.js'
import {createBody} from '../mass.js'
import {assign,flightTable} from '../table.js'
import {createFan} from './fan.js'
import {createBeamFloor} from './floor.js'
import {createHeaven,heavenHeight} from './heaven.js'
import {beamLanes} from './lanes.js'
import {createRod,createShaft} from './shaft.js'
import {createStreams} from './streams.js'

const cut=.24,linger=1.3
// A spell with power is not only longer, it is thicker than the one who casts it.
const girths={quick:.95,normal:1.15,heavy:1.6,ultimate:2.05}
const shapes={pillar:1.75,pulse:.95,vortex:1.05,sweep:.9}
// The needle is there after this share of the flight. Then the power follows.
const needle=.44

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
  createCollars(root,uniforms,tones,count,{compact})
  // What a pulse sends down the beam are whole bodies, one after another.
  let loads=null
  if(pulse){
    const gap=.235,parts=[]
    for(const e of casts)for(let i=0,at=e.launch;at+e.flight<=e.contact+e.hold+.001;i++,at=e.launch+i*gap)
      parts.push({e,launch:at,contact:at+e.flight,finish:at+e.flight,from:at,to:at+e.flight+.02,size:.5*e.radius,key:811+i,
        at:(t,out)=>out.lerpVectors(e.origin,e.end,sat((t-at)/e.flight))})
    loads=flightTable(parts)
    createBody(root,loads,tones,skin,{compact,small:true,far:.7})
    createArcs(root,loads,tones,skin,{compact})
    uniforms.uPulse.value.set(gap,casts[0]?.flight||.12,6,0)
  }
  // A pillar has to be called. What the caster sends up winds the clouds, the
  // eye opens over the target, its light finds them and the ground lets go.
  const calls=pillar?rows.slice(0,count).map(()=>{
    const own={uFeet:{value:new T.Vector3()}},rise={...gatherUniforms(),uSky:{value:new T.Vector3()}}
    createGather(root,rise,tones,skin,{compact,rise:true,order:6})
    return {own,rise,heaven:createHeaven(root,tones,skin,{compact}),stones:createLevity(root,tones,skin,{compact,count:30}),mark:createGround(root,own,tones,skin,{span:.5})}
  }):null
  const start=new T.Vector3(),end=new T.Vector3(),p=new T.Vector3()
  function summon({own,rise,heaven,stones,mark},t,row){
    const {e,b}=row,wind=t<b.ready?0:sat((t-b.ready)/(e.launch-b.ready)),out=t-row.end,after=t-e.contact
    own.uFeet.value.set(e.end.x,0,e.end.z)
    p.copy(e.origin).setY(e.origin.y+heavenHeight)
    // All of it holds its breath before the light comes down.
    const held=1-.55*smooth((wind-.86)/.1)*(1-smooth((t-e.launch)/.12))
    const lit=t<e.launch?(.12+.9*wind**2.4)*held:after<0?1.1:1.35+1.1*Math.exp(-after*5)+.12*Math.sin(t*47)
    heaven.update(t,p,smooth(wind/.92),lit,sat(out/.95),e.seed)
    const {uFeet,uSky,uCharge}=rise
    uFeet.value.fromArray(b.stance)
    uSky.value.copy(p).setY(p.y-.8)
    uCharge.value.set(sat((wind-.06)/.86),t-e.launch,5,e.seed%89*.071)
    stones.update(t,own.uFeet.value,p,.9*smooth((wind-.35)/.6),after,1.5*e.radius**.6,e.seed+7)
    mark.update(-t,wind**2.2,out,1.9*e.radius**.7,e.seed+3)
  }
  function update(t,b,muzzle,light,anchor){
    const {uTime,uFrom,uTo,uBeam,uStart,uWide}=uniforms
    uTime.value=t
    for(const v of uBeam.value)v.x=-1
    let burning=null
    for(const row of rows){
      const {e,slot}=row,own=row.b===b
      if(calls&&(own||t<row.to&&t>=e.launch))summon(calls[slot],t,row)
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
      // A needle finds the way. Then the power runs down it, faster and faster,
      // and the moment it arrives is the blow.
      p.lerpVectors(start,end,1-(1-Math.min(1,u/needle))**2)
      const far=start.distanceTo(p),run=sat((u-needle)/(1-needle)),front=after<0?far*run**1.8:far+60*after
      // It overshoots, settles, and gathers once more before it lets go.
      const last1=after<0?0:smooth(1+(after-(row.end-e.contact))/.2)
      const swell=after<0?1:1+.55*Math.exp(-after*6)*Math.sin(Math.min(Math.PI,after*13))+.2*last1
      const girth=.35*e.radius*girths[c.power]*(shapes[variant]??1)*swell*(1-gone)**1.4*(1+.03*Math.sin(t*37))
      // Cut off at the hand, its tail still runs into the target.
      if(skin!=='ice')start.lerp(p,smooth(gone))
      uFrom.value[slot].set(start.x,start.y,start.z,gone<1?Math.max(.02,girth):0)
      uTo.value[slot].set(p.x,p.y,p.z,e.seed%89*.113)
      const way=(e.contact-e.launch)*(1-needle)
      uWide.value[slot].set(front,.35*e.radius*girths[c.power]*(shapes[variant]??1),way,t-(e.contact-way))
      uBeam.value[slot].set(age,gone,1+.6*Math.exp(-Math.max(0,after)*12)*Number(after>=0),after)
      if(gone<1){
        burning=row
        const power=e.radius*(1-gone)*(after<0?.3+.5*run:1.25)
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
