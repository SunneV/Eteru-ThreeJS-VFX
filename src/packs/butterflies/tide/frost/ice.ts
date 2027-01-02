import {OctahedronGeometry} from 'three'
import {bodies,mark} from '../../../../core/formKit/parts.js'
import {frame} from '../../habitat.js'
import {droplets,sheet} from '../water.js'

const ground=frame+`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.7,uPattern)),t=uT-uBirth;
  float branches=abs(fract((a+.15*n)*uCount/turn)-.5);
  float fracture=ink(branches,.018)*smoothstep(.26,2.,r);
  float hair=ink(fract(r*1.83-.86*branches+n*.49)-.5,.007)*outAt(.04,.31,branches);
  float radial=smoothstep(.04,.58,uT-.18*r)*outAt(uDuration-.88,uDuration-.03,uT-.22*(n-.5));
  float split=bell((r-3.72*grow(t+.09,4.2))*2.4);
  float thaw=bell((r-3.61*grow(uT-uHit,2.4))*2.1)*outAt(1.,2.,uT-uHit);
  vec3 c=mix(uDeep*.27,uBody,.028+.097*n+.032*sin(3.*a+uPattern));
  c+=mix(uBody,uGlow,.73*thaw)*(.17+.49*split+.41*thaw)*(fracture+.64*hair+.21*n);
  return vec4(c,radial*outAt(2.42,3.98,r+.55*n)*outAt(uDuration-.18,uDuration-.035,uT));
}
`

// A cap of pack ice breaks into radial plates as the blossom rises.
const split=frame+`
vec3 surface(vec2 q){
  float i=seat.x,y=q.y;
  float t=uT-uBirth-.11*seat.y;
  float breakage=grow(t+.235,4.27);
  float crown=.91*smoothstep(.0,.97,uT-.18*seat.y)*outAt(-.3,.27,t);
  float gap=.021+.28*breakage;
  float bevel=abs(q.x-.5);
  float r=.05+y*(1.97+.54*trait.z-.67*bevel)+breakage*(1.17-.16*y);
  float a=turn*(i+(.96-gap)*(q.x-.5))/uCount+uPattern+.11*sin(13.*y+i)+.05*y;
  float frost=.073*bevel+.057*sin(5.*y+4.*seat.y)-.119*smoothstep(.86,1.,y);
  float y0=.10+crown*(1.-y*y)+frost;
  float hop=max(0.,t+.103);
  y0+=.52*max(0.,hop*(2.73+1.11*seat.w-7.*hop))*(1.-y);
  vec2 p=unitAt(a+breakage*(seat.z-.5)*.49)*r;
  return vec3(p.x,y0,p.y);
}
`
const ice=frame+`
vec4 paint(Hit h){
  float i=h.seat.x,u=h.uv.x,v=h.uv.y;
  float border=ink(min(u,1.-u),.024)+ink(v-.982,.009);
  float grain=strata(vec3(h.pos*3.18+uPattern));
  float root=abs(u-.5+.081*(grain-.5));
  float vein=ink(fract(4.4*v+.23*grain-.7*root)-.5,.008)+ink(root,.007);
  float frost=bell((grain-.54)*17.);
  float t=uT-uBirth-.11*h.seat.y;
  float pulse=bell((v-grow(t+.27,3.4))*7.)*outAt(.03,.61,t);
  vec3 c=mix(uDeep*.23,uBody,.016+.16*grain+.061*keyed(h.normal));
  c+=uBody*(.13*frost+.46*gloss(h.normal,h.view,33.)+(.16+.48*pulse)*(vein+border));
  float alpha=smoothstep(.0,.29,uT-.24*v)*outAt(.1,1.31,t+.37*v-.49*(grain-.5));
  return vec4(c,(.68+.21*grain)*alpha);
}
`
const fracture=frame+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT-uBirth-.21*seat.z+.04;
  if(t<0.||t>1.17){p=vec3(0.);return;}
  float a=turn*seat.x/uCount+uPattern+.48*(seat.y-.5);
  float r=.38+.92*seat.w+grow(t,2.1)*(1.05+trait.w*1.94);
  float y=.29+.58*seat.z+t*(1.44+trait.x*2.88-1.11*max(.0,sin(a))-6.49*t);
  float b=12.*t*trait.z+trait.y*turn;
  p*=vec3(.39,.89,.16)*(.12+.26*trait.y)*smoothstep(.0,.063,t)*smoothstep(.05,.29,y);
  p.xy=spun(b)*p.xy;n.xy=spun(b)*n.xy;
  p.xz=spun(a)*p.xz;n.xz=spun(a)*n.xz;
  p+=vec3(cos(a)*r,y,sin(a)*r);
}
`
const facets=frame+`
vec4 paint(Hit h){
  float light=keyed(h.normal);
  vec3 c=mix(uDeep,uBody,.08+.68*light+.16*h.trait.x)+gloss(h.normal,h.view,13.);
  return vec4(c,.76);
}
`

export function iceBed(s){
  const {group,detail,uniforms,loose,record:{birth}}=s
  const slab=mark(group,{name:'Stress fractures below the thaw',radius:4.08,detail,uniforms,paint:ground})
  const cap=sheet(s,'Buckling plates of ice',[12,8,5],[26,18,10],split,ice,
    {copies:droplets(s,s.own.count,832),order:2})
  const debris=bodies(group,{name:'Ice scattered by the petals',detail,uniforms,geometry:new OctahedronGeometry(1),
    copies:droplets(s,loose(111),833),pose:fracture,paint:facets,transparent:true,order:4})
  return [[slab],[cap,0,birth+1.69],[debris,birth-.04,birth+1.36]]
}
