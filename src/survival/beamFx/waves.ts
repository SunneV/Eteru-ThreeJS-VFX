import * as T from 'three'
import {waveRenderer} from '../../combat/bladeFlight.js'
import {strip} from '../../combat/surfaces.js'
import {volume} from '../../combat/volume.js'
import {returnPoint} from '../crescent.js'
import {crescent,dawn,dusk,paint,slash} from './palettes.js'
import {WAVE_INNER,WAVE_Y,waveGain,waveSpan,waveTilt} from './profile.js'

const noVolume=()=>{}
const skip={draw(){}}

// Keep the turbulent volume behind the edge and thin enough to leave the
// two meeting cuts readable when a crossed wave skims the ground.
function bladeVolume(group,flavor,colors){
  const cloud=volume(group,colors,flavor,true)
  const center=new T.Vector3()
  return (pos?,dir?,x?,y?,z?,t?,gain?,form?,phase?,seed?,lateral?)=>{
    if(!pos)return cloud()
    center.copy(pos).addScaledVector(dir,-.13*z)
    cloud(center,dir,x,y*.72,z*.76,t,gain*.58,form,phase,seed,lateral)
  }
}

export function createWave(group,colors,emit,detailed){
  const segments=detailed?36:20
  const ribbons=Array.from({length:detailed?4:2},(_,i)=>{
    const layer=strip(group,colors,0,segments)
    layer.mesh.name=i?'Blade wake '+i:'Blade edge'
    return layer
  })
  const body=detailed?bladeVolume(group,0,colors):noVolume
  const crossing=detailed?bladeVolume(group,5,colors):noVolume
  const point=new T.Vector3(),lateral=new T.Vector3(),dir=new T.Vector3()
  const baseE={launch:0,heading:dir,side:new T.Vector3(),roll:0,variant:'direct'}
  const e:typeof baseE & {seed?:number,contact?:number}=baseE
  const beat={tilt:0,crossTilt:0}
  const p=new T.Vector3(),tangent=new T.Vector3()
  let x=0,z=0,radius=0,angle=0,halfArc=0

  // Keep the native sweep height, ripples, cross plane and ground sparks.
  // Only the horizontal projection changes to follow the collision annulus.
  function project(u,taper,secondary,base,tip){
    const phi=angle+u*halfArc
    const dx=Math.sin(phi),dz=Math.cos(phi)
    const outer=radius*(secondary?.81:1)
    tip.x=x+dx*outer
    tip.z=z+dz*outer
    tip.y=Math.max(.066,tip.y)
    if(!base)return
    const inner=outer-radius*taper*(secondary?.14:1-WAVE_INNER)
    base.x=x+dx*inner
    base.z=z+dz*inner
    base.y=tip.y
  }

  function build(wave,strips,cloud=noVolume,second=noVolume){
    return waveRenderer({wave,compact:true},colors,emit,{
      strips,body:cloud,crossing:second,point,dir,lateral,segments,project
    })
  }
  const light=build('arc',[ribbons[0]])
  const lightCross=build('cross',[ribbons[0],skip,ribbons[1]])
  const arc=detailed?build('arc',ribbons.slice(0,2),body):null
  const cross=detailed?build('cross',ribbons,body,crossing):null

  return function draw(w,lod,detail){
    if(!(w.arcRad>0))return false
    const rank=w.level||1,t=w.age,q=t/w.life
    const magic=w.source==='wave'
    paint(colors,w.side?(w.side>0?dawn:dusk):magic?crescent:slash)
    x=w.x
    z=w.z
    angle=w.angle
    radius=w.radius
    halfArc=waveSpan(w)
    dir.set(Math.sin(angle),0,Math.cos(angle))
    e.side.set(dir.z,0,-dir.x)
    e.seed=w.id??Math.floor(angle*271)
    e.contact=w.life
    point.set(x,WAVE_Y,z).addScaledVector(dir,radius)
    const across=radius*Math.sin(halfArc)
    beat.tilt=waveTilt(w,across)
    beat.crossTilt=Math.asin(Math.min(.735,.55/across))
    const gain=waveGain(w)
    const drawWave=detail?(w.evolved?cross:arc):(w.evolved?lightCross:light)
    for(const ribbon of ribbons)ribbon.mesh.visible=false
    if(!detail)body()
    if(!detail||!w.evolved)crossing()
    // Combat grows a wave over its first quarter. Survival starts with
    // a live arc at full span, so sample the remaining flight interval.
    drawWave(t,e,beat,across/1.55,gain,.25+.75*q)

    if(w.side){
      const samples=lod?20:9
      const span=Math.min(q,.25)
      for(let j=0;j<samples;j++){
        const f=j/samples
        returnPoint(w,q-span*f,p)
        returnPoint(w,q-span*(f+1/samples),tangent)
        tangent.y=p.y=WAVE_Y+.06*Math.sin(f*5+t*13)
        tangent.sub(p)
        const size=tangent.length()
        if(size<.0001)continue
        p.addScaledVector(tangent,.5)
        emit(p,tangent,.036*(1-f),size*.87,colors[2],gain*(1-f)*1.44)
      }
    }
    const count=(lod?18:7)+rank*2
    const length=Math.min(Math.hypot(w.vx??0,w.vz??0)*t,.91+.78*radius)
    for(let i=0;i<count;i++){
      const u=i/count*1.98-.99,life=(t*3.1+i*.618)%1
      const a=angle+u*halfArc,dx=Math.sin(a),dz=Math.cos(a)
      const reach=radius*(.68+.21*Math.abs(u))
      const incline=w.evolved?(i%2?beat.crossTilt:-beat.crossTilt):beat.tilt
      p.set(x+dx*reach,WAVE_Y+life*(1-life)*.76+u*across*Math.sin(incline),z+dz*reach)
      p.addScaledVector(dir,-length*life*life)
      tangent.copy(dir).addScaledVector(e.side,.24*u*life)
      tangent.y=.27*life-.12
      const spark=.005*radius*(1.12-.75*life)
      emit(p,tangent,spark,.047+life*.31,colors[i%3?2:4],gain*2.28*(1-life))
    }
    return true
  }
}
