import {DoubleSide,IcosahedronGeometry} from 'three'
import {bodies,copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {shore} from '../current.js'

// The same integrated breeze drives airborne frost and water ripples.
// A few cold plates at the perimeter provide fixed references for speed.
const wind=frame+shore+`
uniform vec4 uTools;
float stream(float id,float z){
  return 10.*fract(id+.336*uTools.w*z+.013*uT)-5.;
}
`
const ice=wind+`
void pose(inout vec3 p,inout vec3 n){
  float r=.779+.302*cellular(floor(7.5*p)+trait.w);
  p*=vec3(seat.z,seat.w,trait.z)*r;
  p.xz=spun(trait.x)*p.xz;
  n.xz=spun(trait.x)*n.xz;
  p.xz+=seat.xy;
  p.y+=water-.048+.016*sin(uT*3.1+trait.x);
}
`
const crystals=wind+`
vec4 paint(Hit h){
  vec3 n=h.normal,v=h.view;
  float facet=lattice(h.rest*3.1+uPattern);
  float chip=strata(h.rest*14.6+uPattern);
  float edge=smoothstep(water+.03,water+.091,h.pos.y);
  vec3 c=mix(vec3(.015,.074,.143),vec3(.31,.52,.658),.46*facet+.42*chip+.15*edge);
  c*=.514+.574*keyed(n);
  c+=vec3(.394,.699,.847)*(chip*.24+gloss(n,v,41.)*.64+.23*fresnel(n,v,1.67));
  c+=vec3(.433,.619,.753)*ink(h.pos.y-water-.018,.008)*(.24+.5*chip);
  float fracture=ink(chip-.578-.164*facet,.023)*edge;
  return vec4(c*.643+vec3(.151,.234,.302)*fracture,1.);
}
`
const windrows=wind+`
vec3 surface(vec2 q){
  float x=stream(seat.x,seat.w);
  float z=seat.y+(q.x-.5)*seat.z;
  float crest=sin(q.x*3.141593);
  x+=(q.y-.5)*.331+.271*crest+.039*sin(z*11.2+seat.x);
  float lift=.044*crest*sin(3.141593*q.y)*uFlow.x;
  return vec3(x*uDirection,water+.009+lift,z);
}
`
const glints=wind+`
vec4 paint(Hit h){
  vec2 p=h.pos.xz;
  float ridge=smoothstep(.011,.053,h.pos.y-water);
  float grain=lattice(vec3(h.uv*vec2(6.7,1.8),uPattern+.63*uT));
  float c=.376+.6*grain;
  vec3 tint=mix(vec3(.121,.35,.671),vec3(.86,.94,.998),ridge*grain);
  float fade=(1.-smoothstep(.58,.803,beach(p)))*.276;
  return vec4(tint,fade*c*ridge*ridge);
}
`
export function spindrift({group,detail,own,uniforms,loose,roll}){
  const icePieces=copiesOf(own.count*2,i=>{
    const a=2.49*Math.floor(i/3)+own.layout*.779+roll.range(-.087,.087)
    const x=Math.cos(a)*4.496,z=Math.sin(a)*3.193
    return [[x,z,roll.range(.141,.474),roll.range(.086,.193)],
      [roll.range(-1.59,1.59),0,roll.range(.161,.623),roll.range(0,40)]]
  })
  bodies(group,{name:'Water · blue ice at the edge of the run',uniforms,detail,
    geometry:new IcosahedronGeometry(1,detail.pick(1,0,0)),pose:ice,paint:crystals,
    copies:icePieces,side:DoubleSide})
  surface(group,{name:'Wind · wave fronts crossing the surface',detail,uniforms,
    columns:detail.pick(24,16,8),rows:detail.pick(6,4,3),shape:windrows,paint:glints,
    copies:copiesOf(loose(48,16),()=>[[roll.next(),roll.range(-2.87,2.87),roll.range(.76,2.71),
      roll.range(.582,1.051)],[0,0,0,0]]),flat:true,transparent:true,order:6})
  motes(group,{name:'Wind · frost lifted from the edge',detail,uniforms,fit:true,stretch:1.518,
    copies:copiesOf(loose(own.count*6,27),()=>[
      [roll.next(),roll.range(-2.68,2.68),roll.range(.006,.019),roll.range(.9,1.69)],
      [roll.range(0,6.3),roll.next(),roll.next(),roll.next()]]),
    mote:wind+`
    vec4 mote(float clock){
      float x=stream(seat.x,seat.w);
      float thrust=clamp(uFlow.x,0.,1.);
      x+=3.36*seat.w*thrust*(clock*uDuration-uT);
      float floatAt=trait.w*.441+trait.y*thrust*1.491;
      float y=.137+floatAt+.119*sin(trait.x+2.74*uT);
      vec2 p=vec2(x*uDirection,seat.y+.219*cos(trait.x+2.*uT));
      float size=seat.z*(1.-smoothstep(.537,.798,beach(p)))*(.23+.82*thrust);
      return vec4(p.x,water+y,p.y,size);
    }`,
    speck:`
    vec4 speck(vec2 q,float speed){
      float edge=max(abs(q.y),dot(abs(q),vec2(.866,.5)));
      float gleam=1.-smoothstep(.1,.47,length(q-vec2(.24,.17)));
      vec3 c=mix(vec3(.541,.746,.929),vec3(.992,.996,1.),gleam);
      return vec4(c,(.247+.41*vTrait.z)*(1.-smoothstep(.13,.96,edge)));
    }`})
}
