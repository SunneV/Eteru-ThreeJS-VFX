import {AdditiveBlending,SphereGeometry} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/index.js'
import {galaxy,optics,points} from '../light.js'

// A bowl of sky sits behind the silver. Distances are in the same space as
// the shards, so the mouth can occlude a moon or a star on the far wall.
export const cavity=`
vec2 proportions(){return vec2(1.-uPlan.y*.118,1.)*uPlan.w*2.15;}
float cold(float r,float key){return uT-uHit-.09*r-.032*key;}
float ebb(){return smoothstep(5.43,7.36,uT);}
float depthScale(){
  return smoothstep(.08,1.81,uT)*(1.-ebb())*(1.+.117*burst(uT-uHit,5.));
}
vec3 aperture(){return vec3(0.,2.64-2.42*ebb(),0.);}
vec3 bore(float a,float z){
  float taper=(1.-.23*z)*sqrt(max(0.,1.-smoothstep(.59,1.,z)));
  vec2 tilt=vec2(.26*sin(uFlow.x+z*4.1),-.16)*z;
  return vec3(polar(a)*proportions()*.968*taper+tilt,-.08-z*(2.94+.59*uFlow.y));
}
vec3 centre(){
  float t=uT-uHit;
  vec3 p=vec3(.16*sin(uT*1.12+uFlow.x),.11+.12*cos(.97*uT),-1.6-.42*(1.-smoothstep(.24,2.1,uT)));
  p.z=mix(p.z,-.905*uPlan.w,smoothstep(-1.23,.0,t));
  p.z+=1.17*burst(t,3.8)-1.59*smoothstep(.81,3.04,t);
  return aperture()+p*depthScale();
}
float span(){return depthScale()*uPlan.w*(.76+.15*smoothstep(.91,2.76,uT)+.13*burst(uT-uHit,3.3));}
`

const vault=optics+cavity
const sky=vault+galaxy+`
vec4 paint(Hit h){
  float z=h.uv.y,t=uT-uHit,a=TAU*h.uv.x;
  vec2 uv=polar(a+uPlan.z*(1.71*z+.069*uT));
  vec3 space=vec3(uv*(1.-z*.66),z*1.72);
  float veil=strata(space*3.1+vec3(uFlow.x,0.,.069*uT));
  float dust=strata(space*13.+3.*veil+uSeed);
  float filament=lattice(space*58.+dust*3.);
  float stream=peak(4.5*(uv.x+.73*(veil-.45)+.64*z-.13));
  float hot=peak((dust+.33*veil-.74)*6.);
  vec3 fog=mix(uDeep*.54,vec3(.64,.056,.38),sat(veil*.82+uv.x*.27));
  vec3 rays=mix(uBody*.65,uGlow*.79,filament);
  vec3 far=normalize(h.pos-aperture()+.06*h.view);
  vec3 c=skyBehind(h.pos,-h.view)*.38+uDeep*(.033+.21*veil*veil);
  c+=(fog*.56*veil+rays*hot*pow(dust,3.)*1.28)*stream;
  c+=mix(uBody,uGlow,.5)*fleck(far,47.)*1.23;
  float flare=bell(t-.52*z,6.);
  c+=uBody*(peak((veil+z*.91-.71)*13.)*.13+.021+flare*.37);
  float belt=peak((z-.024-.018*veil)*83.);
  c+=(uGlow*.27+uBody*(.35+.64*dust))*belt;
  c*=.54+.46*smoothstep(.0,.41,z)+.37*stream;
  if(dot(h.view,h.pos-aperture())>0.){
    float cell=peak(11.*sin(z*39.+.61*veil+.1*sin(a*8.+uT)));
    float rail=peak(8.*sin(a*uPlan.x+z*2.7+uT*.31));
    c=c*.52+(uGlow*.21+vec3(.46,.19,.06))*(cell+rail)*(.32+veil);
  }
  return vec4(c,1.);
}`

