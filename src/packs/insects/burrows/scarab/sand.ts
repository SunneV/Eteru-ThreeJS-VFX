import {DoubleSide,IcosahedronGeometry} from 'three'
import {surface,bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../cuticle.js'
import {shade} from '../../contact.js'
import {bed,sink} from './score.js'

const terrain=`
uniform vec4 uBall,uRut;
float trough(float x,float z){
  float path=smoothstep(uBall.x-.369,uBall.x+.106,x)*outAt(uRut.x,uRut.x+.373,x);
  return .063*path*bell(1.739*z)+uRut.y*bell(1.82*(x+.687))*bell(1.683*z);
}
float sand(float x,float z){
  float rim=smoothstep(.834,1.634,abs(z));
  float dune=sin(x*2.83+z*2.35)*.093+.127*lattice(vec3(3.21*x,5.51*z,uPattern));
  return ${bed}-trough(x,z)+rim*(dune+.128*sin(z*4.68));
}
`
const shape=frame+terrain+`
vec3 surface(vec2 q){
  float x=-4.411+9.103*q.x,v=1.-abs(q.y*4.-2.);
  float width=(1.714+.103*sin(x*3.81+uLayout))*sqrt(max(.001,1.-pow(abs((x-.1405)/4.5515),6.)));
  float z=v*width;
  float y=sand(x,z);
  float lower=smoothstep(.493,.508,q.y)*outAt(.957,1.,abs(v));
  y-=lower*(.268+.081*sin(9.7*x)*cos(8.44*z));
  y-=.084*pow(abs(v),11.);
  return vec3(x*uDirection,y,z);
}
`
const pigment=light+shade+terrain+`
vec4 paint(Hit h){
  vec3 p=h.pos;
  float x=p.x*uDirection,z=p.z;
  float fleck=lattice(vec3(181.*x,167.*z,uPattern));
  float drift=strata(vec3(x*17.,z*23.,uPattern));
  float wave=sin(14.38*x+3.46*sin(z*3.093)+1.278*drift+.561*fleck);
  float gold=smoothstep(.74,.956,fleck);
  vec3 c=mix(vec3(.172,.069,.021),vec3(.722,.449,.201),.461*drift+.416*fleck+.063*wave);
  c+=vec3(.53,.384,.176)*gold;
  c*=.293+.74*keyed(h.normal);
  float rut=trough(x,z);
  c*=1.-min(.657,rut*4.31);
  float ridge=ink(abs(z)-.498+.045*drift,.083)*smoothstep(.012,.036,rut);
  c+=vec3(.119,.061,.018)*ridge;
  vec2 d=(p.xz-vec2(uDirection*uBall.x,.0))/uBall.z;
  float ball=exp(-2.218*dot(d,d));
  c*=1.-.917*ball;
  return vec4(c*shadowAt(p),1.);
}
`
const pose=frame+terrain+`
void pose(inout vec3 p,inout vec3 n){
  float dt=uT-${sink}-trait.x;
  float q=step(.001,trait.z)*clamp(dt/trait.y,0.,1.);
  float v=q*(1.-q);
  float x=seat.x+q*seat.z,z=seat.y+q*seat.w;
  float bounce=clamp((dt-trait.y)*8.34,0.,1.);
  float y=sand(x,z)+.624*trait.w+v*trait.z*uPower;
  y+=bounce*(1.-bounce)*trait.z*.125;
  p.xy=spun(7.32*q)*p.xy;n.xy=spun(7.32*q)*n.xy;
  p=p*trait.w+vec3(x,y,z);
  p.x*=uDirection;n.x*=uDirection;
}
`
const chips=light+`
vec4 paint(Hit h){
  vec3 c=mix(vec3(.119,.041,.019),vec3(.633,.371,.118),fract(5.41*h.seat.x));
  return vec4(c*(.282+.749*keyed(h.normal)),1.);
}
`

export function dune({group,detail,uniforms,own,loose,roll}){
  surface(group,{name:'Sand · track and yielding hollow',detail,uniforms,shape,paint:pigment,
    columns:detail.pick(175,99,44),rows:detail.pick(98,58,26)})
  const copies=copiesOf(loose(own.count*3,34),i=>{
    const side=roll.sign(),scatter=i%3>0
    const x=scatter?roll.range(-3.74,3.83):-.687+roll.range(-.43,.398)
    const z=side*(scatter?roll.range(.796,1.291):roll.range(.268,.615))
    return [[x,z,scatter?0:roll.range(-.683,.41),scatter?0:side*roll.range(.261,.883)],
      [roll.range(-.021,.123),roll.range(.279,.53),scatter?0:roll.range(.579,2.48),roll.range(.013,.055)]]
  })
  bodies(group,{name:'Sand · displaced grains',detail,uniforms,pose,paint:chips,side:DoubleSide,
    geometry:new IcosahedronGeometry(1,0),copies})
}
