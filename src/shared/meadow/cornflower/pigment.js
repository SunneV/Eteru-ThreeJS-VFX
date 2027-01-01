import {frame} from '../../../core/choreography/variation.js'

export const pigment=frame+`
uniform vec4 uBloom,uChest;
float shade(vec3 p){
  float dy=max(0.,uChest.y-p.y);
  vec2 offset=p.xz-uChest.xz-vec2(.34,-.24)*dy;
  float occlusion=exp(-dot(offset,offset)/(.28+.26*dy));
  return 1.-occlusion*.64*(1.-smoothstep(.76,2.4,dy))*uChest.w;
}
float wilt(float v,float grain){
  float age=smoothstep(uDuration-1.27,uDuration-.044,uT);
  return .49*grain+.33*v+.174-age;
}
`

export const petal=pigment+`
vec4 paint(Hit h){
  float u=h.uv.x*2.-1.,s=h.uv.y;
  vec3 p=vec3(u,s,h.trait.y)*vec3(19.,7.,6.);
  float grain=strata(p+uPattern);
  float rib=u*4.81+.16*sin(4.*s+h.seat.x)+.26*grain;
  float channel=ink(fract(rib)-.5,.034);
  float fibre=lattice(vec3(78.*u,5.*s,h.seat.w));
  float fork=abs(fract(rib)-.5);
  float branch=ink(abs(fork-.17-.78*fract(s*2.7+.23*grain)),.041);
  float vein=(.187*channel+.137*fibre+.081*branch)*smoothstep(.13,.74,s);
  float rim=ink(1.-s,.014)+.55*ink(1.-abs(u),.027);
  float age=smoothstep(uDuration-1.203+.283*h.trait.z,uDuration-.186+.097*h.trait.z,uT);
  float breakup=lattice(vec3(3.127*u,5.16*s,h.seat.x));
  float height=.238*grain+.206*breakup+.21*s+.11*h.trait.w+.189-age;
  if(h.trait.w>1.){
    float index=h.trait.w-2.;
    float fade=smoothstep(uDuration-.952+.103*index,uDuration-.184+.049*index,uT);
    height=.256*grain+.143*breakup+.118*s+.147*h.trait.z+.298-fade;
  }
  if(h.pos.y<.012||height<0.||uBloom.y<.01)discard;
  float shine=fresnel(h.normal,h.view,3.);
  vec3 root=vec3(.009,.002,.048),inkBlue=vec3(.024,.043,.382);
  vec3 tip=mix(vec3(.089,.391,.861),vec3(.302,.163,.713),h.trait.x);
  float band=s+.087*grain-.097*abs(u);
  vec3 c=mix(root,inkBlue,smoothstep(.08,.58,band));
  c=mix(c,tip,smoothstep(.56,1.1,band));
  c*=.77+.32*grain+.11*h.seat.y-.08*abs(u);
  c+=mix(tip,vec3(.56,.85,1.),.38)*vein;
  c*=.18+.55*keyed(h.normal)+.18*s;
  c*=shade(h.pos)*mix(.63+.3*s,.79+.21*s,h.seat.y);
  c*=.81+.19*cos(2.84*u+1.4*h.seat.w);
  c*=1.-.172*ink(s-.977,.018)-.21*ink(abs(u)-.942,.037);
  c+=mix(vec3(.067,.029,.175),tip,.36)*vein*fibre;
  c+=vec3(.21,.42,.76)*(.129*shine+.145*rim+.242*gloss(h.normal,h.view,42.));
  float flash=bell(6.*(uT-uHit-.12-.31*s));
  c+=mix(uGlow,vec3(.43,.64,1.),s)*(.13+.22*channel)*flash*uPower;
  c+=mix(tip,uGlow,.314)*.29*bell(24.*height);
  return vec4(c,1.);
}
`
