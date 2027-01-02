import {SphereGeometry} from 'three'
import {bodies} from '../../../core/formKit/parts.js'
import {light} from '../materials/satin.js'

const pearl=light+`
vec4 paint(Hit h){
  curtain(h);
  vec3 n=h.normal,v=h.view,r=reflect(-v,n);
  float caustic=pow(max(0.,dot(n,normalize(vec3(.43,-.69,.55)))),15.);
  float edge=fresnel(n,v,1.51);
  float sky=smoothstep(.03,.54,r.y);
  vec3 c=mix(vec3(.006,.091,.077),vec3(.417,.821,.869),sky*.873);
  c=mix(c,vec3(.579,.922,.584),caustic);
  c+=mix(vec3(.06,.132,.093),vec3(.827,1.,1.),sky)*edge;
  c+=vec3(3.12)*gloss(n,v,159.)+vec3(.14,.28,.13)*gloss(n,v,13.);
  c+=vec3(1.,.839,.622)*smoothstep(.974,.999,dot(r,normalize(vec3(.81,.22,.46))));
  return vec4(c,1.);
}
`

export function beads(s,name,copies,pose){
  const n=s.detail.pick(21,13,7)
  const geometry=new SphereGeometry(1,n,Math.round(n*.77))
  return bodies(s.group,{name,geometry,uniforms:s.uniforms,detail:s.detail,copies,pose,paint:pearl})
}
