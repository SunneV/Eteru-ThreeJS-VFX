import * as T from 'three'
import {createAccents} from '../../combat/accents.js'
import {sat,smooth} from '../../combat/math.js'
import {seal} from '../../combat/surfaces.js'
import {volume} from '../../combat/volume.js'
import {ORB_HEIGHT} from './limits.js'

const up=new T.Vector3(0,1,0)
const life=.68
const budgets=[0,1,3]
const skipRing=()=>{}

function createImpact(parent,emit){
  const root=new T.Group()
  root.name='Orb contact'
  root.visible=false
  parent.add(root)
  const colors=Array.from({length:6},()=>new T.Color())
  const c={type:'orb',impact:'push',force:140,compact:true,seed:179,colors}
  const {contact}=createAccents({c,colors,eventsByBeat:[],emit,light(){}})
  const ring=seal(root,colors,1),ground=seal(root,colors,1)
  const cloud=volume(root,colors,0,true)
  const center=new T.Vector3()
  const baseShot={
    defense:'hit',hold:0,contact:0,
    end:new T.Vector3(),heading:new T.Vector3(),side:new T.Vector3()
  }
  const shot:typeof baseShot & {radius?:number,seed?:number}=baseShot
  let age=life
  function start(x,z,dx,dz,radius,palette,seed){
    for(let i=0;i<colors.length;i++)colors[i].copy(palette[i])
    // Combat's push front reaches 1.31 * 1.65 times the scaled shot energy.
    // Normalize it once so the projected ring ends at the gameplay radius.
    shot.radius=radius/(1.31*1.65*c.force/100)
    shot.seed=seed
    shot.end.set(x,ORB_HEIGHT,z)
    shot.heading.set(dx,0,dz).normalize()
    if(!shot.heading.lengthSq())shot.heading.z=1
    shot.side.crossVectors(shot.heading,up)
    root.visible=true
    age=0
  }
  function reset(){
    root.visible=false
    age=life
  }
  function tick(dt,lod,detail){
    if(!root.visible)return false
    age+=dt
    if(age>=life){reset();return false}
    c.compact=lod<2||!detail
    if(!lod)ring(null,null,0,0,0)
    contact(age,shot,lod?ring:skipRing,ground)
    if(!detail)cloud()
    else{
      const progress=sat(age/life)
      const size=(.26+1.55*(1-(1-sat(age/.43))**3))*shot.radius
      center.copy(shot.end).addScaledVector(shot.heading,size*.19)
      center.y+=progress*.5
      cloud(center,shot.heading,size,size,size*1.18,age,.92*(1-smooth(progress)),3,progress,shot.seed)
    }
    return true
  }
  return {start,reset,tick}
}

export function createImpacts(parent,emit,fire,curse){
  const slots=Array.from({length:6},()=>createImpact(parent,emit))
  let next=0
  function orbImpact(x,z,dx,dz,radius,hostile=false){
    const slot=slots[next%slots.length]
    slot.start(x,z,dx,dz,radius,hostile?curse:fire,179+next)
    next++
  }
  function sync(dt,lod){
    // Give fresh hits priority over fading clouds when many shots arrive at once.
    let remaining=budgets[lod]
    for(let i=1;i<=slots.length;i++){
      const slot=slots[(next+slots.length-i)%slots.length]
      if(slot.tick(dt,lod,remaining>0))remaining--
    }
  }
  function reset(){
    for(const slot of slots)slot.reset()
    next=0
  }
  return {orbImpact,sync,reset}
}
