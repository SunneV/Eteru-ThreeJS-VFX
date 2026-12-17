import {MathUtils} from 'three'
import {firstHit,secondHit} from './catalog.js'

const {sin,cos,min,max,exp,PI}=Math
const TAU=2*PI
const ease=MathUtils.smoothstep
const ramp=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
const gate=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
// Seconds, bearing, inclination, height, arc length. Bearings are unwrapped.
// A time-weighted cubic keeps inertia when the plane of a sweep changes.
const keys=[
  [0,-.96,.12,.87,.82],
  [.5,1.57,.14,.97,3.54],
  [1,3.57,.31,1.36,3.74],
  [1.46,6.41,.84,2.38,3.12],
  [2,7.23,1.29,2.87,3.67],
  [2.47,9.81,.59,1.82,3.21],
  [3,14.14,.11,1.12,3.71],
  [3.49,17.74,.51,1.93,3.79],
  [4,20.43,1.37,2.89,5.47],
  [4.24,21.32,1.15,2.67,4.27],
  [4.67,23.37,.11,.73,1.37]
]
function pose(t,orbit){
  let i=0
  while(i<keys.length-2&&t>keys[i+1][0])i++
  const prev=keys[max(0,i-1)],left=keys[i],right=keys[i+1],next=keys[min(keys.length-1,i+2)]
  const d=right[0]-left[0],x=ramp(t,left[0],right[0]),y=1-x
  for(let j=1;j<=4;j++){
    const a=d*(right[j]-prev[j])/(right[0]-prev[0])
    const b=d*(next[j]-left[j])/(next[0]-left[0])
    orbit.setComponent(j-1,left[j]*y*y*(1+2*x)+right[j]*x*x*(1+2*y)+x*y*(y*a-x*b))
  }
}

export function animate(u,r,t,wx,wz){
  const k=r.variant,p=r.loop?(t/r.duration)%1:min(1,t/r.duration)
  const sec=p*r.duration,b=r.loop?p*TAU*(k===2?2:1):sec*1.76
  const hit=k===0?firstHit:k===3?2.09:k===5?.24:100
  const wave=k===0?secondHit:k===3?2.65:k===5?.72:100
  const f=sec-hit,g=sec-wave
  u.seconds.value=sec;u.phase.value=p;u.beat.value=b
  u.breeze.value.set(wx,wz)
  let arch=0,spiral=0,form=0,fall=1,force=1,scale=1,rise=1,gleam=0
  if(k===0){
    pose(sec,u.orbit.value)
    arch=gate(sec,0,.24,4.22,4.72)
    const dip=x=>exp(-45*(sec-x)**2)
    force=1-.86*dip(1.02)-.91*dip(2.49)-.84*dip(3.54)
    spiral=gate(sec,4.48,5.18,6.57,6.99)
    scale=1-.94*ease(sec,6.19,6.95)
    rise=.62+.72*ease(sec,4.97,6.21)
  }else if(k===1||k===4){
    arch=1
    u.orbit.value.set(PI*.5+.37*sin(b),1.31+.183*cos(b),2.88+.12*sin(2*b),5.24+.52*cos(2*b))
  }else if(k===2){
    spiral=1
    scale=.97+.06*sin(b)
    rise=1.48+.38*cos(b)
  }
  if(k===0||k===3){
    fall=ramp(f,-.33,0)**2
    form=ease(f,k===0?-.92:-2.09,k===0?-.39:-.78)
    gleam=gate(f,k===0?-1.36:-2.09,-.71,-.54,-.09)*.60+.34*form*(1-ease(f,-.05,.05))
  }
  const drop=form*(1-ease(f,-.02,.061))
  const blow=gate(f,-.001,.039,.41,.98)
  const surge=gate(g,-.001,.051,k===5?1.06:.84,k===5?2.12:1.75)
  const jets=k===5?gate(g,-.001,.04,1.72,2.85):gate(g,-.001,.04,1.31,2.27)
  if(f>=0)gleam+=1.67*exp(-f*13.)
  if(g>=0)gleam+=1.91*exp(-g*10.)
  u.stage.value.set(force,spiral,scale,rise)
  u.surge.value.set(f,g,fall,form)
  u.lumens.value=gleam
  u.wet.value=r.loop?.84:gate(p,0,.039,.84,1)
  return [arch,spiral,drop,blow,surge,jets]
}
