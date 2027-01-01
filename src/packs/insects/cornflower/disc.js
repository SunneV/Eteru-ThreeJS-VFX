import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {pigment} from './pigment.js'

// The upper surface is continuous with the landing plane used by the feet.
// The stalks carry their own pollen tips in a seeded phyllotactic spiral.
const bed=frame+`
uniform vec4 uBloom;
vec3 surface(vec2 q){
  float t=q.y*3.141593,r=1.037*sin(t);
  vec2 xz=unitAt(turn*q.x)*r;
  float y=-.34+.238*cos(t)-.017*r*r;
  return vec3(0.,uBloom.x,0.)+vec3(xz.x,y,xz.y)*uBloom.y;
}
`
const tissue=pigment+`
vec4 paint(Hit h){
  float noise=lattice(h.pos*29.);
  if(h.pos.y<.012||wilt(.4,noise)<0.)discard;
  vec3 c=mix(vec3(.009,.058,.044),vec3(.098,.031,.044),smoothstep(-.22,.6,h.normal.y));
  c*=.81+.28*noise;
  return vec4(c*(.45+.73*keyed(h.normal)),1.);
}
`
const stalk=frame+`
uniform vec4 uBloom;
vec3 surface(vec2 q){
  float s=q.y,d=seat.y;
  float crown=smoothstep(.33,.79,s);
  float r=seat.z*(.16+.27*crown+.59*bell((s-.797)*7.))*(1.-smoothstep(.88,1.,s));
  vec2 uv=unitAt(turn*q.x)*r;
  float heart=pow(max(0.,2.*s-1.),6.);
  uv*=1.+.18*cos(3.*turn*q.x+trait.z)*crown;
  float wave=.11*uPower*bell((uT-uHit-.042-.12*d)*8.)+.032*uBloom.z;
  vec2 pos=unitAt(seat.x)*(d+wave*s*s)+uv;
  float y=-.229-.112*d*d+s*(.216+seat.w)+.038*d*sin(3.*seat.x)*s;
  y-=.023*heart;
  return vec3(0.,uBloom.x,0.)+vec3(pos.x,y,pos.y)*uBloom.y;
}
`
const pollen=pigment+`
vec4 paint(Hit h){
  float grain=lattice(h.pos*73.),v=h.uv.y,r=h.seat.y;
  float h0=wilt(.53+r*.09,grain);
  if(h.pos.y<.013||h0<0.)discard;
  float tip=smoothstep(.49,.74,v);
  vec3 c=mix(vec3(.08,.018,.036),mix(uBody,uGlow,.1+.34*h.trait.x),tip);
  c=mix(c,vec3(.23,.05,.35),.52*smoothstep(.78,.994,r));
  c*=.81+.19*cos(18.8496*h.uv.x+h.trait.z);
  c*=shade(h.pos)*(.34+.29*grain+.17*h.trait.w)*(.39+.75*keyed(h.normal));
  c+=uGlow*(.118*gloss(h.normal,h.view,24.)+.39*bell((uT-uHit-.15*r)*8.)*uPower+.82*bell(18.*h0));
  return vec4(c,1.);
}
`

export function pistils({group,uniforms,detail,roll,own}){
  surface(group,{name:'Receptacle',uniforms,detail,columns:detail.pick(38,23,17),rows:detail.pick(17,12,8),
    shape:bed,paint:tissue,closed:true})
  const n=detail.pick(377,233,128)
  surface(group,{name:'Pollen-bearing florets',uniforms,detail,columns:detail.pick(6,5,4),rows:detail.pick(7,6,5),
    shape:stalk,paint:pollen,closed:true,copies:copiesOf(n,i=>[[
      i*2.39996323+own.pattern,Math.sqrt((i+.5)/n),roll.range(.83,1.22)/Math.sqrt(n),roll.range(-.022,.03)],
      [roll.next(),roll.next(),roll.next(),roll.next()]])})
}
