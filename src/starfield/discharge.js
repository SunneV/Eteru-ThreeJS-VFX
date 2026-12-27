import {classes} from '../combat/space/classes.js'
import {spaceWeapons,weaponType} from '../packs/space/catalog.js'
import {bearing,clamp,firingMount,wrap} from './tactics.js'

// Physics and the visible carriage share lengths, recoil and travel stops.
export const barrelProfile={
  beam:{length:1,kick:.035,bore:.057,tint:'#63dafa'},
  rail:{length:1.08,kick:.167,bore:.042,tint:'#fac17d'},
  pulse:{length:.79,kick:.105,bore:.067,tint:'#ffc588'},
  ion:{length:.9,kick:.063,bore:.064,tint:'#88abea'},
  torpedo:{length:.74,kick:.086,bore:.114,tint:'#e6783e'},
  broadside:{length:.83,kick:.137,bore:.087,tint:'#ffa652'}
}
export const recoilShare=(mount,key)=>mount.emitter?.031:barrelProfile[key].kick

// Upgrading can change a projectile into a beam, or vice versa.
export const ordnanceTypes=new Map(spaceWeapons.map(({id,variant})=>{
  const type=weaponType(variant)
  return [id,{variant,linked:type==='beam'||type==='lightning'}]
}))

export function turretAngle(mount,relative){
  const delta=wrap(relative-mount.center)
  // Park an idle turret smoothly instead of snapping through both stops.
  const s=clamp(3*Math.abs(delta)/Math.PI-2,0,1)
  return mount.center+clamp(delta,-mount.half,mount.half)*(1-s*s*(3-2*s))
}

// Tactical space accounts for the deck and the moving tip. Cosmetic roll
// and pitch belong to the renderer and cannot change a replay's outcome.
export function gunOrigin(unit,gun,relative,tube,age=0){
  const mount=gun.mounts[tube]??firingMount(gun,relative,true)
  if(!mount?.pivot)return {x:unit.x,y:unit.y??0,z:unit.z}
  const theta=unit.heading+turretAngle(mount,relative)
  const recoil=recoilShare(mount,gun.key)*Math.max(0,1-age*4.8)
  const reach=mount.size*barrelProfile[gun.key].length*(1-recoil)
  const c=Math.cos(unit.heading),s=Math.sin(unit.heading)
  const {x,y,z}=mount.pivot
  return {x:unit.x+c*x-s*z+reach*Math.cos(theta),y:(unit.y??0)+y,
    z:unit.z+s*x+c*z+reach*Math.sin(theta)}
}

export const sortieDuration=5.5
export const fighterScale=.45
export const launchDeck=radius=>radius*.37
export function fighterClass(key){
  const style=classes[key].style
  return style==='solar'?'heron':style==='living'?'lamprey':'kestrel'
}

// The leading fighter carries the first round and fixes the tactical
// strike direction. Each following tube is released separately in flight.
export function sortieArc(out,i,age,start,end,offset){
  const t=clamp(age/sortieDuration,0,1)*Math.PI
  const k=Math.sin(t),a=.9*k*k,swing=Math.sin(2*t)
  const lateral=(i%2?1:-1)*(.75+.11*i)*swing
  out.x=start.x+(end.x-start.x)*a+offset.x*lateral
  out.y=start.y+(end.y-start.y)*a+swing*(1.3+.32*i)+.35*i*k
  out.z=start.z+(end.z-start.z)*a+offset.z*lateral
}

export function sortieOffset(start,end,out){
  const dx=end.x-start.x,dz=end.z-start.z
  const factor=5.3/(Math.hypot(dx,dz)||1)
  out.x=-dz*factor;out.y=0;out.z=dx*factor
}

function wingOrigin(unit,target,age){
  const deck=launchDeck(classes[unit.key].radii[0])
  const start={x:unit.x+deck*Math.cos(unit.heading),y:(unit.y??0)+.39,z:unit.z+deck*Math.sin(unit.heading)}
  const end={x:target.x,y:0,z:target.z},offset={},point={}
  sortieOffset(start,end,offset)
  sortieArc(point,0,age,start,end,offset)
  const nose=classes[fighterClass(unit.key)].nose*fighterScale
  const dx=end.x-point.x,dy=end.y-point.y,dz=end.z-point.z
  const scale=nose/(Math.hypot(dx,dy,dz)||1)
  return {x:point.x+dx*scale,y:point.y+dy*scale,z:point.z+dz*scale}
}

export function recordOrigin(event,gun,unit,target){
  if(event.wing)event.origin=wingOrigin(unit,target,event.time-unit.wingTime)
  else{
    const relative=bearing(unit,event.miss??target)
    event.tube=gun.mounts.indexOf(firingMount(gun,relative,true))
    event.origin=gunOrigin(unit,gun,relative,event.tube)
  }
}

export function incomingOrigin(event,gun,unit,target,time){
  if(event.ricochet||event.wing||!ordnanceTypes.get(event.id)?.linked)return event.origin??unit
  return gunOrigin(unit,gun,bearing(unit,target),event.tube,time-event.time)
}

export function reflectionPoint(unit,from){
  const [rx,ry,rz]=classes[unit.key].radii
  const angle=bearing(unit,from)
  const dx=from.x-unit.x,dy=(from.y??0)-(unit.y??0),dz=from.z-unit.z
  const radius=Math.hypot(dx,dz)
  const k=1/(Math.hypot(radius*Math.cos(angle)/rx,dy/ry,radius*Math.sin(angle)/rz)||1)
  return {x:unit.x+dx*k,y:(unit.y??0)+dy*k,z:unit.z+dz*k}
}
