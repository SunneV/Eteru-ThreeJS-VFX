import * as T from 'three'
import {barrel,hood,saddle,section} from './batteryParts.js'
import {armature,mantle} from './batteryFrames.js'
import {fireStyle} from './fireStyles.js'
import {batteryArmor} from './armorBatteries.js'
import {bakeArmor} from './armorBake.js'
import {machine} from '../combat/space/drydock.js'
import {fireArcs,sockets} from './sockets.js'
import {clamp,firingMount} from './tactics.js'
import {barrelProfile as profile,recoilShare,turretAngle} from './discharge.js'

export {fireArcs}

const ends=d=>d.ends.at(-1)??0

function assemble(guns){
  const d=machine()
  for(const gun of guns){
    const {length,bore,tint}=profile[gun.weapon]
    gun.reach=gun.size*length
    gun.kick=gun.reach*recoilShare(gun,gun.weapon)
    saddle(d,gun)
    gun.fixed=ends(d)
    const style=!gun.emitter&&fireStyle(gun.model)
    if(style)mantle(d,gun)
    else hood(d,gun)
    gun.head=ends(d)
    if(style)armature(d,gun,style,bore)
    else barrel(d,gun)
    gun.barrel=ends(d)
    const radius=gun.emitter?bore+.05:bore
    gun.bore=radius
    d.loft(style?.hue??tint,[.917,0,0,radius,radius],[1,0,0,radius*.92,radius*.92])
    gun.end=ends(d)
  }
  const geometry=d.shape()
  const {position,normal}=geometry.attributes
  const mounts=new T.BufferAttribute(new Float32Array(position.count*4),4)
  const travel=new T.BufferAttribute(new Float32Array(position.count*4),4)
  const v=new T.Vector3()
  let start=0
  for(const [slot,gun] of guns.entries()){
    const {pivot,size,reach,feed=gun.barrel}=gun,cross=size*section(gun)
    const sign=Math.sign(gun.flank?pivot.z:pivot.y)||1
    function align(fixed){
      if(fixed&&gun.flank)return v.set(v.x,-sign*v.z,sign*v.y)
      if(!gun.flank&&!gun.emitter&&sign<0)return v.set(v.x,-v.y,-v.z)
      return v
    }
    for(let i=start;i<gun.end;i++){
      const fixed=i<gun.fixed
      const width=fixed?size:cross
      v.fromBufferAttribute(position,i)
      const face=i>=gun.barrel?1:i>=feed?-1:0
      travel.setXYZW(i,i<gun.head?0:gun.kick,face,v.x,1/width)
      v.x*=fixed?size:reach
      v.y*=width;v.z*=width
      align(fixed).add(pivot)
      position.setXYZ(i,v.x,v.y,v.z)
      v.fromBufferAttribute(normal,i)
      if(!fixed)v.x*=width/reach
      align(fixed).normalize()
      normal.setXYZ(i,v.x,v.y,v.z)
      mounts.setXYZW(i,pivot.x,pivot.y,pivot.z,fixed?0:slot+1)
    }
    start=gun.end
  }
  geometry.setAttribute('armor',new T.BufferAttribute(bakeArmor({geometry,ends:d.ends}),4,true))
  geometry.setAttribute('socket',mounts)
  geometry.setAttribute('travel',travel)
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius+=Math.max(...guns.map(g=>2*g.reach))
  return geometry
}

// One draw per ship. Index zero is the fixed footing. Other indices are
// independent travel limits, including two opposite arcs for a broadside.
export function createBatteries(group,key,loadout){
  const guns=sockets(key,loadout)
  if(!guns.length)return {update(){},train(){},muzzle(){return null}}
  // The full Meridian carries 16 independently aimed tubes. Use the same
  // shader for smaller ships and reserve index zero for the fixed saddles.
  const bearings=Array.from({length:1+Math.max(16,guns.length)},()=>new T.Vector4(1,0,0,0))
  const material=batteryArmor(bearings)
  const mesh=new T.Mesh(assemble(guns),material)
  mesh.name='Starfield batteries'
  group.add(mesh)
  const banks=new Map()
  for(const [i,gun] of guns.entries()){
    gun.aim=bearings[i+1]
    if(!banks.has(gun.id))banks.set(gun.id,{mounts:[],active:null})
    banks.get(gun.id).mounts.push(gun)
  }
  function train(id,bearing,kick,tube?){
    const bank=banks.get(id)
    if(!bank)return
    const pulse=clamp(kick??0,0,1)
    // A hard turn must not transfer a spent barrel's recoil to its twin.
    if(!pulse)bank.active=null
    else if(!bank.active||pulse===1)bank.active=bank.mounts[tube]??firingMount(bank,bearing,true)
    for(const gun of bank.mounts){
      const yaw=turretAngle(gun,bearing)
      gun.aim.set(Math.cos(yaw),Math.sin(yaw),bank.active===gun?pulse:0,gun.bore)
    }
  }
  function update(bearing,pulses?){
    for(const id of banks.keys())train(id,bearing,pulses?.[id])
  }
  function muzzle(id,bearing,out,tube?){
    const bank=banks.get(id)
    if(!bank)return null
    // A queued launch can be rendered one tick past the mechanical stop.
    // The trigger has already been checked in simulation space.
    const gun=bank.mounts[tube]??bank.active??firingMount(bank,bearing,true)
    const aim=gun.aim,distance=gun.reach-aim.z*gun.kick
    out.set(aim.x*distance,0,aim.y*distance).add(gun.pivot)
    return group.localToWorld(out)
  }
  update(0)
  return {update,train,muzzle}
}
