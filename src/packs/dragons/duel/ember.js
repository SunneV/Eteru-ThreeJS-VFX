import {AdditiveBlending} from 'three'
import {copiesOf,motes,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'
import {DUEL,eased} from './score.js'

// What is left of both when all is over: a feather that still burns and a spark
// that still jumps. They sink, circle each other closer and closer, and become
// one light a hand above the water.
const {fades,one:ONE,ends}=DUEL,f=x=>x.toFixed(3)
const way=grit+`
uniform float uT;
const float ONE=${f(ONE)};
// s -1 the feather, 1 the spark.
vec3 sinks(float s,float T){
  float u=clamp((T-${f(fades-.9)})/(ONE-${f(fades-.9)}),0.,1.),a=1.2+u*u*13.+(s>0.?3.1416:0.),far=3.4*pow(max(0.,1.-u),.8);
  return vec3(cos(a)*far,1.15+10.6*pow(max(0.,1.-u),1.7)+.35*sin(T*2.7+s)*(1.-u),2.+sin(a)*far*.8);
}
float together(float T){return smoothstep(ONE-.10,ONE+.26,T);}
float fading(float T){return smoothstep(${f(fades-.6)},${f(fades)},T)*(1.-smoothstep(${f(ends-.34)},${f(ends-.04)},T));}
`
const feather=way+`
varying float vAlong;
vec3 surface(vec2 u){
  float gone=together(uT);
  if(gone>=1.||uT<${f(fades-.9)})return vec3(0.,-30.,0.);
  float v=u.y,x=u.x*2.-1.,rock=sin(uT*3.1)*.7,turn=uT*1.3;
  vAlong=v;
  // It rocks from side to side as it sinks, its tip hangs behind.
  float wide=.58*pow(sin(3.1416*pow(clamp(v*.96+.02,0.,1.),.72)),.8)*(1.-gone);
  vec3 p=vec3(x*wide,(v-.45)*3.9*(1.-gone),.22*sin(v*2.6-uT*3.4)+.10*x*x);
  p.xy=mat2(cos(rock),-sin(rock),sin(rock),cos(rock))*p.xy;
  p.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p.xz;
  return sinks(-1.,uT)+p;
}
`
const featherPaint=way+both+`
varying float vAlong;
vec4 paint(Hit h){
  float x=h.uv.x*2.-1.,v=vAlong,ax=abs(x);
  vec4 n=grit(vec3((v*2.-ax*.4)*3.4-uT*1.5,ax*1.7,2.)),m=grit(vec3((v*2.-ax*.4)*11.-uT*2.2,ax*3.+n.x,5.));
  float left=1.-ax-.55*n.x*(.4+v)-.25*m.x+.30*(1.-v);
  if(left<0.)discard;
  float quill=smoothstep(.10,.02,ax),rim=exp(-left*9.),barb=1.-abs(2.*m.x-1.);
  float hot=.34+.95*rim+.8*quill+.55*barb*n.y-.30*smoothstep(.5,.75,n.z);
  return vec4(heated(hot*1.18)*fading(uT)*1.6,1.);
}
`
// seat.x -1 what the feather loses, 1 what the spark throws, 0 the light itself.
const mote=way+`
varying vec2 vLit;
vec4 mote(float x){
  float T=uT+(x-life)*5.;
  vLit=vec2(0.,seat.x);
  if(seat.x==0.){
    float one=together(T),jump=mix(.75+.25*sin(T*43.+seat.y*5.),.95+.05*sin(T*4.4),one);
    vec3 at=mix(sinks(1.,T),vec3(0.,1.15,2.),one);
    float beat=1.+1.9*smoothstep(ONE-.04,ONE+.36,T)*exp(-max(0.,T-ONE-.36)*1.3);
    vLit=vec2(fading(T)*jump*beat*(seat.y<.5?1.3:.34),mix(1.,-.42,one));
    return vec4(at,(seat.y<.5?.26:2.1)*(1.+.9*(beat-1.)*.4));
  }
  float born=${f(fades-.6)}+seat.y*${f(ends-fades-.1)},t=T-born;
  if(t<0.||t>1.)return vec4(0.);
  vec3 dir=normalize(cellular3(vec3(seat.w,trait.x*9.,1.))-.5);
  vec3 p=mix(sinks(seat.x,born),vec3(0.,1.15,2.),together(born))+dir*(seat.x>0.?2.6:.9)*(1.-exp(-2.8*t))*(.4+trait.y)-vec3(0.,(seat.x>0.?1.5:-.35)*t*t,0.);
  vLit.x=(1.-t)*(1.-t)*fading(T)*(.5+.9*trait.z);
  return vec4(p,.014+.020*trait.w);
}
`
const speck=`
uniform vec3 body,glow,body2,glow2;
varying vec2 vLit;
vec4 speck(vec2 q,float speed){
  float r=length(q);
  if(r>1.)discard;
  vec3 a=mix(mix(body,glow,.65),mix(body2,glow2,.6),smoothstep(-.6,.6,vLit.y));
  float core=smoothstep(.45,0.,r),halo=pow(max(0.,1.-r),2.6);
  return vec4((a*halo*.9+mix(a,vec3(1.),.6)*core*2.2)*vLit.x,min(1.,(core+halo)*vLit.x));
}
`
export function lastLight(group,{roll,uniforms,detail}){
  const own={...uniforms,uGrit:{value:gritTile()}}
  surface(group,{name:'The last feather',columns:detail.pick(14,10,6),rows:detail.pick(30,20,12),uniforms:own,detail,shape:feather,paint:featherPaint,order:3,copies:copiesOf(1,()=>[[0,0,0,0],[0,0,0,0]])})
  motes(group,{name:'The last light',uniforms:own,detail,mote,speck,stretch:3,order:6.6,blending:AdditiveBlending,copies:copiesOf(detail.copies(170,40),i=>i<2?[[0,i,0,0],[0,0,0,0]]:[[i%2?1:-1,roll.next(),0,roll.range(0,40)],[roll.next(),roll.next(),roll.next(),roll.next()]])})
}
// How strong it lights the lake, and where it is.
export const lastPower=T=>T<fades-.6?0:Math.min(1,(T-fades+.6)/.6)*(.8+.9*eased(ONE-.04,ONE+.36,T)*Math.exp(-Math.max(0,T-ONE-.36)*1.3))*Math.max(0,Math.min(1,(ends-.04-T)/.3))
