import * as T from 'three'
import {flightRenderer} from '../../combat/flight.js'
import {createOrbBatch} from './orbBatch.js'
import {MAX_ENEMY_ORBS,MAX_FIRE_ORBS,ORB_HEIGHT} from './limits.js'

const up=new T.Vector3(0,1,0)
const detailRange=[0,7,12]
const empty=[]
const barb=new T.Color('#fc1948'),point=new T.Color('#ffdfa3')

// A rotating four-point cage and a piercing tip distinguish guided threats
// even on the lowest LOD. It shares the existing instanced spark buffer.
function createGuidance(emit){
  const axis=new T.Vector3(),position=new T.Vector3(),splay=new T.Vector3()
  return orb=>{
    const {x,z,vx,vz,radius:r,age}=orb
    axis.set(vx,0,vz).normalize()
    if(!axis.lengthSq())axis.z=1
    position.set(x,orb.y??ORB_HEIGHT,z)
    position.addScaledVector(axis,r*.97)
    emit(position,axis,.34*r,1.16*r,point,1.6)
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.5+age*7,s=Math.sin(a),c=Math.cos(a)
      splay.set(axis.z*c,s,-axis.x*c)
      position.set(x,orb.y??ORB_HEIGHT,z).addScaledVector(splay,1.12*r).addScaledVector(axis,-r*.51)
      splay.addScaledVector(axis,-1.37)
      emit(position,splay,.32*r,1.31*r,barb,2.4)
    }
  }
}

function createFlight(parent,colors,emit,externalTrail){
  const config={type:'orb',variant:'direct',compact:true,seed:179,externalTrail}
  const flight=flightRenderer(parent,config,colors,0,emit)
  const baseShot={
    variant:config.variant,curve:0,roll:0,seed:config.seed,flight:.31,
    origin:new T.Vector3(),end:new T.Vector3(),heading:new T.Vector3(),side:new T.Vector3()
  }
  const shot:typeof baseShot & {launch?:number,contact?:number,radius?:number}=baseShot
  flight.hide()
  function draw(orb,t){
    // Sample the Combat trail backwards. The head always sits at the live
    // simulation coordinate, even when a reflected orb reverses mid-flight.
    const wake=Math.min(orb.age,shot.flight)
    shot.launch=t-shot.flight
    shot.contact=t
    shot.radius=orb.radius/.4
    shot.end.set(orb.x,orb.y??ORB_HEIGHT,orb.z)
    shot.origin.set(orb.x-orb.vx*wake,shot.end.y,orb.z-orb.vz*wake)
    shot.heading.set(orb.vx,0,orb.vz).normalize()
    if(!shot.heading.lengthSq())shot.heading.z=1
    shot.side.crossVectors(shot.heading,up)
    flight.update(t,shot)
  }
  return {draw,hide:flight.hide}
}

// Each side has a separate budget. Keep the nearest shots in the detailed
// pool without reordering gameplay arrays or sorting the entire wave.
function createSide(parent,colors,emit,batch,hostile,limits){
  const slots=Array.from({length:limits[2]},()=>createFlight(parent,colors,emit,!hostile))
  const near=new Array(slots.length)
  const distanceSq=new Float64Array(slots.length)
  let count=0,visible=0
  function add(orb,dist,lod){
    const limit=limits[lod]
    let index=count
    while(index>0&&distanceSq[index-1]>dist)index--
    if(index>=limit||dist>detailRange[lod]**2){
      batch.push(orb,hostile)
      return
    }
    if(count===limit)batch.push(near[count-1],hostile)
    else count++
    for(let i=count-1;i>index;i--){
      near[i]=near[i-1]
      distanceSq[i]=distanceSq[i-1]
    }
    near[index]=orb
    distanceSq[index]=dist
  }
  function flush(t){
    for(let i=0;i<count;i++){
      slots[i].draw(near[i],t)
      near[i]=null
    }
    for(let i=count;i<visible;i++)slots[i].hide()
    visible=count
    count=0
  }
  return {add,flush}
}

export function createOrbs(parent,emit,fire,curse){
  const batch=createOrbBatch(parent,fire,curse)
  const friendly=createSide(parent,fire,emit,batch,false,[0,1,3])
  const hostile=createSide(parent,curse,emit,batch,true,[0,1,2])
  const highlight=createGuidance(emit)
  function queue(orbs,cap,side,run,lod){
    const count=Math.min(cap,orbs.length)
    for(let i=0;i<count;i++){
      const orb=orbs[i]
      const dx=orb.x-run.x,dz=orb.z-run.z
      const target=orb.reflected?friendly:side
      if(orb.guided&&target===hostile)highlight(orb)
      target.add(orb,dx*dx+dz*dz,lod)
    }
  }
  function flush(t){
    friendly.flush(t)
    hostile.flush(t)
    batch.flush(t)
  }
  function sync(run,t,lod){
    queue(run.fireOrbs??empty,MAX_FIRE_ORBS,friendly,run,lod)
    queue(run.enemyOrbs??empty,MAX_ENEMY_ORBS,hostile,run,lod)
    flush(t)
  }
  return {sync,reset:()=>flush(0)}
}
