import {grit} from '../../../../core/matter/grit.js'
import {paintKit} from '../cutKit.js'

// A single crossed ground coordinate system drives the fault, the glass,
// the upward sheets of fire and the first scatter of sparks.
export const fault=`
float skew(){return .57+.18*brush_layout+.21*(brush_path-1.);}
vec2 arm(float i){return spun(skew()+i*turn*.25)*vec2(1.,0.);}
// The blade opens the fault parallel to its edge. Compression in the
// ground then vents through the perpendicular pair, one bank at a time.
float delayAt(float r,float id){
  float late=mod(id,2.)*(.112+.015*brush_layout);
  float lag=.009*(1.+brush_direction*sign(id-1.5));
  return late+lag+.009*r+.006*r*r;
}
float opened(float r,float id){return uT-uHit-delayAt(r,id);}
float crack(float s,float armId){
  return .11*sin(5.2*s+brush_pattern+armId)+.14*sin(2.2*s+armId);
}
`
export const scar=fault+`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.7,brush_pattern));
  vec2 q=spun(-skew())*p;
  float along=abs(q.x)>abs(q.y)?abs(q.x):abs(q.y);
  float lane=abs(q.x)>abs(q.y)?q.y:q.x;
  float k=abs(q.x)>abs(q.y)?(q.x>0.?0.:2.):(q.y>0.?1.:3.);
  float t=opened(r,k);
  float x=lane-crack(along,k)*((k==1.||k==2.)?-1.:1.)+.36*(n-.5);
  float fractal=lattice(vec3(p*14.,uSeed));
  float dist=abs(x+.16*(fractal-.5));
  float trunk=dist/(.43-.29*unit(r*.2));
  float z=along*(2.15+.47*brush_layout);
  float chip=abs(abs(x)-fract(z+.11*n)*.68);
  float branch=ink(chip,.02)*outAt(.12,.79,dist);
  float flash=step(0.,t)*exp(-4.2*max(0.,t));
  float burn=pickUp(t,53.)*outAt(1.12,3.66,t+n+.04*r);
  float coal=bell(1.87*trunk);
  float cut=outAt(1.,2.,trunk)*(.59+.41*fractal);
  float ash=outAt(.25,1.56,dist+1.25*(n-.5))*pickUp(t,16.);
  float crust=smoothstep(.48,1.93,t+.63*n)*smoothstep(.42,.68,fractal*.46+n*.54);
  float heat=(coal+.37*cut+.49*branch)*burn*(1.-.79*crust);
  vec3 color=uDeep*(.20+heat)+uBody*(heat*1.12+flash*bell(dist*1.9)*.69);
  color+=uGlow*(flash*cut*.95+burn*burn*coal*.39)*uPower;
  color=mix(color,vec3(.036,.024,.041)*(.51+fractal),crust*.82);
  float span=outAt(4.32,5.17,r+.77*(n-.5))*outAt(uDuration-.86,uDuration-.04,uT);
  return vec4(color,span*unit(ash*.72+2.*heat+flash*bell(dist*2.8)));
}
`
// The same side and starting distance as each glass tooth fix the base of
// each fork. Fracture fronts travel outwards, then blacken from the centre.
export const fork=fault+`
vec3 surface(vec2 uv){
  float r=seat.y;
  float age=opened(r,seat.x)-seat.z-.07;
  float reach=pickUp(age,6.41);
  float span=(1.38+1.24*trait.w)*reach*uv.x;
  vec2 root=vec2(r,crack(r,seat.x));
  float bend=lattice(vec3(span*5.2,trait.x*11.,brush_pattern));
  float grit=lattice(vec3(span*15.,trait.y*7.,brush_pattern));
  vec2 forward=normalize(vec2(.23+.73*trait.x,-trait.z));
  vec2 across=vec2(-forward.y,forward.x);
  float width=(.16+.17*trait.y)*(1.-.91*uv.x);
  float kink=(.43*(bend-.5)+.19*(grit-.5))*smoothstep(.0,.32,span);
  vec2 shift=root+forward*span+across*(kink+width*(uv.y*2.-1.));
  vec2 p=spun(skew()+seat.x*turn*.25)*shift;
  return vec3(p.x,.033,p.y);
}
`
export const fissure=fault+`
vec4 paint(Hit h){
  float t=opened(h.seat.y,h.seat.x)-h.seat.z-.07;
  float s=h.uv.x,v=h.uv.y*2.-1.;
  float n=strata(vec3(s*14.,v*3.,h.trait.y*23.));
  float age=t-.33*s;
  float pulse=bell(9.3*(age-.13));
  float hot=outAt(.58,2.18,age+n*.26);
  float core=bell(v*4.32);
  float fade=live(.0,.08,1.58,2.44,t)*outAt(.83,1.,s);
  float gap=1.-abs(v)+.47*(n-.5)-.63*smoothstep(1.03,2.51,age);
  vec3 skin=uDeep*(.23+.46*hot)*(1.-.56*core);
  vec3 coals=uBody*(.11+.95*core)*hot*(.42+.67*n)+uGlow*core*(pulse+.29*hot);
  return vec4(skin+coals*uPower,.96*smoothstep(.03,.24,gap)*fade);
}
`

