import {copiesOf,motes} from '../../core/formKit/index.js'
import {STORM,strokes} from './timing.js'

// Water: the rain that falls out of the storm, and what the wings throw off
// when they beat. Both are seen only in the light that stands behind them.
const {take,opens,slams,roars}=STORM
const drop=`
uniform vec4 uFlash,uLamp;
uniform float uT;
uniform vec3 deep,body,glow;
varying float vLit;
vec3 eye(){return (inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;}
// Light that comes through a drop from behind is much stronger.
float lit(vec3 p,vec3 e){
  vec3 f=uFlash.xyz-p,v=normalize(p-e);
  float l=length(f),through=.35+1.6*pow(max(0.,dot(v,f/l)),3.);
  return .115+through*uFlash.w/(1.+l*l/700.)*.075+uLamp.w/(1.+dot(uLamp.xyz-p,uLamp.xyz-p)/30.)*.35;
}
`
const RAIN=[30,22,30],rain=drop+`
const vec3 BOX=vec3(${RAIN.map(v=>v.toFixed(1)).join()}),FALL=vec3(3.4,-19.,1.6);
vec4 mote(float x){
  // The box goes with the lens, the drops stay where they are.
  vec3 e=eye(),p=mod(seat.xyz*BOX+FALL*(.86+.28*trait.x)*uT-e+BOX*.5,BOX)-BOX*.5+e;
  float far=distance(p,e),size=max(.0030,far*.0011);
  vLit=lit(p,e)*smoothstep(2.2,5.,far)*smoothstep(15.,9.,far)*smoothstep(46.,32.,p.y)*step(.05,p.y)*.0030/size*(.4+trait.y)*3.7;
  if(vLit<.002)return vec4(0.);
  return vec4(p+FALL*(x-life)*${take.toFixed(1)},size);
}
`
const line=`
uniform vec3 body,glow;
varying float vLit;
vec4 speck(vec2 f,float speed){
  float p=(1.-f.x*f.x)*(1.-f.y*f.y)*vLit;
  return vec4(mix(vec3(.62,.78,1.),glow,.35)*p,min(1.,p));
}
`
// seat: where the wing lets go of it and when, trait: its speed and number.
const spray=drop+`
vec4 mote(float x){
  float t=uT+(x-life)*${take.toFixed(1)}-seat.w;
  vLit=0.;
  if(t<0.||t>1.5)return vec4(0.);
  vec3 p=seat.xyz+trait.xyz*(1.-exp(-t*1.5))/1.5+vec3(.9,-4.9*t,.4)*t;
  if(p.y<.04)return vec4(0.);
  vec3 e=eye();
  float far=distance(p,e),size=max((.012+.020*fract(trait.w*7.3))*(1.-.4*t),far*.0013);
  vLit=lit(p,e)*2.4*smoothstep(2.,6.,far)*smoothstep(1.5,.7,t)*min(1.,.02/size);
  return vec4(p,size);
}
`
const pearl=`
uniform vec3 body,glow;
varying float vLit;
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  float p=pow(max(0.,1.-r),1.4)*vLit*1.6;
  return vec4(mix(vec3(.62,.78,1.),glow,.5)*p,min(1.,p));
}
`
export function stormRain(group,{roll,uniforms,detail,flight,vector}){
  motes(group,{name:'Rain',uniforms,detail,mote:rain,speck:line,stretch:70,order:8,copies:copiesOf(detail.copies(3600,420),()=>[[roll.next(),roll.next(),roll.next(),0],[roll.next(),roll.next(),0,0]])})
  // Strokes, the blow of the landing and the wings that are thrown open.
  const beats=[...strokes.map(([t,long,power])=>[t+long*.30,long*.42,power]),[opens,.35,1.6],[slams,.12,1.3],[roars+.02,.2,1]],rows=[],now=vector(),then=vector()
  for(const [t,long,power] of beats)for(let i=0,n=detail.copies(Math.round(58*power),8);i<n;i++){
    const w=i%2,at=t+roll.range(0,long),a=roll.int(2,9),b=a===2?6:a<6?a+4:a-4,u=roll.next(),joint=(time,out)=>{flight.joint(w,a,time,out);return out.lerp(flight.joint(w,b,time,vector()),u)}
    joint(at,now);joint(Math.min(take,at+.03),then).sub(now).divideScalar(.03)
    then.multiplyScalar(.42).add(vector().set(roll.range(-1.6,1.6),roll.range(-1.2,1.8),roll.range(-1.6,1.6)))
    rows.push([[...now.toArray(),at],[...then.toArray(),roll.next()]])
  }
  motes(group,{name:'Water off the wings',uniforms,detail,mote:spray,speck:pearl,stretch:2.6,order:8,copies:copiesOf(rows.length,i=>rows[i])})
}
