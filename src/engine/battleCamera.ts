// Shots are evaluated in the renderer's local coordinates. No interpolation
// state survives a seek, camera switch, hit-point change or capture.
// A battle kind declares camera.battle(s), shots, frame and source (light);
// this module holds the shared rail helpers and the battle light.
import {cameraOf} from '../core/registry.js'
import {contacts} from './events/index.js'
import {windAt} from './engine.js'
import {railFrame,setFrameMotion} from './cameraFrames.js'

const {max,min,exp}=Math
export const clip=u=>min(1,max(0,u))
export const step=(u,a,b)=>clip((u-a)/max(.000001,b-a))
export const smooth=u=>u*u*(3-2*u)
export const ease=(u,a,b)=>smooth(step(u,a,b))
export const mix=(a,b,u)=>a+(b-a)*u
export const blend=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)]
export const weighted=(u,k)=>mix(u,smooth(u),min(1,.35+.65*k))
export const air=(s,t)=>Number.isFinite(s.direction+s.gusts+s.wind)?windAt(s,t):[0,0]
export const center=[0,2.52,0]
export const isBattle=s=>!!cameraOf(s).battle?.(s)

// Positional interface retained for independently authored camera paths.
export function rail(aim,yaw,height,radius,lens,bank=0,rush=0){
  return setFrameMotion(railFrame(aim,yaw,height,radius,lens),bank,rush)
}

export function rows(items){
  // Zero-interval shots and fast salvos often share a contact marker.
  const list=[]
  for(const entry of items){
    if(entry&&entry[0]<1&&(!list.length||entry[0]-list.at(-1)[0]>.0001))list.push(entry)
  }
  return list
}

export const battleShots=s=>cameraOf(s).shots(s)
export const battleFrame=(s,p,t)=>cameraOf(s).frame(s,p,t)
export function battleLight(s,p,seconds){
  const t=s.duration*p
  const cam=cameraOf(s),source=cam.source(s,p,seconds)
  if(!source)return null
  let {point,power}=source
  let x=0,y=0,z=0,weight=0
  for(const e of contacts(s)){
    const age=t-e.at*s.duration
    if(age<0||age>1.3)continue
    const energy=exp(-age*5)*e.power
    const hit=e.point||(cam.hitPoint?cam.hitPoint(s,e,t,seconds):point)
    x+=energy*hit[0];y+=energy*hit[1];z+=energy*hit[2];weight+=energy
  }
  if(weight>.0001)point=blend(point,[x/weight,y/weight,z/weight],min(1,weight*3))
  point=[point[0],max(.84,point[1]),point[2]]
  return {point,power:(power+32*min(1.75,weight))*(s.loop?1:1-ease(p,.91,1)),reach:10+2*min(1,weight)}
}
