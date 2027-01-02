import * as T from 'three'
import {flightPhase,sat,smooth,stream} from '../../plan.js'
import {createBeamFloor} from '../beam/floor.js'
import {beamLanes} from '../beam/lanes.js'
import {createGround} from '../ground.js'
import {createRags} from '../rags.js'
import {createSparks} from '../sparks.js'
import {assign,flightTable} from '../table.js'
import {createStorm} from './storm.js'
import {createStrokes} from './strokes.js'

const after1={fire:.42,ice:.55,wind:.3,light:.34,lunar:.5,eclipse:.4},linger=1.2

// Lightning is four things in a third of a second: a dim leader that feels
// its way, the blow that fills it, a few returns through the same channel,
// and the channel that is left to cool.
export function createBolts({group,c,plan,colors,tones}){
  const {skin,compact,variant}=c,cloud=variant==='cloud',sky=cloud||variant==='thunder',root=new T.Group()
  root.name='Spell lightning'
  group.add(root)
  const rows=plan.events.filter(e=>!e.secondary).map(e=>{
    const end=e.contact+(e.hold??.23),returns=stream(e.seed,91)
    return {e,b:plan.beats[e.beat],end,launch:e.launch,contact:e.contact,finish:e.contact,from:e.launch,to:end+linger,size:.42*e.radius,
      at:(t,out)=>out.lerpVectors(e.origin,e.end,sat((t-e.launch)/(e.contact-e.launch))),
      // When the channel is filled again, and how strongly.
      again:Array.from({length:3},(_,i)=>[e.contact+(e.hold??.23)*(.22+.26*i+.12*returns()),.45+.5*returns()])}
  })
  // Three channels side by side stay three channels, not one white wall.
  for(const row of rows)row.share=rows.filter(o=>Math.abs(o.contact-row.contact)<.12).length**-.27
  const table=flightTable(rows),slots=table.slots
  const strokes=beamLanes(slots),lanes={...beamLanes(slots),uStart:{value:Array.from({length:slots},()=>new T.Vector4())}}
  if(!sky)createBeamFloor(root,lanes,tones,skin,slots)
  createStrokes(root,strokes,tones,skin,slots,{compact,variant})
  createSparks(root,table,tones,skin,{compact,share:.8})
  createRags(root,table,tones,skin,{compact,share:.5})
  // From the sky it comes out of something, and it shows where it will land.
  const marks=sky?Array.from({length:slots},()=>{
    const own={uFeet:{value:new T.Vector3()}},high={uFeet:{value:new T.Vector3()}}
    return {own,mark:createGround(root,own,tones,skin,{span:.45}),high,gate:cloud?null:createGround(root,high,tones,skin,{sky:true,span:.45})}
  }):null
  const waits=sky?rows.map(row=>({...row,from:row.b.ready,to:row.end+.9})):[]
  const skies=waits.length?assign(waits):0
  const storm=cloud?createStorm(root,tones,skin,skies,{compact}):null
  while(marks&&marks.length<skies){
    const own={uFeet:{value:new T.Vector3()}},high={uFeet:{value:new T.Vector3()}}
    marks.push({own,mark:createGround(root,own,tones,skin,{span:.45}),high,gate:cloud?null:createGround(root,high,tones,skin,{sky:true,span:.45})})
  }
  const p=new T.Vector3()
  function weather(t){
    if(storm){storm.uTime.value=t;for(const v of storm.uStorm.value)v.x=0}
    for(const {mark,gate} of marks){mark.mesh.visible=false;if(gate)gate.mesh.visible=false}
    for(const row of waits){
      if(t<row.from||t>=row.to)continue
      const {e,b,slot}=row,wind=sat((t-b.ready)/(e.launch-b.ready)),out=t-row.end,{own,mark,high,gate}=marks[slot]
      own.uFeet.value.set(e.end.x,0,e.end.z)
      mark.update(-t,wind**1.6,out,1.7*e.radius**.7,e.seed)
      high.uFeet.value.copy(e.origin)
      gate?.update(t,wind**.8,out,2.5*e.radius**.7,e.seed+5)
      if(storm){
        // Flashes come before the blow, closer and closer.
        const near=t<e.launch?Math.max(0,Math.sin(t*(17+23*wind)+e.seed))**7*wind*.8:0
        const blow=t<e.launch?0:Math.exp(-Math.max(0,t-e.contact)*5)*1.5
        storm.uSpot.value[slot].set(e.origin.x,e.origin.y,e.origin.z,0)
        storm.uStorm.value[slot].set(smooth(wind),near+blow,sat(out/.8),.85+.25*e.radius)
      }
    }
  }
  return {root,table,strokes,update(t,b,muzzle,light){
    strokes.uTime.value=lanes.uTime.value=t
    for(let i=0;i<slots;i++){strokes.uBeam.value[i].x=-1;lanes.uBeam.value[i].x=-1}
    if(marks)weather(t)
    for(const row of table.update(t)){
      const {e,slot}=row,u=flightPhase(e,t),since=t-e.contact,over=t-row.end
      const start=e.index===0&&!sky&&row.b===b?muzzle:e.origin
      let power=since<0?.3+.2*u:.62+1.25*Math.exp(-since*15)
      for(const [at,gain] of row.again)if(t>at)power+=gain*Math.exp(-(t-at)*19)
      power*=(.86+.14*Math.sin(t*131+e.seed))*row.share
      const gone=sat(over/after1[skin])
      strokes.uFrom.value[slot].set(start.x,start.y,start.z,e.radius**.6*(sky?1.45:1))
      strokes.uTo.value[slot].set(e.end.x,e.end.y,e.end.z,e.seed%97*.137)
      strokes.uBeam.value[slot].set(u,power*(1-.6*gone),e.defense==='evade'?1e6:e.contact,gone)
      lanes.uStart.value[slot].set(start.x,start.y,start.z,Math.max(0,over))
      lanes.uFrom.value[slot].set(start.x,start.y,start.z,.42*power*e.radius)
      lanes.uTo.value[slot].set(p.lerpVectors(start,e.end,u).x,p.y,p.z,e.seed%89*.113)
      lanes.uBeam.value[slot].set(t-e.launch,gone,1,since)
      row.at(t,p)
      table.uniforms.uHead.value[slot].set(p.x,p.y,p.z,t-e.launch)
      table.uniforms.uWay.value[slot].set(e.heading.x,e.heading.y,e.heading.z,1)
      table.uniforms.uMood.value[slot].set(1,1,0,1)
      if(gone<1){
        light?.(p.lerpVectors(start,e.end,.5*u),9*power*e.radius*(1-gone),colors[1],9)
        if(sky)light?.(p.lerpVectors(start,e.end,.94*u),8*power*e.radius*(1-gone),colors[2],7)
      }
    }
  }}
}