// The moon has real relief and a moving terminator. Sample its own rest
// position so maria, small bowls and the ridge shadows rotate together.
const globe=vault+`
void pose(inout vec3 p,inout vec3 n){
  float bulge=.992+.026*strata(n*5.7+uFlow.x);
  float a=uPlan.z*(.33*uT+uFlow.x);
  p.xz=spun(a)*p.xz;n.xz=spun(a)*n.xz;
  p=centre()+p*(span()*bulge);
}`
const moon=vault+`
vec4 paint(Hit h){
  vec3 r=normalize(h.rest),n=h.normal;
  float old=strata(r*3.8+uFlow.x),stone=strata(r*16.+2.47*old+uSeed);
  float sand=lattice(r*116.+stone*2.);
  vec2 bowl=plates(r*7.8+.21*stone);
  float lip=peak((bowl.x-.313)*48.)*smoothstep(.031,.28,bowl.y-bowl.x);
  float basin=1.-smoothstep(.16,.31,bowl.x);
  float relief=.29*old+.19*stone+.062*sand+.051*lip-.083*basin;
  vec3 slope=cross(dFdx(h.pos),n)*dFdy(relief)-cross(dFdy(h.pos),n)*dFdx(relief);
  float area=max(.00001,length(cross(dFdx(h.pos),dFdy(h.pos))));
  vec3 normal=normalize(n+slope*.105/area);
  float age=uT-uHit,phase=smoothstep(-.68,.7,age);
  vec3 sun=normalize(vec3(-.84,.54,-.61+1.02*phase));
  float day=dot(normal,sun),direct=smoothstep(-.02,.16,day);
  float facing=sat(dot(n,h.view)),rim=pow(1.-facing,3.);
  float albedo=.085+.72*old*old+.54*stone*stone+.092*sand+.31*lip-.102*basin;
  vec3 shade=mix(uDeep*.055,uBody*.22,.39+rim*.45);
  vec3 bright=mix(vec3(.58,.78,1.12),uGlow,.65);
  vec3 c=albedo*(shade+bright*direct*(.31+.95*sat(day))*(1.+bell(age,4.6)*.68*uPower));
  c+=uGlow*(.19+1.16*direct)*rim+uBody*(.04+rim*.25);
  return vec4(c,1.);
}`


// Inlaid arcs are real strips. The front ones pass across the crescent,
// the inner ones slip behind it and are caught by the walls of the well.
const bands=vault+`
vec3 surface(vec2 v){
  float k=seat.x,spin=seat.y;
  float a=v.x*TAU+spin*uT*.24+uFlow.x;
  float z=.038+.197*k;
  vec3 p=bore(a,z);
  float r=.957-.034*k+.021*cos(a*3.+k+uT*.8);
  p.xy*=r+.045*(v.y-.5);
  p.z+=.24*sin(a+k*1.63+uFlow.x)+.11*sin(2.*a-uT*.47);
  return aperture()+p*depthScale();
}`
const filigree=vault+`
vec4 paint(Hit h){
  float x=TAU*h.uv.x,y=h.uv.y-.5,k=h.seat.x;
  float cycle=.5+.5*cos(x*3.+k*1.61-uT*.56);
  float wire=ink(y+.26,.028)+ink(y-.26,.048);
  float notch=ink(sin(x*uPlan.x*5.),.131)*step(abs(y),.27);
  float glyph=ink(abs(sin(x*uPlan.x))-.45+.46*y,.045);
  float w=(wire+.59*glyph+.59*notch)*smoothstep(.15,.55,cycle);
  float light=peak(7.*sin(x-.51*uT-k*2.7));
  vec3 hue=mix(vec3(1.,.51,.19),uGlow,.5-.5*cos(k*2.4));
  return vec4(hue*(.83+light*2.8+1.23*bell(uT-uHit-.066*k,4.)),sat(w));
}`

export function vaultOfNight(s){
  const {group,detail,uniforms}=s
  surface(group,{name:'Hollow of midnight',detail,uniforms,columns:detail.pick(116,76,40),rows:detail.pick(36,22,10),
    flat:true,closed:true,shape:vault+`
vec3 surface(vec2 v){
  return aperture()+bore(TAU*v.x,v.y)*depthScale();
}`,paint:sky})
  bodies(group,{name:'Rising crescent',detail,uniforms,pose:globe,paint:moon,
    geometry:new SphereGeometry(1,detail.pick(108,70,37),detail.pick(76,46,22))})
  surface(group,{name:'Celestial meridians',detail,uniforms,columns:detail.pick(160,105,58),rows:1,
    copies:copiesOf(4,i=>[[i,i%2?1:-1,0,0],[0,0,0,0]]),flat:true,closed:true,
    transparent:true,blending:AdditiveBlending,order:2,shape:bands,paint:filigree})
  points(s,'Dust in the moon well',1520,cavity+`
vec4 mote(float f){
  float t=f*uDuration,age=t-uHit,z=seat.w*.91;
  float a=TAU*seat.x+uPlan.z*(t*(.3+.64*trait.x)-2.5*z+1.4*burst(age,2.18));
  vec3 p=bore(a,z);
  p.xy*=.21+.75*sqrt(seat.y);
  p.z+=.13*cos(t*1.3+trait.x*43.);
  float light=.18+.82*peak(2.6*sin(seat.z*196.+t*(.68+trait.w)));
  return vec4(aperture()+p*depthScale(),(.003+pow(seat.z,7.)*.034)*light*depthScale());
}`,{order:2})
}
