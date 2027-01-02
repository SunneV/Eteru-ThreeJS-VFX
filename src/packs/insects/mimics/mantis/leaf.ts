import {Vector3} from 'three'
import {surface,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {smooth} from '../../../../shared/meadow/motion.js'
import {shade} from '../../contact.js'
import {light} from '../../materials/satin.js'
import {beads} from '../water.js'
import {blade} from './motion.js'
import {hit} from './score.js'

const vein=frame+`
uniform vec4 uJoints;
vec3 leafPoint(float x,float z){
  float u=(x+3.26)/6.64;
  float y=1.615+.223*sin(3.43*u)-.206*u-.24*u*u+uJoints.y*z+
    (uJoints.x-.109)*u*u*1.16+.137*(sqrt(.012+z*z)-.109)+.066*z*z;
  return vec3(x*uDirection,y,z);
}
`
const shape=vein+`
vec3 surface(vec2 uv){
  float u=uv.x,v=uv.y*2.-1.;
  float w=1.376*pow(max(0.,sin(u*3.14159265)),.545)*(1.-.171*u);
  float outline=1.+.014*sin(u*87.17+uPattern+2.03*v)+.023*sin(u*34.7-v*4.);
  vec3 p=leafPoint(mix(-3.26,3.38,u),v*w*outline);
  p.y+=.018*pow(abs(v),8.)*sin(u*47.83+v);
  return p;
}
`
const folded=vein+`
vec3 surface(vec2 uv){
  float u=uv.x,v=uv.y*2.-1.,a=abs(v);
  float span=seat.z*pow(max(0.,sin(u*3.141593)),.57);
  float drag=sin(uJoints.z*2.39+u*2.061+seat.x);
  float curl=.39*u*span*v*v+.077*v*span+.018*pow(a,6.)*sin(u*39.);
  vec2 ground=spun(seat.x+.029*u*drag)*vec2(u*seat.y,v*span);
  float h=seat.w+.27*sin(u*3.99)-.59*u*u+curl;
  h+=u*u*(.091*drag+uJoints.x*.24)+v*uJoints.y*span;
  return vec3((-3.462+ground.x)*uDirection,h,.073+ground.y);
}
`
const paint=light+shade+`
uniform vec3 uDrop;
vec4 paint(Hit h){
  curtain(h);
  float u=h.uv.x,v=h.uv.y*2.-1.;
  float a=abs(v),z=h.seat.z>.0?a*.546:abs(h.pos.z);
  vec3 tex=vec3(13.*u,2.1*v,uPattern);
  float wet=lattice(tex*2.7);
  float rib=abs(z+.005*sin(21.*u)),ridge=exp(-19.*rib);
  float run=u-.142*a*a-.081*a+.006*sin(11.*v+7.61*u);
  float tooth=run*14.+.072*sin(12.73*run)+.11*sign(v);
  float spoke=abs(fract(tooth)-.5);
  float vein=ink(spoke,.022)*smoothstep(.04,.22,z);
  float capillary=ink(fract(4.*tooth-1.11*a)-.5,.072);
  float edge=smoothstep(.751,1.03,a);
  float lining=ink(a-.986,.014);
  float speckle=lattice(tex*21.6);
  float frost=smoothstep(.627,.839,speckle)*smoothstep(.51,.68,wet);
  float hue=.053+.51*wet+.25*a+.117*sin(6.283*tooth)+.14*speckle;
  vec3 c=mix(vec3(.006,.043,.039),vec3(.028,.279,.153),hue);
  c=mix(c,vec3(.262,.504,.117),.24*edge+.37*lining+.31*ridge+.142*frost);
  c+=vec3(.351,.519,.071)*(.26*vein+.26*ink(rib,.016)+.091*capillary);
  c*=.649+.351*smoothstep(.0,.109,u);
  vec3 n=normalize(h.normal+vec3(.04*sin(6.283*tooth)*uDirection,0.,.113*sign(v)*ridge));
  float sheen=gloss(n,h.view,57.)*(.041+.081*wet);
  float pearl=length((h.pos-uDrop)*vec3(1.,2.,1.));
  float contact=shadowAt(h.pos)*(1.-.625*exp(-38.*pearl*pearl));
  c*=.26+.73*keyed(n);
  c+=vec3(.069,.161,.044)*edge*max(0.,-n.y)+sheen;
  c+=vec3(.029,.095,.073)*fresnel(n,h.view,3.);
  if(h.seat.z>.0)c*=.37+.288*a+.094*v;
  return vec4(c*contact,1.);
}
`

const dropPose=vein+`
uniform vec3 uDrop;
void pose(inout vec3 p,inout vec3 n){
  float primary=seat.w;
  vec3 q=seat.w>.5?uDrop:leafPoint(seat.x,seat.y);
  if(primary<.5)q.y+=.59*seat.z;
  float t=uT-uHit-.148;
  float flatten=mix(.739,1.13,smoothstep(-.072,.053,t)*primary);
  float stretch=flatten+.19*primary*sin(t*34.)*bell(t*6.);
  vec3 scale=vec3(1./sqrt(stretch),stretch,1./sqrt(stretch));
  p=q+p*scale*seat.z;
  n=normalize(n/scale);
  if(q.y<.03)p=vec3(0.);
}
`

// A damp lip on the near side catches the recoil. Sample the velocity of
// the moving leaf at release. The free drop never follows later oscillations.
export function release(at,sign){
  const point=new Vector3(),end=hit+.148,f:{stem?:number,roll?:number}={}
  function onBlade(t){
    at(t,f)
    const walk=smooth(2.634,6.17,t)
    const skid=smooth(6.313,6.731,t)
    const x=1.174+.317*walk+.598*skid,z=.416+.138*walk+.459*skid
    point.set(x*sign,blade(x,z,f.stem,f.roll)+.079,z)
  }
  onBlade(end-.004)
  const velocity=point.clone()
  onBlade(end)
  velocity.subVectors(point,velocity).multiplyScalar(250)
  const anchor=point.clone()
  function step(t){
    const age=t-end
    if(age<=0)onBlade(t)
    else{
      point.copy(anchor).addScaledVector(velocity,age)
      point.y-=7.61*age*age
    }
    return point
  }
  return step
}

export function leaf(s,at){
  const {uniforms,group,own,detail,roll}=s
  const dew=release(at,own.direction)
  uniforms.uDrop={value:dew(0)}
  surface(group,{name:'Orchid · spring blade',columns:detail.pick(144,83,41),
    rows:detail.pick(55,29,14),detail,uniforms,shape,paint})
  const fan=[[.735,2.28,.573,1.108],[-.459,2.04,.498,1.007],[2.334,1.41,.379,.984]]
  surface(group,{name:'Orchid · lower rosette',columns:detail.pick(45,28,12),
    rows:detail.pick(17,11,6),copies:copiesOf(3,i=>[fan[i],[0,0,0,0]]),
    detail,uniforms,shape:folded,paint})
  const copies=copiesOf(own.count,i=>{
    if(!i)return [[0,0,.112,1],[0,0,0,0]]
    const x=roll.range(-2.87,3.19),span=Math.sin((x+3.26)/6.64*Math.PI)**.545
    const z=roll.sign()*span*roll.range(.089,1.052)
    return [[x,z,roll.range(.012,.053),0],[0,0,0,0]]
  })
  beads(s,'Orchid · spring runoff',copies,dropPose)
  return dew
}
