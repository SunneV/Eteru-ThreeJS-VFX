import {lcg} from '../../core/rng.js'
import * as T from 'three'
import {sculpt} from './reliquary.js'
import {relic} from './relic.js'
import {uniform} from './profileBatch.js'
import {createEmpowerBatch} from './empowerBatch.js'
import {empowerRibbons} from './empowerRibbons.js'
import {empowerSeal,empowerSphere} from './empowerSeal.js'
import {empowerLight,empowerParticles} from './empowerLight.js'

const smooth=x=>x*x*(3-2*x)
const speeds=[1,1.31,.84,.72,.95,1.19,1.58,.63]

export function empower(group,r){
  const index=Number.isInteger(r.variant)?r.variant:r.id-2581
  const family=Math.floor(index/8),material=index%8,is=(...n)=>n.includes(family)
  const cinematic=r.style==='cinematic',natural=r.style==='natural',toon=r.style==='toon',paint=r.style==='stylized'
  const duration=Math.max(.08,r.duration||3)
  const detail=[1,.84,.59,.41][r.lod]??1
  const amount=Math.max(.15,Math.min(2.2,r.density??1))
  const rand=lcg((r.seed??r.id)^Math.imul(index+19,16199))
  const [ink,mid,tip]=r.colors.map(c=>uniform(new T.Color(c)))
  const uniforms={ink,mid,tip,wind:uniform(new T.Vector2()),tempo:uniform(0),phase:uniform(.4),gain:uniform(1),launch:uniform(1),
    style:uniform(cinematic?0:natural?1:paint?2:3),force:uniform(r.turbulence??1),element:uniform(material),seedPhase:uniform(rand()*6.28),release:uniform(0)}
  const draw=createEmpowerBatch({group,uniforms,detail,rand,toon})
  const context={family,is,detail,amount,toon,cinematic,natural,paint,eco:r.quality==='eco'}
  // Construction order controls the random stream and the order of meshes
  // with identical render priorities.
  empowerSeal(draw,context)
  sculpt(group,uniforms,family,r.lod)
  empowerRibbons(draw,context)
  empowerSphere(draw,context)
  if(is(5))relic(group,uniforms,r.lod)
  empowerLight(draw,context)
  empowerParticles(draw,context)

  const speed=speeds[material]
  return (time,wx=0,wz=0)=>{
    const progress=Math.min(1,Math.max(0,time/duration))
    const attack=smooth(Math.min(1,progress/.27))
    const decay=smooth(Math.min(1,(1-progress)/.23))
    const t=time
    uniforms.tempo.value=t*speed
    uniforms.phase.value=r.loop?.5+.5*Math.sin(t*1.54):progress
    uniforms.gain.value=r.loop?1:smooth(Math.min(1,progress/.11))*decay
    uniforms.launch.value=r.loop?1:attack*(.65+.35*decay)
    uniforms.release.value=r.loop?.28+.25*Math.sin(t*4.72):1.66*Math.exp(-Math.abs(progress-.33)*15.)
    uniforms.wind.value.set(wx,wz)
    group.visible=uniforms.gain.value>0
  }
}
