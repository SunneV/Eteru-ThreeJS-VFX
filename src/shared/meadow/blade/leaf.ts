import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bed} from '../level.js'

export const blade=frame+`
uniform vec4 uLeaf;
float taper(float u){
  return smoothstep(0.,.134,u)*(1.-smoothstep(.819,1.,u));
}
float halfWidth(float u){
  float w=pow(max(0.,sin(3.141592*u)),.748);
  float tooth=fract(u*27.);
  float serration=.025*smoothstep(0.,.75,tooth)*(1.-smoothstep(.75,1.,tooth));
  return (1.477+.066*uLayout)*w*(1.31-.65*u)*(1.+serration);
}
vec3 leafPoint(float u,float v,float timeAt){
  float x=5.17*u-2.59,z=v*halfWidth(u);
  float fixedBed=${bed}-.074*x+.019*x*x+.134*z*z+.047*z;
  float roll=(1.-uLeaf.z)*1.13;
  float fold=roll*(1.31+sin(2.84*u+uPattern)*.116);
  float pressure=uLeaf.x*(1.+.274*x);
  float lift=.718*uLeaf.y*smoothstep(.83,2.46,x);
  float flutter=(.023*sin(23.*u+uPattern+2.49*timeAt)+.057*sin(46.*u+uPattern))*
    smoothstep(.72,1.,abs(v))*taper(u);
  float wind=.012*dot(breeze,vec2(.75,.25))*x*x*smoothstep(.91,2.51,x);
  float high=fixedBed+pressure+lift+flutter+wind+abs(z)*sin(fold);
  return vec3(x*uDirection,high+roll*.216*x,z*cos(fold))*uLeaf.z+vec3(0.,${bed}*(1.-uLeaf.z),0.);
}
vec3 placeOnLeaf(float u,float v){return leafPoint(u,v,uT);}
// Evaluate the deformed blade directly below airborne water. The
// continuation outside the serrations curves away instead of clipping.
float supportAt(vec2 xz){
  float u=clamp((xz.x*uDirection+2.59)/5.17,.0001,.9999);
  vec3 floorAt=placeOnLeaf(u,clamp(xz.y/halfWidth(u),-1.,1.));
  float overhang=length(xz-floorAt.xz);
  return floorAt.y-overhang*(.53+9.71*overhang);
}
`
const shape=blade+`
vec3 surface(vec2 q){
  float v=1.-abs(q.y*4.-2.);
  vec3 p=placeOnLeaf(q.x,v);
  float vein=1.-smoothstep(.0,.052,abs(v));
  p.y+=uLeaf.z*taper(q.x)*(.018*vein-.032*smoothstep(.49,.51,q.y)*(1.-smoothstep(.94,1.,abs(v))));
  return p;
}
`
const pigment=(contact='')=>frame+contact+`
uniform vec4 uLeaf;
vec4 paint(Hit h){
  float u=h.uv.x,v=1.-abs(h.uv.y*4.-2.);
  vec3 n=h.normal,eye=h.view;
  float s=abs(v);
  vec2 q=vec2(11.9*u-1.11*s-.97*s*s+.1*v,3.54*s);
  float l=lattice(vec3(q*1.63,uPattern));
  float wash=lattice(vec3(q*7.,uPattern));
  float r=q.x+.115*l+.093*sin(q.x*1.36);
  float veins=ink(abs(fract(r)-.5),.033-.021*s);
  float fine=ink(abs(fract(q.y*2.9+abs(fract(r)-.5)*1.72+.21*wash)-.5),.063);
  float rib=ink(s,.026*(1.-.78*u));
  float rim=ink(1.-s,.024);
  float dark=smoothstep(.11,.51,s);
  float sun=.52*l+.25*wash+.25*u+.173*dark;
  vec3 c=mix(vec3(.006,.041,.046),vec3(.093,.336,.057),sun*sun);
  c=mix(c,vec3(.292,.487,.093),.15*fine+veins*(.331-.19*s)+rib*.71+.41*rim);
  c*=.78+.239*l+.127*wash;
  if(h.seat.w>.0)c*=vec3(.39,.54,.67);
  c+=mix(vec3(.002,.003,.021),vec3(.045,.047,.005),smoothstep(.862,.98,s));
  if(h.uv.y>.5)c=mix(c,vec3(.046,.146,.069),.38);
  float shadow=exp(-1.9*pow(abs(u*5.17-2.59-uLeaf.w),2.)-5.*s*s);
  shadow*=1.-smoothstep(uHit,uHit+.45,uT);
  float light=keyed(n),edge=fresnel(n,eye,2.4);
  c*=vec3(.27,.394,.43)+vec3(.681,.813,.587)*light;
  c+=vec3(.098,.142,.118)*(.48*edge+.381*gloss(n,eye,25.));
  c+=vec3(.28,.438,.116)*pow(u,7.)*(.46+.47*wash);
  ${contact?'c=lightThroughWater(c,vec2(u,v));':''}
  return vec4(c*(1.-.66*shadow),1.);
}
`
// The petiole takes the loaded end of the blade rather than spinning the
// whole plant about its centre. Two smaller leaves lag behind the midrib.
const stalk=blade+`
vec3 petiole(float u){
  vec3 shoulder=placeOnLeaf(0.,0.);
  vec3 base=vec3(-1.68*uDirection,.023,-.664);
  vec3 shaft=mix(base,shoulder,u);
  shaft.x-=.351*sin(u*3.14159)*uDirection;
  shaft.z+=.231*sin(u*6.28+.3)*u*(1.-u);
  shaft.y-=.036*u;
  return shaft;
}
`
const support=stalk+`
vec3 surface(vec2 q){
  float t=q.y;
  vec3 c=petiole(t);
  vec3 up=normalize(petiole(t+.01)-c);
  vec3 x=normalize(cross(up,vec3(0.,0.,1.))),z=cross(x,up);
  float k=turn*q.x;
  vec2 corr=unitAt(k)*(.083-.034*t+.005*cos(k*8.))*uLeaf.z*smoothstep(-.018,.146,t);
  return c+(x*corr.x+z*corr.y);
}
`
const shoot=stalk+`
vec3 surface(vec2 q){
  float u=q.x,v=1.-abs(q.y*4.-2.),side=seat.x;
  vec3 root=petiole(seat.y);
  vec3 p=vec3(.931,0.,side*.648);
  vec3 across=vec3(-p.z,0.,p.x);
  float spread=uLeaf.z*seat.w;
  vec3 tip=p*u*(1.71+seat.z*.2)+across*halfWidth(u)*v*.383;
  tip.x*=uDirection;
  float roll=.128*v*v+.044*v*side*sin(4.21*u+uPattern);
  float lower=smoothstep(.49,.51,q.y)*(1.-smoothstep(.82,1.,abs(v)));
  float drift=.054*sin(3.3*uT+side+uPattern-2.7*u);
  tip.y+=.346*sin(u*2.93)+taper(u)*(roll-.023*lower);
  tip.y+=u*(.29*uLeaf.y+.55*uLeaf.x+drift);
  tip.y-=.162*smoothstep(.727,1.,u)*(1.-.29*side);
  return root+tip*spread;
}
`

