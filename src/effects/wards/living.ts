import * as T from 'three'
import {legacyAureole} from '../../shared/aureole/index.js'
import {inferno} from '../cinema/inferno.js'
import {wardTraits} from './catalog.js'
import {motion} from './motion.js'

const {smoothstep}=T.MathUtils

// Keep the original laminated, translucent petals. Contact is defined on
// the rim of the outer whorl. The projectile, pressure and tear share it.
export function lotus(group,r){
  const site=new T.Vector3(-.44,2.52,2.91)
  const pulse=motion(group,r,site,{ambient:false})
  const {age,shatter,charge,turn}=pulse.uniforms
  function petals(us){
    const t=age.value*r.duration
    us.hitA.value.copy(site)
    us.phaseA.value=t
    us.forceA.value=t>=0?Math.exp(-4.3*t):0
    us.openWard.value=1.12*charge.value-.06
    us.petalTurn.value=turn.value
    us.petalBreak.value=pulse.uniforms.rupture.value
    us.petalSplit.value=shatter.value*smoothstep(age.value,.024,.52)
    us.afterglow.value=charge.value*(1-us.petalSplit.value)
    us.restore.value=1-smoothstep(us.petalSplit.value,.48,.99)
    us.tear.value=(us.petalBreak.value?.63:1.24)*us.petalSplit.value
  }
  const flower=legacyAureole(group,{...r,loop:true},{petals})
  return (time,wx,wz)=>{
    pulse.update(time/r.duration%1)
    flower(time,wx,wz)
  }
}

// Give the eye of the storm a readable silhouette in the cinematic view.
export function eyeCamera(s,pose,phase,travel,gate,sign,reach,weight){
  if(!s.shieldMode||wardTraits(s).sand)return
  const lift=Math.sin(Math.PI*phase)**2
  pose.lift=reach*(1.9+7.86*lift)
  pose.aim=-.47*weight
  pose.zoom=1-.034*weight
}

// A volumetric column catches the missile in its waist. The funnel bends
// downwind, then recovers or lifts clear of its footing after a breach.
export function twister(group,r){
  const wind=new T.Group()
  wind.name='Wind shear'
  group.add(wind)
  const pulse=motion(group,r,new T.Vector3(-1.39,2.26,1.66),{ambient:false,cyclone:true})
  const shape=r.variationProfile
  const shear=shape?.spin??0
  const spin=inferno(wind,{...r,turbulence:.63*(r.turbulence??1),density:.84*(r.density??1)},pulse.uniforms)
  const {age,shatter,drain,charge}=pulse.uniforms
  return (time,wx=0,wz=0)=>{
    pulse.update(time/r.duration%1)
    const t=Math.max(0,age.value)
    const gust=Math.sin(t*21)*Math.exp(-8*t)
    const split=shatter.value*smoothstep(t,.036,.53)
    const scale=charge.value*(1-split)
    const width=Math.max(.001,scale*(1+.09*gust-.17*drain.value*Math.sin(5.3*t)+1.2*split))
    wind.visible=scale>.002
    wind.scale.set(width*(1+shear*.29),Math.max(.001,scale),width*(1-shear*.22))
    wind.position.y=4.46*split
    if(pulse.uniforms.rupture.value===1){
      wind.scale.multiplyScalar(1-.8*split)
      wind.position.y=2.62*split
    }
    wind.rotation.z=-.047*gust+.097*shear*Math.sin(time*2.7)
    wind.rotation.y=(pulse.uniforms.rupture.value===1?split*4:0)+shear*2.4
    spin(time,wx+gust*3.1,wz)
  }
}
