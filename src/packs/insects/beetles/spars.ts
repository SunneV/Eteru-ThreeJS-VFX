import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {light} from '../cuticle.js'
import {web} from './web.js'

const shape=web+`
float strut(float s){
  if(seat.y<.5){
    float radial=.194-.116*smoothstep(.0,.234,s)+.036*bell((s-uFirstFold)*23.);
    return radial+.031*bell((s-.657)*24.)-.037*smoothstep(.697,.847,s);
  }
  float medial=.194+.214*smoothstep(.0,.207,s)-.091*smoothstep(.207,.253,s);
  return medial+.061*bell((s-uFirstFold)*13.)-.041*smoothstep(.549,.681,s);
}
vec3 surface(vec2 q){
  float s=q.y*seat.z;
  float v=strut(s);
  vec3 p=membrane(vec2(s,v));
  vec3 tangent=normalize(membrane(vec2(s+.002,strut(s+.002)))-p);
  vec3 axis=normalize(membrane(vec2(s,v+.038))-p);
  vec3 y=normalize(cross(tangent,axis)),z=cross(y,tangent);
  float heel=1.-smoothstep(.0,.157,s);
  float joint=bell((s-uFirstFold)*53.)+.64*bell((s-.72222)*48.);
  float radius=seat.w*(.0136-.0098*s+.017*heel+.0043*joint);
  vec2 section=unitAt(turn*q.x)*radius*(1.-smoothstep(.921,1.,q.y));
  // A flattened section fits between stacked membranes. Preserve the
  // rigid heel and recover the full radial profile before the downstroke.
  float pressure=smoothstep(.056,.179,s)*(1.-smoothstep(.087,.549,uHinges.x));
  section*=mix(vec2(1.),vec2(0.168,0.47),pressure);
  return world(p+y*section.x+z*section.y);
}
`
const paint=light+`
uniform float uBreed;
uniform vec3 uLamp;
uniform vec4 uEffort;
vec4 paint(Hit h){
  float shaft=h.uv.y,ridge=ink(abs(shaft-.097),.023);
  vec3 amber=mix(vec3(.048,.019,.016),uGlow,.159+.376*shaft+.141*ridge);
  if(uBreed>1.5&&uBreed<2.5)amber=mix(amber,vec3(.236,.176,.107),.494);
  vec3 c=lacquer(h,amber,68.);
  vec3 d=h.pos-uLamp;
  c+=uGlow*uEffort.w*.101/(.136+dot(d,d));
  return vec4(c,1.);
}
`
export function spars(group,detail,uniforms){
  const copies=copiesOf(4,i=>{
    const radial=i<2
    return [[i%2?1:-1,radial?0:1,radial?.931:.671,radial?1:.662],[0,0,0,0]]
  })
  surface(group,{name:'Hindwings · radial and medial struts',detail,uniforms,copies,shape,paint,
    closed:true,columns:detail.pick(9,6,4),rows:detail.pick(54,36,18)})
}