const root=blade+`
vec3 surface(vec2 q){
  vec3 p=placeOnLeaf(q.y*.639,0.);
  float at=turn*q.x;
  vec2 rim=vec2(cos(at),sin(at))*(.073-.064*q.y);
  p.yz+=(rim-vec2(.049,.0))*uLeaf.z;
  return p;
}
`
const rind=frame+`
vec4 paint(Hit h){
  float fibre=sin(h.uv.x*56.+h.uv.y*7.+uPattern);
  return vec4(mix(vec3(.013,.083,.045),vec3(.251,.463,.103),keyed(h.normal)*(.73+.178*fibre)),1.);
}
`
export function leaf({group,detail,uniforms},contact){
  const paint=pigment()
  surface(group,{name:'Petiole · curved support',detail,uniforms,
    columns:detail.pick(18,9,6),rows:detail.pick(32,18,8),shape:support,paint:rind,closed:true})
  surface(group,{name:'Two pliant shoots',detail,uniforms,
    columns:detail.pick(72,40,22),rows:detail.pick(36,24,12),shape:shoot,paint,
    copies:copiesOf(2,i=>[[i?1:-1,.23+.133*i,1,.95+.14*i],[0,0,0,0]])})
  surface(group,{name:'Serrated leaf · folded margins and reticulate veins',detail,uniforms,
    columns:detail.pick(186,102,54),rows:detail.pick(76,46,24),shape,paint:pigment(contact)})
  surface(group,{name:'Midrib beneath the blade',detail,uniforms,
    columns:detail.pick(14,9,5),rows:detail.pick(34,21,11),shape:root,paint:rind,closed:true})
}
