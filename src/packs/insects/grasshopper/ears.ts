import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {model} from '../model.js'
import {grass} from './grass.js'
import {light} from '../cuticle.js'

// Paired spikelets alternate about the rachis. The stiff lower husk
// carries several fine awns, so side views keep the seed-head outline.
function ear(detail){
  const m=model(detail),rows=detail.pick(11,9,6)
  m.line(0,[[0,0,0],[.069,.72,-.06],[.029,1.31,-.057],[-.06,2.185,0]],
    u=>.029-.021*u,detail.pick(29,20,10))
  for(let i=0;i<rows;i++){
    const u=i/rows,side=i%2?1:-1
    const a=2.387*i,z=.041*Math.sin(a)-.018*(1-u),y=1.41+u*.749
    const x=.024-.067*u,lean=.139+.047*Math.sin(a)
    const s=1.09-.51*u
    m.oval(1,[x+side*.059*s,y+s*.085,z],
      [.036*s,.134*s,.037*s],-.53*side,.226*Math.sin(a),detail.pick(12,9,6))
    m.line(2,[[x,y,z],[x+.061*side*s,y+.084*s,z+.026],
      [x+side*lean*s,y+.229*s,z+.023],[x+side*lean*1.41*s,y+.442*s,z+.082]],
      q=>(.014-.013*q)*s,detail.pick(11,7,5),detail.pick(6,5,4))
  }
  return m.finish()
}

const pose=grass+`
void pose(inout vec3 p,inout vec3 n){
  float t=p.y*.448;
  float sway=sin(2.713*uT+uPattern+trait.x-1.42*t);
  // The landing gust sweeps the heads aft, clear of the descending tibiae.
  float gust=downdraft();
  float angle=seat.x+t*(.209*seat.y+.067*sway-.143*uReed.y+.066*uReed.x+.006*breeze.x+.484*gust);
  float spread=seat.z+(seat.z>0.?.342:-.135)*gust*t;
  p.yz=spun(spread)*p.yz;n.yz=spun(spread)*n.yz;
  p.xy=spun(angle)*p.xy;n.xy=spun(angle)*n.xy;
  p*=seat.w;
  p+=vec3(-3.331,.021,0.);
  p.x*=uDirection;n.x*=uDirection;
  p=foldIntoSheath(p);
}
`
const gold=light+`
vec4 paint(Hit h){
  float s=sin(37.*h.rest.y+23.*h.rest.x+uPattern);
  float fiber=lattice(h.rest*vec3(131.,24.,67.)+uPattern);
  vec3 dye=mix(vec3(.053,.102,.018),vec3(.454,.282,.048),smoothstep(.7,1.57,h.rest.y));
  dye=mix(dye,vec3(.667,.471,.11),.116*s+.264*fiber);
  vec3 c=lacquer(h,dye,54.);
  c+=vec3(.188,.143,.061)*fresnel(h.normal,h.view,2.38);
  return vec4(c,1.);
}
`
export function ears({group,detail,own,uniforms}){
  const set=[[-.196,-.923,-.458,.868],[.052,1.02,-.51,1.075],[-.19,-1,.437,.549],[-.79,-.77,.46,.706]]
  bodies(group,{name:'Marram · weighted ears and wind-bent awns',
    geometry:ear(detail),detail,uniforms,side:DoubleSide,pose,paint:gold,
    copies:copiesOf(own.layout>1?4:3,i=>[set[i],[i+own.pattern,0,0,0]])})
}
