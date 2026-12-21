import * as T from 'three'
import {smooth,stream} from '../../combat/math.js'
import {meteorPoint} from '../../combat/meteor.js'
import {pressure,ejecta,cloud} from '../../packs/bolide/shaders.js'
import {BOLIDE_CAPACITY,bolideFlight,bolideLayer} from '../skyFx/bolides.js'
import {forEachMeteor,planDescent} from './meteorPlan.js'

function rainLayers(parent,u){
  const random=stream(37,114)
  const mote=()=>[random(),random(),random()]
  const plumes=bolideLayer(parent,u,cloud,new T.PlaneGeometry(1,1),'mote',9,mote)
  const fragments=bolideLayer(parent,u,ejecta,new T.PlaneGeometry(1,1),'mote',124,mote)
  const waves=bolideLayer(parent,u,pressure,new T.PlaneGeometry(1,1,56,4),'form',9,i=>[i+3])
  return (t,lod,count)=>{
    plumes(t>0,lod===2?9:lod*3,count)
    fragments(true,24+50*lod,count)
    waves(t>0,1+lod*4,count)
  }
}

export function meteorRain(stage,colors,_emit,extent){
  const {u,draw:flight}=bolideFlight(stage,colors)
  const draw=rainLayers(stage,u)
  const e={origin:new T.Vector3(),landing:new T.Vector3(),launch:0,strike:0}
  const head=new T.Vector3(),dir=new T.Vector3()
  const local=new T.Matrix4()
  let t,scale,flying
  function sample(x,z,radius,arrival,i){
    const size=radius*scale
    const landing=e.landing.set(x,0,z).applyMatrix4(local)
    planDescent(e,size,arrival,i)
    meteorPoint(e,t,head)
    dir.subVectors(landing,e.origin).normalize()
    const age=t-arrival
    const fade=smooth((t-e.launch)/.19)*(1-smooth(age/.15))
    if(fade>.001)flying=true
    u.heads.value[i].set(head.x,head.y-12*Math.max(0,age),head.z,fade)
    u.roots.value[i].set(landing.x,landing.z,age,size)
    u.tails.value[i].set(dir.x,dir.y,dir.z,1)
  }
  return (cast,lod)=>{
    t=cast.age-cast.impact
    scale=extent/cast.radius
    flying=false
    stage.updateWorldMatrix(true,false)
    local.copy(stage.matrixWorld).invert()
    u.clock.value=cast.age
    u.phase.value=cast.age/cast.duration
    u.seed.value=(cast.seed%811)*.037
    u.heat.value=smooth(1+t/.84)
    const count=forEachMeteor(cast,sample)
    for(let i=count;i<BOLIDE_CAPACITY;i++){
      u.heads.value[i].set(0,0,0,0)
      u.roots.value[i].set(0,0,-1,0)
      u.tails.value[i].set(0,-1,0,0)
    }
    flight(flying,t<1.46,lod,count)
    draw(t,lod,count)
  }
}
