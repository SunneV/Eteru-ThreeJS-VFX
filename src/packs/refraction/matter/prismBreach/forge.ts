import {AdditiveBlending} from 'three'
import {copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {frame} from '../scene.js'
import {train} from './glass.js'

export const charges=[1.08,2.42,3.8]
export const transit=10.3*.048

// Three charges are drawn into the same source. Only after the last is
// stored can the core collapse along the axis of the beam.
const power=train+`
const vec3 source=vec3(-6.5,2.,0.);
float stored(float t){
  return .27*smoothstep(.43,1.08,t)+.34*smoothstep(1.76,2.42,t)+.39*smoothstep(3.14,3.8,t);
}
float beat(float t){
  return .62*bell((t-1.08)*11.)+.81*bell((t-2.42)*9.)+bell((t-3.8)*8.);
}
float contract(float t){
  return smoothstep(.12,.77,t)*outAt(uHit-.67,uHit-.15,t);
}
vec3 pathToCore(float t,float arrival,float phase,float distance,float tilt){
  float delay=arrival-t;
  float radius=distance*smoothstep(-.07,1.19,delay);
  float a=phase+uDirection*(.79*t+2.91*delay+1.36*sin(1.84*delay));
  vec3 p=vec3(unitAt(a),.28*sin(a*2.7+uPattern));
  p.yz=spun(tilt)*p.yz;
  p.xy=spun(arrival*uPath)*p.xy;
  return source+p*radius;
}
`

const emitter=power+`
vec3 surface(vec2 q){
  float a=turn*q.x,h=(q.y-.5)*3.14159265;
  vec3 v=vec3(sin(h),cos(h)*unitAt(a));
  float r=(.19+.72*stored(uT))*contract(uT);
  float noise=lattice(v*3.1+vec3(uT*2.4,0.,uPattern));
  v.yz=spun(1.7*uT*uDirection)*v.yz;
  float squeeze=smoothstep(uHit-.85,uHit-.43,uT);
  v*=vec3(1.+squeeze*.35,1.-squeeze*.47,1.-squeeze*.47);
  return source+v*r*(.72+.41*noise+.23*beat(uT));
}
`
const plasma=power+`
vec4 paint(Hit h){
  vec3 p=h.pos-source;
  float r=fresnel(h.normal,h.view,3.);
  vec3 flow=vec3(p.x,spun(uT*uDirection)*p.yz);
  float n=strata(4.5*flow+uPattern-uT*.86);
  float fillet=bell((n-.51)*14.);
  float charge=stored(uT);
  float core=gloss(h.normal,h.view,12.);
  vec3 shine=mix(uDeep,uBody,n)*(.68+.94*r+fillet*1.42);
  shine+=uBody*charge*(.29+1.11*r+.36*core);
  shine+=uGlow*(.82*fillet+.57*r+.23)*(.09+beat(uT)+.64*smoothstep(4.,4.39,uT));
  return vec4(shine,1.);
}
`

const streams=power+`
vec3 surface(vec2 q){
  if(seat.w>.5){
    // Each pulse leaves a live arc in orbit. The last six crescents
    // converge at the distant focus, leaving the centre clear to strike.
    bool target=seat.w>1.5;
    float charge=stored(uT);
    vec3 hub=target?focus:source;
    float a=seat.y+uDirection*(uT*(target?1.87:3.51)+q.x*(target?2.36:3.1));
    float wall=target?outAt(uHit-.18,uHit+.12,uT):outAt(uHit-.59,uHit-.16,uT);
    float r=target?.44+seat.z*wall:.29+.71*charge+.18*trait.y;
    float bend=target?0.:sin(5.*a+trait.x+2.35*uT)*.041;
    float halfWidth=target?.068:.095;
    float radius=r+bend+(2.*q.y-1.)*halfWidth;
    if(!target)radius*=wall;
    vec3 p=vec3(radius*unitAt(a),target?0.:.18*sin(a+seat.y));
    p.yz=spun(trait.x)*p.yz;
    p.xz=spun(target?.53:seat.y+uT*.71*uDirection)*p.xz;
    return hub+p;
  }
  float stamp=seat.x+(1.-q.x)*.53;
  vec3 p=pathToCore(uT,stamp,seat.y,seat.z,trait.x);
  vec3 future=pathToCore(uT+.015,stamp,seat.y,seat.z,trait.x);
  vec3 edge=normalize(cross(future-p,eyePoint()-p)+vec3(1e-6));
  float width=(.051+.068*trait.y)*(.24+.76*q.x);
  return p+edge*(q.y*2.-1.)*width;
}
`
const ribbon=power+`
vec4 paint(Hit h){
  if(h.seat.w>.5){
    bool target=h.seat.w>1.5;
    float arrive=smoothstep(h.seat.x-.31,h.seat.x+.09,uT);
    float fade=target?outAt(uHit+.018,uHit+.102,uT):outAt(uHit-.59,uHit-.16,uT);
    float s=abs(h.uv.y*2.-1.);
    float n=lattice(vec3(h.uv.x*13.,h.seat.y,uT*3.));
    float tail=sin(h.uv.x*3.14159);
    float width=bell(s*3.4)+outAt(.0,1.,s)*.34;
    vec3 c=mix(uBody,uGlow,.26+.27*n);
    if(target){
      float split=smoothstep(uHit-.48,uHit-.05,uT);
      c=mix(c,mix(vec3(1.,.27,.036),uGlow,.39*n),split);
    }
    return vec4(c,arrive*fade*tail*width*(.32+.72*n)*(target?1.24:.87));
  }
  float until=h.seat.x-uT;
  float fade=outAt(.72,1.02,until)*smoothstep(-.12,.09,until)*smoothstep(.0,.21,uT);
  float s=abs(h.uv.y*2.-1.);
  float core=bell(s*3.)+outAt(.0,1.,s)*.34;
  float noise=lattice(vec3(h.uv.x*9.,h.seat.z,uT*4.));
  vec3 c=mix(uDeep,uBody,.59+.41*noise);
  c+=mix(uBody,uGlow,.57)*core*bell((until-.14)*4.);
  return vec4(c,fade*h.uv.x*core*(.4+1.1*noise));
}
`
const spin=power+`
vec4 mote(float q){
  float t=q*uDuration;
  float arrival=seat.x+.29*trait.y-.12,delay=arrival-t;
  if(delay<-.1||delay>1.17)return vec4(0.);
  vec3 p=pathToCore(t,arrival,seat.y,seat.z,trait.x);
  p+=wander(t*.42,trait.z*23.)*(.024+.37*trait.w*trait.w);
  float size=smoothstep(-.08,.14,delay)*outAt(.84,1.17,delay);
  return vec4(p,seat.w*size*smoothstep(0.,.31,t));
}
`
const gem=frame+`
vec4 speck(vec2 f,float speed){
  float center=bell(length(f)*2.8);
  vec3 c=mix(uBody,uGlow,.13+.47*center);
  return vec4(c*(.7+center),outAt(.0,1.,length(f)));
}
`

export function forge({group,recipe,uniforms,detail,loose,own,hit}){
  const base={uniforms,detail},roll=dice(recipe.seed,633)
  const streamsCount=3*own.count
  const directions=copiesOf(streamsCount+18,i=>{
    const k=i%3,angle=Math.floor(i/3)*Math.PI*2/own.count+k*1.31
    if(i>=streamsCount+12)return [[4.39,i*1.0472,i%2?.87:.65,2],[0,0,0,0]]
    if(i>=streamsCount)return [[charges[k],angle,1,1],[roll.range(-1.41,1.41),roll.next(),0,0]]
    return [[charges[k],angle,roll.range(1.89,2.54),0],[roll.range(-1.37,1.37),roll.next(),0,0]]
  })
  const core=surface(group,{...base,name:'Cold forge',shape:emitter,paint:plasma,columns:detail.pick(84,46,26),
    rows:detail.pick(40,25,15),closed:true})
  const influx=surface(group,{...base,name:'Three influxes',shape:streams,paint:ribbon,copies:directions,
    transparent:true,blending:AdditiveBlending,columns:detail.pick(48,28,15),rows:detail.pick(5,3,2),flat:true})
  const sparks=motes(group,{...base,name:'Drawn sparks',copies:copiesOf(loose(3670),i=>{
    const j=i%streamsCount*4
    const [at,a,r]=directions.seat[0].subarray(j,j+3)
    const tilt=directions.trait[0][j]
    return [[at,a,r,roll.range(.007,.036)*detail.pick(1,1.31,1.93)],[tilt,roll.next(),roll.next(),roll.next()]]
  }),mote:spin,speck:gem,fit:true,stretch:3.71})
  return t=>{
    // The crescents at the target outlive the source and its sparks.
    core.visible=t<hit-.1
    influx.visible=t<hit+.16
    sparks.visible=t<4.13
  }
}
