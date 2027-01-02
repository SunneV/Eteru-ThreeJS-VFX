import {AdditiveBlending} from 'three'
import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'

export const willow=`
vec3 branch(float f){
  float arch=4.21+.53*f*f+.17*sin(5.*f)+.09*cos(11.*f+uPattern);
  return vec3(3.84*f,arch,-2.16+.42*sin(4.2*f+uPattern));
}
vec3 anchor(float slot){return branch((slot/(uCount-1.)-.5)*1.78);}
`
const silk=frame+willow
const twigs=silk+`
vec3 surface(vec2 q){
  float f=q.x*2.-1.,a=q.y*turn;
  vec3 p=branch(f);
  float r=(.021+.042*max(.0,1.-f*f))*(.91+.18*sin(24.*f+3.*a));
  p.yz+=unitAt(a)*r;
  return p;
}
`
const leaves=silk+`
vec3 surface(vec2 q){
  float v=q.x,w=q.y*2.-1.,side=seat.y;
  vec3 p=branch(seat.x);
  float sway=sin(4.71*v-uT*2.81+seat.w)+.67*bell((uT-uHit-.3)*2.84);
  float lag=uT-uLaunch-.15-.19*abs(seat.x);
  sway+=.87*smoothstep(.0,.19,lag)*outAt(.19,.85,lag);
  float span=v*seat.z,flank=.114*w*sin(3.14159*v);
  vec3 off=vec3(span,flank+.08*v*v*sway,.057*w*w*v);
  off.xy=spun(seat.w+.31*sway)*off.xy;
  off.yz=spun(side*.75)*off.yz;
  return p+off;
}
`
const silver=silk+`
vec4 paint(Hit h){
  float v=h.uv.x,w=h.uv.y*2.-1.;
  float n=strata(vec3(v*9.,w*1.46,uPattern+h.seat.x));
  float reach=.22*abs(h.pos.x)+.32*n;
  float draw=smoothstep(.0,.54,uT-reach*.53)*outAt(uDuration-1.42,uDuration-.85,uT-.48*n);
  if(draw<.052)discard;
  float veins=ink(w,.04)+.35*ink(sin(29.*v-4.*abs(w)),.19);
  float edge=fresnel(h.normal,h.view,1.51);
  float breezeGlow=bell((uT-uHit-.24-.17*abs(h.pos.x))*5.);
  vec3 c=mix(uDeep,uBody,.06+.31*n)*(.31+.69*keyed(h.normal));
  c+=mix(uBody,uGlow,n)*(.17*veins+.28*edge+.41*breezeGlow);
  return vec4(c*draw,1.);
}
`


const moon=silk+`
vec3 surface(vec2 q){
  float v=q.y,w=q.x*2.-1.;
  vec3 from=vec3(2.17*uDirection,5.17,-2.14);
  vec3 to=vec3(-.72*uDirection,.21,.51);
  float sweep=sin(1.7*uT+seat.x);
  float radius=.28+.73*v;
  vec3 p=mix(from,to,v);
  p.xz+=unitAt(seat.x)*(radius*w+.12*sweep);
  return p;
}
`
const shaft=silk+`
vec4 paint(Hit h){
  float w=h.uv.x*2.-1.,v=h.uv.y;
  float n=strata(vec3(w*17.+uT*.42,v*1.71+uT*.18,h.seat.x));
  float fall=bell((w+.21*n)*1.61)*outAt(.61,.97,abs(w));
  float streak=.06+.38*pow(max(0.,n),3.);
  float light=sin(v*3.14159)*smoothstep(.0,.44,uT-.41*v);
  float cut=outAt(uBirth+.21,uBirth+1.01,uT+.17*n);
  return vec4(mix(vec3(.11,.45,.91),uBody,n),fall*cut*light*streak);
}
`

export function bough(s){
  const {group,detail,own}=s,n=own.count,base={detail,uniforms:s.uniforms}
  surface(group,{...base,name:'Willow bough',columns:detail.pick(152,97,46),rows:detail.pick(9,6,4),
    shape:twigs,paint:silver})
  surface(group,{...base,name:'Willow leaves',columns:detail.pick(17,11,7),rows:detail.pick(9,6,3),
    copies:copiesOf(3*n,i=>[[s.roll.range(-.98,.98),s.roll.sign(),s.roll.range(.28,.62),s.roll.range(-2.87,.57)],[0,0,0,0]]),
    shape:leaves,paint:silver})
  surface(group,{...base,name:'Shafts of moonlight',columns:detail.pick(38,23,12),rows:detail.pick(16,8,4),
    copies:copiesOf(4,i=>[[.18+.78*i,0,0,0],[0,0,0,0]]),shape:moon,paint:shaft,transparent:true,flat:true,
    blending:AdditiveBlending})
}
