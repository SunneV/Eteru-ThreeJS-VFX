import {DataTexture,FloatType,RGBAFormat,Vector4} from 'three'
import {prepare,shine,strokePlan} from '../cutKit.js'
import {bite,bout,clash,counter,release,target} from './motion.js'
import {duelists} from './steel.js'
import {hitEffects} from './hits.js'
import {trails} from './wakes.js'

export const plan=seed=>strokePlan('sunParry',seed,193)

function recoil(t,rate){
  return t<0?0:Math.exp(-t*rate)*Math.sin(t*47)
}

export function shot(t,eye,aim,k,sign,size){
  const jolt=(recoil(t-clash,12)+1.4*recoil(t-counter,10))*k
  aim[0]+=sign*jolt*.101*size
  aim[1]-=jolt*.084*size
  eye[2]+=jolt*.51*size
  return sign*(jolt*.041+.083*k*Math.sin(6.7*t)*Math.exp(-((t-1.74)**2)))
}

export default function sunParry(stage){
  const s=prepare(stage,plan(stage.recipe.seed)),side=-s.own.direction
  const {data,count,impacts}=bout(s.own,s.duration)
  const texture=new DataTexture(data,count,4,RGBAFormat,FloatType)
  texture.needsUpdate=true
  s.uniforms.uBout={value:texture}
  const ground=([x,y,z,t])=>({value:new Vector4(side*x,y,z,t)})
  s.uniforms.uFloor=ground(impacts[0])
  s.uniforms.uSkip=ground(impacts[1]??[0,0,0,10])
  const swords=duelists(s),wake=trails(s),hits=hitEffects(s)
  const spot=s.picture.contact
  const kick=(t,when,k)=>t<when?0:Math.exp(-(t-when)*k)
  const update=t=>{
    swords.visible=t>.016&&t<s.duration-.04
    wake(t)
    hits(t)
    const fire=kick(t,clash,7),hot=kick(t,counter,6),bounce=kick(t,impacts[0][3],8)
    const live=Math.max(0,Math.min(1,t/.27,(s.duration-.04-t)/.52))
    const contact=t<release?bite(t,spot):t<impacts[0][3]?target:impacts[0]
    spot[0]=contact[0]*side
    spot[1]=contact[1]
    spot[2]=contact[2]
    shine(s,spot[0],spot[1],spot[2],(4+36*fire+34*hot+27*bounce)*live)
    s.picture.blur=.27*fire*fire+.28*hot*hot+.11*bounce*bounce
    s.picture.shaft=.29*fire+.26*hot+.12*bounce
    s.picture.hush=.57*Math.exp(-(((t-clash+.08)/.13)**2))+.64*Math.exp(-(((t-counter+.095)/.15)**2))
  }
  return update
}
