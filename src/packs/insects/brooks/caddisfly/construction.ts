import {DoubleSide,IcosahedronGeometry} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {grains} from './path.js'
import {casePose} from './body.js'
import {sand} from './mineral.js'

const placement=`
uniform vec4 uGrain[2];
// The grain and its bindings share the same local axes and relief. A
// circular loop around an unscaled sphere would cut through a long facet.
vec3 orient(vec3 p,float carried){
  p.xz=spun(.716)*p.xz;
  p.yz=spun(3.56)*p.yz;
  p.xy=spun(carried*5.57)*p.xy;
  p=mix(p,uWhorl*p,smoothstep(.71,1.,carried));
  p.x*=uDirection;
  return p;
}
const vec3 axes=vec3(1.13,.822,.993);
vec3 stone(vec3 p,vec4 grain){
  float relief=1.+.037*p.x*p.y-.051*p.z*p.z+.044*sin(4.32*p.x+2.17*p.z);
  return grain.xyz+seat.y*orient(p*axes*relief,grain.w);
}
`
const lift=frame+'uniform mat3 uWhorl;'+placement+`
void pose(inout vec3 p,inout vec3 n){
  vec4 grain=uGrain[int(seat.x)];
  n=normalize(orient(n/axes,grain.w));
  p=stone(p,grain);
}
`
const amber=sand+`
vec4 paint(Hit h){
  float k=h.seat.x;
  vec3 c=mineral(h,mix(.37,.898,k));
  vec3 tint=mix(vec3(.472,.194,.035),vec3(.423,.49,.33),k);
  float striation=ink(h.rest.y+.17*sin(h.rest.x*5.4),.097);
  c=mix(c,tint*(.412+.633*keyed(h.normal)),.713);
  c+=vec3(.691,.596,.377)*(.259*striation+.619*gloss(h.normal,h.view,61.));
  c+=vec3(.119,.248,.291)*fresnel(h.normal,h.view,2.77);
  return vec4(haze(c,h),1.);
}
`

// A stretched filament runs from the labium to the stone. The strands
// already wound around the rim stay behind as the larva resumes crawling.
const silk=casePose+placement+`
vec3 surface(vec2 q){
  float s=q.x,v=q.y-.5;
  float t=uT-seat.z,wrap=seat.w;
  vec3 lip=vec3(.544,-.148,.0),n=vec3(0.,1.,0.);
  face(lip,n);
  vec3 mouth=world(lip);
  vec4 grain=uGrain[int(seat.x)];
  float phase=trait.x,laid=smoothstep(-.314,.219,t);
  float angle=phase+turn*mix(laid,s,wrap);
  vec3 axis=vec3(cos(phase),0.,sin(phase)),up=vec3(0.,1.,0.);
  vec3 around=axis*cos(angle)+up*sin(angle);
  vec3 anchor=stone(around*1.033,grain);
  if(wrap>.5){
    vec3 width=orient(cross(axis,up),grain.w);
    return anchor+v*.0096*width;
  }
  vec3 p=mix(mouth,anchor,s);
  float sag=sin(s*3.141593);
  // Route the wet strand under the mandibles and outside the cheek.
  float tighten=smoothstep(-.274,.136,t);
  p.y-=sag*(.173-.114*tighten+.048*(1.-s));
  p.z+=sag*(.197-.079*tighten+.046*sin(phase-.54*s+2.879*t));
  vec3 view=vec3(modelViewMatrix[0].z,modelViewMatrix[1].z,modelViewMatrix[2].z);
  vec3 side=cross(anchor-mouth,view);
  return p+.0113*v*side/max(.003,length(side));
}
`
const lustre=frame+`
vec4 paint(Hit h){
  float t=uT-h.seat.z;
  float activeThread=smoothstep(-.613,-.333,t)*(1.-smoothstep(.139,.301,t));
  float binding=smoothstep(-.044,.036,smoothstep(-.314,.219,t)*1.047-h.uv.x)*smoothstep(-.381,-.314,t);
  float alpha=mix(activeThread,binding,h.seat.w);
  float light=smoothstep(.35,1.,cos(turn*(h.uv.x-.477*t)+h.trait.x));
  vec3 colour=mix(vec3(.36,.739,.783),vec3(1.184,1.323,1.158),light);
  return vec4(colour,alpha*.886*sin(h.uv.y*3.141593));
}
`

export function building({group,detail,uniforms}){
  bodies(group,{name:'Sand · two grains picked up in turn',detail,uniforms,
    side:DoubleSide,geometry:new IcosahedronGeometry(1,detail.pick(2,1,0)),pose:lift,paint:amber,
    copies:copiesOf(grains.length,i=>[[i,grains[i].size,0,0],[.716,.489,.617,.71]])})
  surface(group,{name:'Silk · labial filaments and lasting bindings',detail,uniforms,
    copies:copiesOf(12,i=>{
      const k=i%2,g=grains[k]
      return [[k,g.size,g.hit,+(i>=6)],[2.43*(i%6),0,0,0]]
    }),
    shape:silk,paint:lustre,transparent:true,flat:true,order:4,
    columns:detail.pick(28,16,10),rows:detail.pick(4,3,2)})
}
