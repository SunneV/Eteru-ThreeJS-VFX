import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {mulberry32} from '../core/rng.js'
import {classes} from '../combat/space/classes.js'
import {chargeOf,shieldColors} from './shieldStyle.js'
import {vertex,fragment} from './dustShaders.js'
import {dustTrails,lampCount} from './dustTrails.js'

const bands=8,count=4608,contacts=48,litGrains=80
const reserve=contacts+litGrains*lampCount
const cell=value=>({value})

// Interleave all scales so changing the draw range thins every shell,
// leaving contacts and the closest weapon volumes intact on Eco.
function clipmap(){
  const next=mulberry32(4468),values=new Float32Array(count*8)
  for(let i=0;i<count;i++){
    const slot=i*8
    for(let n=0;n<3;n++){
      values[slot+n]=next()
      values[slot+3+n]=next()*2-1
    }
    values[slot+6]=next()**3
    if(i>=reserve)values[slot+7]=5.4*1.65**((i-reserve)%bands)
    else if(i>=contacts){
      // When one light fades, its neighbours move up a slot. Sample the
      // same world positions in every slot so the remaining dust holds.
      if(i>=contacts+litGrains)values.copyWithin(slot,slot-litGrains*8,slot-litGrains*8+7)
      values[slot+7]=-1-Math.floor((i-contacts)/litGrains)
    }
  }
  const geo=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(values,8)
  geo.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
  geo.setAttribute('grain',new T.InterleavedBufferAttribute(buffer,4,3))
  geo.setAttribute('band',new T.InterleavedBufferAttribute(buffer,1,7))
  return geo
}

export function drift(scene,quality){
  const geo=clipmap(),trails=dustTrails()
  const velocity=cell(new T.Vector3()),ship=cell(new T.Vector4()),origin=cell(new T.Vector4())
  const time=cell(0),pixels=cell(new T.Vector2()),impulse=cell(0),flash=cell(new T.Color())
  const hull=cell(new T.Matrix3()),radii=cell(new T.Vector3()),heading=cell(0)
  const charge=cell(new Float32Array(6)),tint=cell(new T.Color())
  const eyeVelocity=cell(new T.Vector3()),previous=new T.Vector3()
  const uniforms={velocity,ship,origin,time,pixels,impulse,flash,hull,radii,heading,charge,tint,
    eyeVelocity,...trails.uniforms}
  const material=fxMaterial({vertex,fragment,uniforms,fragmentChunks:['hash21_a','n2'],
    depthWrite:false,colorspace:false,
    transparent:true,blending:T.AdditiveBlending})
  const mesh=new T.Points(geo,material)
  mesh.frustumCulled=mesh.visible=false
  mesh.name='Local interstellar dust'
  scene.add(mesh)
  function pulse(point,color,at,power){
    if(power<impulse.value&&at-origin.value.w<.74)return
    origin.value.set(point.x,point.y,point.z,at)
    flash.value.copy(color).convertLinearToSRGB()
    impulse.value=power
  }
  function update(pilot,clock,width,height,flight?,camera?){
    const dt=mesh.visible&&pilot?clock-time.value:-1
    mesh.visible=!!pilot
    if(!pilot){
      impulse.value=0
      return
    }
    const density=quality?.density??1
    geo.setDrawRange(0,Math.max(reserve,Math.round(count*density)))
    time.value=clock
    pixels.value.set(width,height)
    const actor=flight?.actors?.[0]
    const {x,y=0,z}=actor?.group.position??pilot
    const {velocity:speed,climb=0}=pilot
    heading.value=pilot.heading
    if(actor)hull.value.setFromMatrix4(actor.group.matrixWorld)
    else hull.value.identity()
    if(actor?.radii)radii.value.copy(actor.radii)
    else radii.value.fromArray(classes[pilot.key].radii)
    const r=radii.value
    ship.value.set(x,y,z,Math.max(r.x,r.y,r.z))
    velocity.value.set(speed*Math.cos(pilot.heading),climb,speed*Math.sin(pilot.heading))
    const {r:red,g,b}=shieldColors(pilot)
    tint.value.setRGB(red,g,b)
    for(let i=0;i<6;i++)charge.value[i]=pilot.hp>0?chargeOf(pilot,i):0
    // Motion blur follows the actual eye, even during a sweeping turn.
    // Suppress streaks on a cut and retain the same look on pause.
    if(!camera||dt<0||dt>.3)eyeVelocity.value.copy(velocity.value)
    else if(dt>0){
      eyeVelocity.value.subVectors(camera.position,previous).divideScalar(dt)
      if(eyeVelocity.value.lengthSq()>900)eyeVelocity.value.copy(velocity.value)
    }
    if(camera)previous.copy(camera.position)
    trails.update(flight,density)
  }
  return {update,pulse}
}
