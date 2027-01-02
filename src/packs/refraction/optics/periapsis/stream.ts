import {AdditiveBlending,SphereGeometry} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/index.js'
import {optics,points} from '../light.js'

// A cold nucleus follows a plunging, inclined orbit. Successively older
// parcels follow the same orbit and spread perpendicular to the velocity.
// The leading edge reaches the inner ring exactly at the authored hit.
const drift=`
vec3 infall(float t,float lag,float az,float height){
  float lead=t-uHit-lag,x=sat((lead+3.26)/3.26);
  float r=mix(4.29,1.08,x*x)+min(.0,-lead)*1.78;
  float a=uFlow.x+uPlan.z*(2.33*x+5.73*x*x*x+5.65*max(lead,0.)+az);
  float incline=cos(a-uFlow.x)*(.68+.12*uFlow.y);
  float h=(r-1.08)*incline+height;
  vec2 q=polar(a)*r;
  return centre+toWorld(vec3(q.x,h,q.y))*sizeAt(t);
}
float lit(float age){
  return smoothstep(.54,1.76,uHit+age)*(1.-smoothstep(-.05,.14,age));
}
`

// The lens is transparent. Reject light geometrically on the far side of the
// horizon and dim the oldest fibres as they pass behind the equatorial disc.
const eclipse=`
float visible(Hit h){
  vec3 q=(h.pos-centre)/sizeAt(uT);
  float z=dot(q,h.view);
  float r=length(q-min(0.,z)*h.view);
  float along=dot(q,toWorld(vec3(0.,1.,0.)));
  float dust=peak(along*4.2)*smoothstep(0.,1.5,-z);
  return smoothstep(.97,1.08,r)*(1.-dust*.89);
}
`
export function lastStream(s,plane){
  const {group,detail,uniforms}=s
  const path=optics+plane+drift,shade=path+eclipse
  bodies(group,{name:'Tidally stretched ice',detail,uniforms,geometry:new SphereGeometry(1,detail.pick(44,30,18),detail.pick(28,19,12)),
    order:3,transparent:true,pose:path+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT-uHit;
  float stretch=.019+.19*smoothstep(-1.61,-.02,t);
  float w=(.157-.093*smoothstep(-1.91,.04,t))*lit(t);
  float delay=(.5-.5*p.x)*stretch;
  vec3 head=infall(uT,delay,0.,0.);
  vec3 tangent=normalize(head-infall(uT,delay+.008,0.,0.)+vec3(.000001));
  vec3 side=normalize(cross(tangent,vec3(0.,1.,0.))+.00001);
  vec3 axis=cross(side,tangent);
  vec3 radius=p.y*side+p.z*axis;
  float crag=.87+.23*strata(n*3.1+uFlow.x);
  p=head+radius*w*crag+(.89*w*p.x)*tangent;
  n=normalize(radius+tangent*n.x*(1.-stretch*3.7));
}`,paint:shade+`
vec4 paint(Hit h){
  float age=uT-uHit;
  float frost=strata(h.rest*5.+uSeed);
  float rim=fresnel(h.normal,h.view,2.1);
  float front=sat(dot(h.normal,normalize(centre-h.pos)));
  vec3 tint=mix(vec3(.021,.164,.39),vec3(.45,.91,1.6),frost*.84+rim*.16);
  vec3 ice=tint*(.51+2.7*frost)+uGlow*pow(front,2.)*(.75+2.4*smoothstep(-1.55,0.,age));
  return vec4(ice,visible(h)*lit(age));
}`})
  surface(group,{name:'Wake of the ice nucleus',uniforms,detail,columns:detail.pick(110,64,34),rows:detail.pick(8,5,3),
    copies:copiesOf(9,i=>[[i,i*2.399,i/9,0],[0,0,0,0]]),flat:true,transparent:true,blending:AdditiveBlending,order:4,
    shape:path+`
vec3 surface(vec2 v){
  float lag=v.x*(.97+.39*seat.z);
  float spread=.013+.19*v.x;
  vec2 off=polar(seat.y+v.x*3.4)*spread;
  float w=(v.y-.5)*(.074+.18*seat.z);
  return infall(uT,lag,off.x*.63+w*.24,off.y+w);
}`,paint:shade+`
vec4 paint(Hit h){
  float f=h.uv.x,w=h.uv.y-.5;
  float age=uT-uHit-f*(.97+.39*h.seat.z);
  float n=strata(vec3(f*14.+uT*6.,w*1.7,h.seat.x));
  float mist=peak((w-.11*sin(f*16.+h.seat.x))*5.)*(.11+.82*n*n);
  vec3 c=mix(vec3(.09,.61,1.53),uGlow,smoothstep(-.82,.0,age));
  float glow=lit(age)*(1.-f)*visible(h)*smoothstep(.0,.11,f);
  return vec4(c*(.77+.68*uPower),glow*mist);
}`})
  points(s,'Stripped ice',1300,plane+drift+`
vec4 mote(float f){
  float t=f*uDuration,lag=seat.x*1.32,age=t-uHit-lag;
  float spread=.017+lag*.47;
  vec3 p=infall(t,lag,(seat.y-.5)*spread,(seat.z-.5)*spread*2.);
  float strength=lit(age)*smoothstep(-2.87,-1.23,age)*(1.-seat.x);
  return vec4(p,(.004+.028*pow(trait.z,5.))*strength);
}`,{order:1,stretch:5,speck:`
vec4 speck(vec2 f,float speed){
  return vec4(mix(vec3(.21,.56,1.),uGlow,vTrait.x)*2.12,peak(length(f)*2.2));
}`})
}
