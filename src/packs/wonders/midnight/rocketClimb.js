import {AdditiveBlending} from 'three'
import {surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {HIGH,WISH} from './timing.js'

// The rocket on its way up: slow at first, then fast, almost standing where it
// breaks. It winds and never comes from straight below.
export const climb=gl`
uniform vec4 stand;
uniform float base;
// stand: where it was set up, its winding and how wide. base: how high it is
// when one first sees it.
float went(float t){float u=clamp((t-.03)/${WISH.blow-.03},0.,1.);return 1.-pow(1.-pow(u,1.7)*.9999,2.1);}
vec3 shellAt(float t){
  float q=went(t),far=1.-q,a=q*stand.z*way+pattern;
  return vec3(stand.x*far,mix(base,${HIGH+.3},q),stand.y*far)+vec3(sin(a),0.,cos(a)*.8)*stand.w*sqrt(max(0.,far))*smoothstep(0.,.12,q);
}
`
const wake=climb+gl`
vec3 surface(vec2 u){
  float t=now(),s=max(.03,min(t,${WISH.blow})-u.y*.36),old=t-s;
  vec3 p=shellAt(s)+wander(s*1.6,2.)*.60*old*wild*u.y,go=shellAt(s+.015)-shellAt(s-.015)+vec3(0.,.002,0.),toEye=eyePoint()-p;
  p.y-=.6*old*old;
  // A round nose, then a brush that opens.
  return p+normalize(cross(go,toEye)+1e-5)*(u.x-.5)*(.17+.95*pow(u.y,.8))*sqrt(min(1.,u.y*14.+.02));
}
`
const exhaust=gl`
uniform vec3 coal,brass,straw;
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,c=h.uv.x*2.-1.,x=abs(c),on=smoothstep(.02,.07,t)*(1.-smoothstep(${WISH.blow},${WISH.blow+.26},t));
  // Hairs of sparks that run along the way, torn by clots of fire.
  float n=strata(vec3(c*1.5,v*7.-t*13.,2.+pattern)),hair=lattice(vec3(c*8.+1.6*n,v*3.2-t*8.,pattern)),torn=smoothstep(1.,.15,x+1.25*(n-.5)+.25*v);
  float l=torn*mix(1.,smoothstep(.38,.78,hair)*1.5,smoothstep(.02,.25,v))*pow(max(0.,1.-v),1.6)*on,heat=l*pow(1.-v,2.)*smoothstep(.85,.0,x)*1.35;
  return vec4(mix(mix(coal,brass,smoothstep(.03,.4,l)),mix(straw,vec3(1.),.35),smoothstep(.45,1.2,heat))*(.65+2.0*heat),min(1.,l*1.25));
}
`
export function ascent(w){
  const {group,H,uniforms,detail}=w
  surface(group,{name:'Rocket',columns:4,rows:detail.pick(36,22,12),uniforms,detail,transparent:true,blending:AdditiveBlending,order:5,shape:H+wake,paint:H+exhaust})
}
