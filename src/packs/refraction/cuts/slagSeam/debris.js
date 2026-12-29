import {grit} from '../../../../core/matter/grit.js'
import {stoneSurface} from '../../../../core/matter/stone.js'
import {paintKit,skitter} from '../cutKit.js'
import {seam} from './basalt.js'

export const ash=`
  float x=(inside()+seat.y*(outside()-inside()))*sign(seat.z-.5);
  float birth=strikeOf(x)+.58*pow(seat.x,4.);
  float dt=t-birth;
  if(dt<=0.)return vec4(0.);
  vec3 from=joint(vec3(x,0.,.16),sign(seat.w-.5),birth);
  vec2 w=spun(tilt())*vec2(5.62*sign(x)*trait.z,10.45*(trait.x-.43));
  vec3 p=hop(from,vec3(w,(trait.w-.48)*4.37),dt,12.,.31);
  return vec4(p,(.008+.021*pow(trait.x,3.))*outAt(.13+.52*trait.y,1.12+.92*trait.y,dt));
`
export const rubble=paintKit+seam+skitter+`
void pose(inout vec3 p,inout vec3 n){
  float birth=strikeOf(seat.x)+trait.y*.13;
  float dt=uT-birth;
  if(dt<=0.){p=vec3(0.);return;}
  vec3 origin=joint(vec3(seat.x,0.,seat.z),seat.w,birth);
  vec2 speed=spun(tilt())*vec2(seat.x*trait.w*1.21,trait.x*10.-3.2);
  vec3 place=hop(origin,vec3(speed,seat.y*.53),dt,11.,.23);
  mat2 rot=spun(7.5*dt*seat.x),w=spun(3.*dt*seat.y);
  p.xy=rot*p.xy;n.xy=rot*n.xy;
  p.xz=w*p.xz;n.xz=w*n.xz;
  p=place+p*(.09+.39*pow(trait.z,3.))*outAt(1.5+trait.w,2.49+trait.w,dt);
}
`
export const chips=paintKit+stoneSurface+`
vec4 paint(Hit h){
  if(h.pos.y<.021)discard;
  float heat=outAt(.15,2.18,uT-uHit);
  vec3 lamp=vec3(0.,2.65,0.)-h.pos;
  vec3 color=stoneLight(h.rest,h.trait.y,h.pos,h.normal,.09,heat,lamp,3.,uDeep,uBody,uGlow);
  return vec4(color+uBody*(.19+heat*.32)*h.edge,1.);
}
`
export const bed=grit+`
vec4 mark(vec2 p,float r,float a){
  float t=uT-uHit;
  float heat=pickUp(uT,4.)*outAt(uDuration-.96,uDuration-.04,uT);
  float bank=smoothstep(.35,2.1,t);
  vec4 noise=grit(vec3(p*2.88,uSeed)),finer=grit(vec3(p*8.6+noise.yz,brush_pattern));
  vec2 q=p*2.02+1.07*(noise.xy-.5)+.57*(finer.xy-.5);
  float radius=.19+1.24*pickUp(uT,2.5)+1.2*bank;
  vec2 cells=broken2(q);
  float cracks=ink(cells.x,.047+.061*bank);
  float lip=r-radius+.93*(noise.z-.5)+.31*(finer.z-.5);
  float pool=outAt(-.39,.24,lip),edge=bell(3.2*(lip+.25));
  float waves=bell((r-2.67*pickUp(t-1.82,3.8))*7.)*live(1.82,1.96,2.15,2.57,t);
  float ember=unit(.77*cracks+.61*bank*noise.w+.31*edge+.41*waves-.42*cells.y);
  vec3 color=mix(uDeep*.16,uBody*1.21,ember)+uGlow*pow(ember,3.)*.52;
  return vec4(color*heat*uPower,pool*heat);
}
`
export const liftOff=`
  float early=step(.49,seat.x);
  float birth=mix(uHit+1.86+1.01*seat.y,.81*seat.y,early);
  float age=t-birth;
  if(age<0.||age>1.82)return vec4(0.);
  float a=turn*seat.z-early*age*2.*brush_direction;
  float r=(.62+1.33*seat.w)*mix(1.,.68,early);
  vec2 axis=vec2(cos(a),sin(a));
  vec3 p=vec3(axis.x*r,.03,axis.y*r);
  p.y+=(3.+5.3*trait.y)*age;
  p.y-=mix(5.8,1.92,early)*age*age;
  p.xz+=axis*(.4+1.06*trait.z)*age;
  float lifeTime=mix(.63,.97,early)*(.55+.84*trait.w);
  return vec4(p,(.007+.026*trait.x)*outAt(.18,lifeTime,age)*outAt(uDuration-.5,uDuration-.04,t)*smoothstep(.0,.08,p.y));
`
export const plume=paintKit+grit+`
float density(vec3 p){
  float dt=uT-uHit-1.84;
  if(dt<=0.)return 0.;
  float rise=pickUp(dt,2.8);
  vec3 q=p;
  q.y+=.92-.66*rise;
  float r=length(q.xz),d=length(vec2(r-.49*rise,q.y*1.24));
  if(d>.59)return .0;
  vec4 a=grit(p*4.6+vec3(uSeed,-dt*1.8,0.)),b=grit(p*9.3+1.77*a.xyz);
  float shape=.34*rise+.29*(a.x-.46)+.21*(b.y-.48)-d;
  float dust=outAt(1.,1.76,dt+.44*p.y)*outAt(uDuration-.57,uDuration-.04,uT);
  return smoothstep(-.11,.16,shape)*dust*outAt(.77,.98,length(p));
}
vec3 tint(vec3 p,float d,float depth){
  float dt=uT-uHit-1.84;
  vec3 soot=mix(vec3(.009,.005,.009),vec3(.11,.065,.044),d);
  float light=outAt(.23,1.32,dt)*bell(2.89*(p.y+.72));
  return soot*(1.-.52*depth)+mix(uDeep,uBody,.45+.25*d)*light;
}
`
