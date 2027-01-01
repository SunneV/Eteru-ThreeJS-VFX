import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'

const shape=frame+bodyFrame+`
uniform float uSpan;
uniform vec3 uFlex;
vec3 surface(vec2 q){
  float side=seat.x,hind=seat.y;
  float root=clamp(q.x,0.,1.),v=q.y;
  // Hamuli link the hindwing's leading edge to the forewing. Both
  // evaluate the same arc, pitch and camber along that contact line.
  float s=root*mix(1.,.6823,hind);
  float span=s*1.92*uSpan;
  float web=sqrt(max(0.,1.-root*root*root*root));
  float flap=hind*v*web;
  float across=mix(v*min(1.,web*5.),1.+.51*flap,hind);
  float spread=uEffort.z,drive=uEffort.y;
  float lag=uFlex.x*s*s+.53*uFlex.y*across*s-.074*flap;
  float beat=uEffort.x+lag+.103*uEffort.w*side;
  float work=drive*(.63+.37*uFlex.z);
  float stroke=work*sin(beat-.134*cos(beat));
  float taper=sqrt(max(.0,1.-s*s*s*s*s));
  float width=(.12+.624*pow(max(0.,sin(2.22*s)),.78))*taper;
  float leading=.137+.206*s-.19*s*s-.29*(1.-taper);
  float chord=leading-width*mix(v,.984+.53*v*web,hind);
  float turnOver=(.474*cos(beat)+.153*sin(2.*beat))*work;
  float bend=.157*sin(3.14*s)*work*cos(beat)+.071*width*sin(across*3.14)-.009*hind;
  vec3 p=vec3(chord*cos(turnOver),chord*sin(turnOver)*(.42+.58*s)+bend,span);
  float sweep=mix(1.285-.059*flap,.187+.329*work*cos(beat),spread);
  float rise=mix(.036,.398+.517*stroke,spread)+side*uEffort.w*.092;
  p.yz=spun(-rise)*p.yz;
  p.xz=spun(sweep)*p.xz;
  p+=vec3(.056-.016*flap,.253-.032*flap+.112*(1.-spread),.231+.038*flap);
  p.z*=side;
  return world(p);
}
`

export function wings(s,paint){
  const {detail,group,uniforms}=s
  return surface(group,{name:'Coupled forewings and hindwings',detail,uniforms,shape,paint,
    copies:copiesOf(4,i=>[[i%2?1:-1,i>>1,0,0],[0,0,0,0]]),
    columns:detail.pick(55,36,21),rows:detail.pick(22,14,9),transparent:true,order:4})
}
