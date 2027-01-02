import {AdditiveBlending,Vector4} from 'three'
import {pi,polar,sat,tau} from '../../../core/glsl/math.js'
import {copiesOf,dice,motes} from '../../../core/formKit/index.js'
import {time} from '../../../core/choreography/stage.js'

// Counts are authored parts, never a function of particle density or distance.
export function structure(seed,lo,hi){
  const r=dice(seed,27)
  return {count:r.int(lo,hi),layout:r.int(0,2),direction:r.sign(),size:r.range(.91,1.08),
    pattern:r.range(0,6.283),path:r.range(.74,1.26)}
}

export function prepare(stage,p){
  stage.uniforms.uPlan={value:new Vector4(p.count,p.layout,p.direction,p.size)}
  stage.uniforms.uFlow={value:new Vector4(p.pattern,p.path,0,0)}
}

export const optics=time+`
uniform vec4 uPlan,uFlow;
${tau}${pi}${sat}${polar}
float peak(float v){return exp(-v*v);}
float burst(float a,float k){return 1.-exp(-max(0.,a)*k);}
float bell(float a,float fade){return step(0.,a)*exp(-max(0.,a)*fade);}
`

// A packet of particles keeps its initial conditions as lower LODs thin its tail.
export function points(s,name,count,mote,{speck,stretch=4,blending=AdditiveBlending,order=6,fit=true}:{
  speck?:string,stretch?:number,blending?:import('three').Blending,order?:number,fit?:boolean
}={}){
  const {group,detail,uniforms}=s,roll=dice(s.recipe.seed,115+name.length)
  const rand=()=>[roll.next(),roll.next(),roll.next(),roll.next()]
  const n=detail.copies(Math.ceil(count*detail.pick(1,.58,.23)),12)
  return motes(group,{name,detail,uniforms,stretch,fit,order,blending,copies:copiesOf(n,()=>[rand(),rand()]),
    mote:optics+mote,speck:optics+(speck??`
vec4 speck(vec2 f,float speed){
  float r=dot(f,f);
  vec3 c=mix(uBody,uGlow,smoothstep(.22,.96,vTrait.z));
  return vec4(c*(1.4+3.1*uPower),max(0.,exp(-r*4.)-.023)*(.45+.55*vSeat.w));
}`)})
}

// Noise is anchored to the sky direction. Two shells of stars have different parallax.
export const galaxy=`
vec3 fleck(vec3 v,float k){
  vec3 q=v*k,cell=floor(q),p=fract(q)-.5,key=cellular3(cell);
  p+=(key-.5)*.57;
  float w=.035+.076*key.y;
  return mix(uGlow,uBody,key.x)*smoothstep(.88,1.,key.z)*exp(-dot(p,p)/(w*w))*5.;
}
vec3 skyBehind(vec3 eye,vec3 ray){
  vec3 far=normalize(ray+eye*.013),close=normalize(ray+eye*.053);
  vec3 p=far*4.+uFlow.x;
  float smoke=strata(p+2.3*strata(p.yzx+uT*.055)),band=peak((far.y+far.x*.44+.48*(smoke-.5))*6.);
  vec3 c=mix(.007*uDeep,uDeep*.61+uBody*.3,sat(band*(.11+smoke*smoke*1.6)));
  return c+fleck(far,79.)+fleck(close,32.);
}
`
