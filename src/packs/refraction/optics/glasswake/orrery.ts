import {galaxy} from '../light.js'

// A small orrery on the observer's side of the glass, in metres. Only its
// reflection is visible. Cast from the actual facet so one world spans the
// unbroken sheet and each splinter takes its own view with it when it turns.
export const orrery=galaxy+`
struct Reflection{vec3 light;float depth;};
// Resolve all five silhouettes before evaluating any cloud noise. A nearer
// disc covers the previous halo. Light from a nearer grazing ray survives.
struct Disc{vec3 normal,hue;float face,glow;};
void body(inout Reflection pic,inout Disc hit,vec3 p,vec3 d,vec3 center,float radius,float kind){
  vec3 o=center-p;
  float t=dot(d,o);
  if(t<=0.||t-radius>=pic.depth)return;
  vec3 edge=o-t*d;
  float r=length(edge)/radius;
  float glow=peak((r-1.)*7.);
  vec3 amber=vec3(1.,.43,.14);
  vec3 hue=mix(uBody,amber,sat(kind));
  if(t<pic.depth)pic.light+=hue*(glow*.21+.047*peak((r-1.)*2.7));
  if(r>=1.)return;
  float dt=sqrt(max(0.,1.-r*r));
  t-=dt*radius;
  if(t>=pic.depth)return;
  hit=Disc(normalize(-edge/radius-d*dt),hue,dt,glow);
  pic=Reflection(vec3(0.),t);
}

vec3 discLight(Disc hit,vec3 d){
  vec3 sun=normalize(vec3(-.57,.82,.22));
  vec3 n=hit.normal,hue=hit.hue;
  float dt=hit.face,glow=hit.glow;
  vec3 v=n;
  v.xz=spun(.21*uT*uPlan.z+uFlow.x)*v.xz;
  float col=strata(v*4.2+uFlow.x);
  float veil=strata(v*9.+col*3.1+uSeed);
  float band=peak(6.*(v.y-.31*v.x+.58*(col-.43)));
  float dust=lattice(v*71.+veil);
  float shine=sat(dot(n,sun)+.26*(veil-.45));
  float rim=pow(sat(1.-dt),2.6);
  float strataLine=peak(sin((v.y+.02*v.x+.11*veil)*47.)*2.1);
  vec3 cloud=mix(hue*(.12+veil*veil*1.1),mix(vec3(.94,.98,1.),uGlow,.55),band*(.26+.66*col));
  cloud*=.52+.59*dust+.27*strataLine;
  vec3 color=mix(uDeep*.16,cloud,smoothstep(.02,.24,shine)*(.44+.86*shine));
  color+=hue*.028+mix(hue,uGlow,.41)*(.22+shine*1.89)*rim;
  color+=uGlow*(.72*glow*shine+pow(sat(dot(normalize(sun-d),n)),18.)*.23);
  return color;
}

// Intersect the actual planes, then clip to their annuli. Testing distance
// against the planets gives each band its near arc and its occulted far arc.
void armilla(inout Reflection pic,vec3 p,vec3 d,vec3 o,vec3 n,float radius,float index){
  float c=dot(d,n);
  if(abs(c)<.018)return;
  float t=dot(o-p,n)/c;
  if(t<=0.||t>=pic.depth)return;
  vec3 v=(p+t*d-o)/radius;
  float r=length(v),y=r-1.;
  if(abs(y)>.242)return;
  vec3 tangent=normalize(cross(n,vec3(0.,1.,0.)));
  float a=atan(dot(v,cross(tangent,n)),dot(v,tangent))+.08*uT*uPlan.z;
  float w=clamp(.004*t/(radius*(.54+abs(c))),.004,.041);
  float line=peak(y/(w+.007))+.71*peak((y-.056)/(w+.003));
  float notch=peak(sin(a*uPlan.x*2.)*5.2)*smoothstep(.0,.032,y)*step(y,.117);
  float dust=lattice(vec3(v*62.+uSeed));
  float metal=peak((y+.065)*27.)*(.46+.47*dust+.24*sin(y*287.));
  float trail=peak((y+.075)*9.)*peak(2.*cos(a*3.+index));
  float glint=peak(9.*sin(a+.44*uT+index));
  vec3 hue=mix(vec3(1.,.475,.19),mix(uBody,vec3(.69,.94,1.),.43),index);
  float opacity=sat(line+metal+notch);
  pic.light=mix(pic.light,hue*(.26+.42*dust+glint*1.8),opacity);
  pic.light+=hue*(line*.37+.17*trail+glint*line);
  if(opacity>.45)pic.depth=t;
}

vec3 behindOrbits(vec3 p,vec3 ray){
  vec3 sky=normalize(ray+(p-vec3(0.,2.75,0.))*.067);
  float nebula=strata(sky*4.9+uFlow.x);
  float mist=strata(sky*12.+uFlow.x+nebula*2.7);
  float clouds=peak((sky.y+.37*sky.x+.58*nebula-.39)*7.);
  float trace=peak((sky.y+.37*sky.x+.58*nebula+.11*mist-.44)*31.);
  vec3 cloud=mix(uBody*.97,vec3(1.,.51,.19),smoothstep(.41,.89,nebula));
  vec3 c=skyBehind(p,ray)*.85+uDeep*.12;
  c+=cloud*(clouds*(.22+mist*mist*1.14)+trace*.39);
  return c;
}

vec3 silverWorld(vec3 p,vec3 d){
  vec3 ray=normalize(d);
  Reflection pic=Reflection(vec3(0.),100.);
  Disc hit=Disc(vec3(0.),vec3(0.),0.,0.);
  vec3 pivot=vec3(-.33,.24,5.6)+vec3(0.,2.75,0.);
  float a=uFlow.x+uT*.46*uPlan.z;
  body(pic,hit,p,ray,vec3(5.73,2.38,8.52),1.08,1.);
  body(pic,hit,p,ray,vec3(-6.51,3.54,10.15),1.58,.14);
  body(pic,hit,p,ray,pivot,1.52,0.);
  vec3 front=pivot+vec3(2.94*cos(a),1.18*sin(a)-.11,-2.61+.84*sin(a));
  body(pic,hit,p,ray,front,.39,.87);
  body(pic,hit,p,ray,pivot+vec3(-3.29,-1.37,.42),.63,.93);
  pic.light+=pic.depth<100.?discLight(hit,ray):behindOrbits(p,ray);
  float tilt=.26+.12*sin(a);
  armilla(pic,p,ray,pivot,normalize(vec3(.35,-.84,tilt)),2.22,0.);
  armilla(pic,p,ray,pivot,normalize(vec3(-.72,.26,.56)),2.66,1.);
  armilla(pic,p,ray,pivot,normalize(vec3(.24,.17,.93)),3.43,.09);
  armilla(pic,p,ray,front,normalize(vec3(-.49,-.61,.39)),.61,.42);
  return pic.light;
}
`
