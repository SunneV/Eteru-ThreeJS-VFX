import {copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../matter.js'
import {tremor} from './orbit.js'

// Three circles lift from the seal. The first impulse turns the gimbals,
// the second winds them together. At alignment the teeth touch the sphere.
// After release they become the three distinct orbits of its broken crust.
const gear=frame+tremor+`
float lockAt(float t){return smoothstep(3.21,4.99,t)*(1.-rush(t-uHit,5.13));}
float socket(float band){return band<.5?1.38:band<1.5?2.36:3.26;}
float unwind(float band){return smoothstep(6.31+.078*band,7.53+.22*band,uT);}
float raised(float band){return smoothstep(1.05+.096*band,2.39+.114*band,uT);}
float kindle(float band,float tooth){
  float t=uT-.182*band-.57*tooth/uCount;
  return smoothstep(.016,.44,t)*(1.-smoothstep(7.96+.171*band,8.52+.13*band,uT));
}
`

const joints=gear+`
vec3 bearing(vec3 p,float b,float a){
  float hold=lockAt(uT),lift=raised(b),down=unwind(b);
  float snap=rush(uT-uHit-.031*b,4.28);
  float h=altitude(min(7.02,uT));
  float r=mix(socket(b),2.13+.28*b,lift)*uSize;
  r=mix(r,(1.59+.097*b)*uSize,hold);
  r=mix(r,orbitOf(b),snap);
  vec2 e=polar(a);
  float lean=(b-1.)*1.03;
  float wind=(uT-2.85)*(.92*uPath+.53*b);
  vec2 angles=lift*vec2(lean*cos(wind)+.32*sin(wind),.19+lean*sin(wind)+.22*cos(wind));
  // Interpolate angles so every circle stays rigid during a quarter turn.
  angles=mix(angles,vec2(0.,1.38),hold);
  angles=mix(angles,inclination(b),snap)*(1.-down);
  float turn=.21*uDirection*wind*(1.-hold)*lift*(1.-snap)*(1.-down);
  r=mix(r,socket(b)*uSize,down)+p.x;
  vec3 q=vec3(e.x*r,p.y,e.y*r);
  q.xy=spun(angles.x)*q.xy;
  q.yz=spun(angles.y)*q.yz;
  q.xz=spun(turn)*q.xz;
  q.y+=mix(.086,h,lift*(1.-down));
  return q;
}
vec3 surface(vec2 q){
  float band=seat.x,tooth=seat.y;
  float width=TAU/uCount;
  float mid=width*tooth;
  float step1=.36*uT+.29*quake(uT);
  float hold=lockAt(uT);
  float roll=(band-1.)*(uT-1.42)*1.31*raised(band)*(1.-hold);
  float rate=band<.5?1.83:band<1.5?-1.31:1.55;
  float a=mid+uDirection*(step1+(roll+max(0.,uT-uHit)*rate)*(1.-unwind(band)));
  a+=width*(q.x-.5)*.943;
  float tooth1=peak((q.x-.5)*13.);
  float fin=(.047+.021*tooth1)*(1.+.21*hold);
  vec2 oval=polar(q.y*TAU)*fin;
  oval.x+=.057*(1.+.13*uLayout)*tooth1;
  return bearing(vec3(oval,0.),band,a);
}
`

const brass=gear+`
vec4 paint(Hit h){
  float band=h.seat.x,i=h.seat.y,x=h.uv.x;
  float heat=kindle(band,i);
  if(h.pos.y<.021||heat<.015)discard;
  float stamp=peak((x-.5)*15.);
  float marks=peak((fract(x*9.)-.5)*7.);
  float outline=peak((abs(x-.5)-.435)*58.);
  float alignment=lockAt(uT);
  float rush1=quake(uT-.079*band);
  float seatFlash=peak((uT-7.45-.218*band-.008*i)*9.);
  float edge=smoothstep(.04,.53,1.-dot(h.normal,h.view));
  float gleam=gloss(h.normal,h.view,31.);
  float light=keyed(h.normal);
  float dim=1.-.56*smoothstep(uHit,uHit+.47,uT)*(1.-unwind(band));
  float engraving=stamp+.39*marks+outline;
  vec3 copper=mix(vec3(.17,.067,.041),vec3(.87,.41,.13),.71*light+.28*edge);
  vec3 metal=copper*(.43+.46*heat+.32*engraving)+vec3(.91,.67,.41)*gleam;
  vec3 violet=mix(uBody,uGlow,.14+.61*stamp);
  vec3 c=metal+violet*engraving*(.21+.53*rush1+alignment+seatFlash);
  return vec4(c*uPower,dim*heat*(.79+.18*stamp));
}
`

export function armillary({group,detail,own,uniforms}){
  return surface(group,{name:'Meridians of the seal',uniforms,detail,
    shape:joints,paint:brass,columns:detail.pick(27,18,11),rows:detail.pick(8,6,4),
    copies:copiesOf(own.count*3,i=>[[Math.floor(i/own.count),i%own.count,0,0],[0,0,0,0]]),
    transparent:true,order:4})
}
