import * as T from 'three'
import {reliquary} from './reliquary.js'
import {royalPrism} from './royalPrism.js'
import {surfaces} from './surfaces.js'
import {geometry} from './geometry.js'
import {props} from './props.js'
import {recoil} from './response.js'
import {focusOf,vaultHits} from './score.js'
import {variants} from './variants.js'

interface VaultFrame {
  pulse?:(p:number,radius?:number)=>void
  pivot?:number
  t?:number
  h?:number
  w?:number
  v?:number
  z?:number
  wx?:number
  wz?:number
  a?:number
  b?:number
  c?:number
  d?:number
  lag?:number
  kick?:number
}


const {sin:S,cos:C,PI:pi,min,max}=Math,tau=2*pi
const cycle=x=>x-Math.floor(x)
const u=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const sub=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z]
const polar=(p,R,a,z=0)=>sub(p,R*C(a),R*S(a),z)
const hor=(p,R,a,y=0)=>sub(p,R*C(a),y,R*S(a))
const lerp=(p,b,x)=>[p[0]+(b[0]-p[0])*x,p[1]+(b[1]-p[1])*x,p[2]+(b[2]-p[2])*x]
const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i*tau/n,i,i/n)}
const sides=fn=>{fn(-1);fn(1)}
const o=[0,2.52,0],floor=[0,.065,0]

export function vault(group,r){
  const hero=r.reliquaryMode?reliquary(group,r):r.variant===32?royalPrism(group,r):null
  const k=r.variant??0
  const buffers=surfaces(group,r)
  const {uni,detail,steps,globe,corona}=buffers
  const random=i=>{const x=S(i*118.31+((r.seed??r.id)%104729)*.07887)*43758.5453;return x-Math.floor(x)}
  const seed=random(0)*tau
  const alternate=r.seed!=null&&r.seed!==r.id
  // Preserve the contact point in time. Variants change the angle of approach
  // and the speed on either side of the impact without changing the motif.
  const bias=alternate?(random(51)-.5)*.51:0
  group.rotation.y=alternate?(random(91)-.5)*.74:0
  uni.grain.value=seed
  const baseKit={uni,corona,detail,steps,random,seed,k,sub,polar,hor,lerp,each,sides,o,floor,globe,u,cycle}
  const kit:typeof baseKit & VaultFrame & ReturnType<typeof geometry> & ReturnType<typeof props>=baseKit as typeof baseKit & ReturnType<typeof geometry> & ReturnType<typeof props>
  const writer=geometry(kit,buffers,r.loop)
  Object.assign(kit,writer)
  Object.assign(kit,props(kit))
  const pivot=focusOf(k),hit=vaultHits[k]
  function pulse(p,R=1.5){
    const {h,flare}=kit
    if(hit)recoil(kit,p,(h-pivot)*r.duration,R,hit[1])
    else{
      uni.spark.value.set(...p)
      const glow=Math.exp(-((h-pivot)**2)*119)
      flare(p,R*(1+glow*.54),glow*1.12)
    }
  }
  const scene=variants[k]
  kit.pulse=pulse;kit.pivot=pivot
  return (time,wx=0,wz=0)=>{
    const h=r.loop?cycle(time/r.duration):min(1,max(0,time/r.duration))
    const t=r.loop?tau*h:time
    const life=r.loop?1:u(h,0,.127)*(1-u(h,.825,1))
    uni.life.value=life;uni.now.value=t;uni.phase.value=h;uni.force.value.set(wx,wz)
    uni.spark.value.set(0,2.47,0);uni.strength.value=0;uni.age.value=-1
    writer.begin()
    const w=tau*h
    const approach=u(h,pivot*.42,pivot),release=u(h,pivot,min(.94,pivot+.283))
    kit.t=t;kit.h=h;kit.w=w;kit.v=S(w);kit.z=C(w);kit.wx=wx;kit.wz=wz
    kit.a=u(h,.025,pivot*.58)
    kit.b=approach+bias*approach*(1-approach)
    kit.c=release-bias*release*(1-release)
    kit.d=u(h,.73,.96)
    kit.lag=h-pivot
    kit.kick=h<pivot?0:S((h-pivot)*36)*Math.exp(-12*(h-pivot))
    if(hero)hero(t,wx,wz,kit)
    else scene?.(kit)
    writer.finish()
  }
}