export const geyser=fault+`
vec3 surface(vec2 uv){
  float r=uv.x*seat.y,t=opened(r,seat.x)-seat.z;
  float path=crack(r,seat.x);
  float height=pickUp(t,45.)*outAt(.03,.68,t)*(.37+.39*trait.y);
  float peak=1.6+1.26*sin(r*4.+trait.w)+.92*lattice(vec3(r*4.,uT*1.4,trait.z));
  float v=uv.y*height;
  vec2 shift=vec2(r+v*1.05,path+seat.w*(.35+v*.37));
  vec2 p=spun(skew()+seat.x*turn*.25)*shift;
  return vec3(p.x,.032+v*peak*(1.-uv.x*.62),p.y);
}
`
export const blaze=fault+`
vec4 paint(Hit h){
  float t=opened(h.uv.x*h.seat.y,h.seat.x)-h.seat.z,v=h.uv.y;
  vec3 at=vec3(h.uv.x*13.-v*.58,v*3.-t*3.17,h.seat.x*7.+h.seat.w);
  float n=strata(at),chip=lattice(at*2.24+n);
  float flame=.69*n+.31*chip-.52*v-.58*smoothstep(.06,.68,t);
  float alpha=smoothstep(.06,.27,flame)*outAt(.85,1.,v)*outAt(.86,1.,h.uv.x);
  vec3 red=mix(uDeep*.42,uBody*1.13,smoothstep(.04,.44,flame));
  vec3 core=uGlow*(bell(v*9.)+.33*bell((flame-.51)*8.));
  return vec4((red+core*.94)*uPower,alpha*live(.0,.015,.17,.48,t));
}
`

// The central column turns to soot from its turbulent outer folds.
export const smoke=paintKit+grit+`
float density(vec3 p){
  float t=uT-uHit;
  if(t<=0.||t>1.92)return 0.;
  float up=pickUp(t,5.);
  vec3 q=p;q.y+=.99-1.08*up;
  float width=(.19+.57*up)*(.91+.25*q.y);
  float d=length(q*vec3(1.,.79,1.))/width;
  if(d>1.29)return 0.;
  vec3 space=p*vec3(4.,3.,4.)+vec3(brush_pattern,-t*.77,0.);
  vec4 a=grit(space),b=grit(space*2.8+1.92*a.yzw);
  float weight=.94-d+(a.x-.5)*.81+(b.y-.5)*.47;
  return 1.47*smoothstep(-.11,.22,weight)*outAt(.36,1.88,t+.11*q.y)*smoothstep(.03,.16,t);
}
vec3 tint(vec3 p,float d,float depth){
  float age=uT-uHit;
  float folds=grit(p*6.+brush_pattern).w;
  float heat=outAt(.04,.64,age+.13*p.y);
  vec3 shade=mix(vec3(.016,.006,.019),uDeep*(.37+folds*.46),.37+.63*unit(-p.y));
  return shade*(1.-.55*depth)+heat*(.35+.73*folds)*uBody*.86*unit(d);
}
`
export const spray=`
  float armId=floor(seat.y*4.),radius=seat.x*4.3;
  float dt=t-uHit-delayAt(radius,armId)-.44*pow(trait.x,3.);
  if(dt<=0.)return vec4(0.);
  vec2 axis=arm(armId),across=vec2(-axis.y,axis.x);
  vec2 source=axis*radius+across*crack(radius,armId);
  vec2 drift=axis*seat.z*3.25+across*(trait.w-.5)*5.31;
  vec3 p=hop(vec3(source.x,.12,source.y),vec3(drift.x,1.4+7.86*seat.w,drift.y),dt,13.,.32);
  return vec4(p,(.009+.028*pow(trait.z,3.))*outAt(.26+.64*trait.y,1.4+.68*trait.y,dt));
`
