import {copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'
import {droplets,intervals,sheet,spray} from './water.js'

export const landing=`
vec3 landing(float slot){
  float a=turn*slot/uCount+uPattern;
  float r=2.09+.39*cos(a*(2.+uLayout))+.22*sin(slot*8.9+uPattern);
  vec2 p=unitAt(a)*r*vec2(uSize,.84+.1*uPath);
  return vec3(p.x,.114,p.y);
}
`

// Two opposing breakers. A section bends past vertical and spills down
// in front of its own foot. Only the leading tips meet at the centre.
const breakers=frame+`
vec3 barrel(float side,float v,float u,float t){
  float aim=(.12+.09*uLayout)*uDirection;
  // The lips brake on contact and spill back down their own faces.
  float run=clamp(t/(uBirth-.04),0.,1.);
  run+=(1.-run)*smoothstep(.85,1.,run);
  float lean=(.31+.46*uLayout)*side*uDirection;
  float x=.48+2.36*(1.-run*(.21+.79*run))+lean*run*(1.-run);
  float bend=.94*v*v+.24*v*sin(uPattern+side);
  float noise=lattice(vec3(v*9.,u*2.-2.2*t,uPattern+side));
  float fold=smoothstep(.15,.83,run),curl=smoothstep(.63,1.,u);
  float span=outAt(.26,1.,abs(v));
  float top=(.58+1.12*fold)*(.73+.52*noise+.071*sin(v*19.+t*3.+side))*uSize*span;
  top*=1.+.14*lean*sin(3.14159*run);
  float spill=smoothstep(-.1,.19,t-uBirth-.1*v*v)*span;
  x+=.64*spill;
  float sink=outAt(-.16,.22,t-uBirth-.3*v*v);
  float rise=smoothstep(.01,.66,t)*sink*(1.-.57*spill);
  float lift=sin(1.76*u+.79*curl);
  float y=.103+rise*top*lift*(.18+.82*smoothstep(.08,.72,u));
  float face=1.39*(1.-u)+.45*sin(3.14*u)-.57*fold*curl;
  vec2 p=spun(aim)*vec2(side*(x+bend+face*span+.29*(noise-.5)*u),v*(2.02+.31*uPath));
  return vec3(p.x,y,p.y);
}
`
const incoming=breakers+`
vec3 surface(vec2 q){return barrel(seat.x,2.*q.x-1.,q.y,uT);}
`
const curls=breakers+`
vec3 surface(vec2 q){
  float v=seat.y+(q.x-.5)*seat.z*(1.-.86*q.y);
  vec3 p=barrel(seat.x,v,.69+.26*q.y,uT);
  float curl=smoothstep(.22,1.,q.y)*smoothstep(.26,1.,uT)*outAt(-.1,.19,uT-uBirth);
  float speed=.11+.29*seat.w;
  p.xz+=unitAt((.12+.09*uLayout)*uDirection)*(-seat.x*speed*curl);
  p.y+=speed*(.32-curl*.84)*curl;
  return p;
}
`
const salt=frame+`
vec4 paint(Hit h){
  float x=h.uv.x,y=h.uv.y;
  float n=lattice(vec3(x*3.,y*8.-uT*6.,h.seat.y*9.+uPattern));
  float alpha=smoothstep(.0,.39,y)*outAt(.71,1.,y+.31*(n-.5));
  alpha*=outAt(.13,.5,abs(x-.5))*smoothstep(.04,.77,n);
  return vec4(mix(uBody,uGlow,.36+.58*n),.64*alpha*smoothstep(.14,.66,uT)*outAt(-.09,.21,uT-uBirth));
}
`
const foam=frame+`
vec4 paint(Hit h){
  float x=h.uv.x,y=h.uv.y;
  vec3 p=vec3(x*17.,3.6*y-3.1*uT,h.seat.x+uPattern);
  float grain=strata(p),froth=lattice(p*3.+grain*3.);
  float light=keyed(h.normal),rim=fresnel(h.normal,h.view,2.);
  float lip=smoothstep(.73,1.12,y+.29*(grain-.46)+.25*(froth-.47));
  float thread=bell((grain+.11*froth-.55)*17.)*smoothstep(.14,.81,y);
  float tide=smoothstep(.28,.92,y+.24*(grain-.5));
  vec3 c=mix(uDeep*.42,uBody,.027+.56*tide+.096*light);
  c=mix(c,uGlow*(.51+.43*light),.12*rim+.35*thread+.24*grain*tide);
  c+=mix(uGlow,vec3(1.),.48)*lip*(.21+.76*froth);
  c+=gloss(h.normal,h.view,33.)*.69;
  float v=2.*x-1.;
  float fade=outAt(-.034,.22,uT-uBirth-.18*v*v);
  float thin=smoothstep(.0,.29,y)*outAt(.49,.97,abs(x*2.-1.));
  float cut=outAt(.98,1.19,y-.33*(grain-.4)-.19*(froth-.42));
  return vec4(c,thin*fade*cut*smoothstep(.0,.35,uT)*.93);
}
`

// Capillary jets rise from the collision. Their second, wider front
// follows the pressure of the opening wings a fraction of a beat later.
const sprayCrown=frame+`
vec3 jet(float a,float u,float t,float hit){
  float split=sin(uCount*a+uPattern+.36*sin(3.*a));
  float spur=pow(.5+.5*split,4.)*(.46+.54*abs(cos(3.*a+uPattern)));
  float age=t-mix(uBirth-.1,uHit+.027,hit);
  float leap=grow(age,6.)*outAt(.23,1.26,age);
  float jitter=sin(19.*a+6.*u+uPattern)*.08+.05*cos(31.*a-3.*u);
  float h=(.54+spur*1.36+jitter)*leap*uPath;
  h*=1.-(.51*max(.0,sin(a))+.19*smoothstep(.03,.35,age))*(1.-hit);
  float push=grow(age,2.4)*mix(1.45,3.54,hit);
  push+=.73*grow(age-.075,4.)*(1.-hit);
  float arc=mix(.22,.39,hit)*sin(u*2.7+.2);
  float r=.18+push+leap*(u*(spur*.37+jitter)+arc+.16*sin(a*5.+uPattern));
  vec2 p=unitAt(a+uDirection*.15*u*leap)*r;
  return vec3(p.x,.09+u*h*(1.-.39*hit),p.y);
}
`
const tops=sprayCrown+`
vec3 surface(vec2 q){return jet(turn*q.x,q.y,uT,seat.x);}
`
const spume=frame+`
vec4 paint(Hit h){
  float age=uT-mix(uBirth-.1,uHit+.027,h.seat.x);
  float u=h.uv.y;
  vec3 p=vec3(h.pos.xz*4.3,u*2.6-age*2.3+uPattern);
  float n=strata(p),grain=lattice(4.4*p);
  float lace=smoothstep(.06,.68,n+.24*grain-.5*u);
  float tips=smoothstep(.68,.95,u+.19*grain-.08);
  float rim=fresnel(h.normal,h.view,1.8);
  vec3 c=mix(uBody*.47,uGlow,.075+.19*keyed(h.normal)+.14*rim+.29*tips);
  c+=mix(uGlow,vec3(1.),.64)*(tips*(.21+.8*grain)+gloss(h.normal,h.view,25.));
  float alpha=smoothstep(.0,.27,u)*mix(.11,.88,lace)+tips*.39;
  return vec4(c,alpha*smoothstep(.0,.067,age)*outAt(.43,1.22,age+.24*(.5-n)));
}
`
const whitecaps=breakers+`
vec4 mote(float q){
  float t=q*uDuration,b=.19+seat.y*(uBirth-.14),age=t-b;
  if(age<0.||age>.69)return vec4(0.);
  float side=trait.x>.5?1.:-1.;
  vec3 p=barrel(side,1.6*trait.y-.8,.84+.16*seat.z,b);
  p.xz+=spun((.12+.09*uLayout)*uDirection)*vec2(-side*(1.+3.*trait.z),trait.w*2.-1.)*age;
  p.y+=age*(.28+2.03*seat.w-7.*age);
  float r=(.008+.024*trait.w*trait.w)*smoothstep(.0,.045,age)*outAt(.29,.61,age);
  r*=1.-smoothstep(-.08,.14,t-uBirth)*outAt(.16,.68,length(p.xz));
  return vec4(p,r*smoothstep(.08,.27,p.y));
}
`
const pearls=sprayCrown+`
vec4 mote(float q){
  float hit=step(.42,trait.x),a=seat.y*turn;
  float b=mix(uBirth-.09,uHit+.034,hit)+.43*seat.z;
  float t=q*uDuration,age=t-b;
  if(age<0.||age>1.17)return vec4(0.);
  vec3 p=jet(a,.85+.15*trait.y,b,hit);
  p.xz+=unitAt(a+.39*(trait.z-.5))*grow(age,2.5)*(.17+1.31*trait.w);
  p.y+=age*(.83+2.62*seat.w-6.35*age);
  float r=(.008+.033*trait.w*trait.w)*smoothstep(.0,.041,age)*outAt(.64,1.15,age);
  return vec4(p,r*smoothstep(.082,.25,p.y));
}
`

const basin=frame+`
float pressure(float r,float t){
  float crest=r-3.56*grow(t,2.6);
  return bell(crest*3.1)*smoothstep(.0,.079,t)*outAt(.7,1.95,t);
}
vec3 surface(vec2 q){
  float a=q.x*turn,r=q.y*4.1;
  vec2 p=unitAt(a)*r;
  float y=.091+.017*sin(12.*r-4.9*uT+sin(a*5.)*r*.36);
  y+=.022*cos(6.7*p.x+2.3*uT)*sin(11.*p.y+uPattern);
  y+=.17*pressure(r,uT-uBirth)+.32*pressure(r,uT-uHit-.016);
  // A second, wider wake runs fastest below the two spreading wings.
  y+=.23*pressure(r*(1.+.21*sin(a)*sin(a)),uT-uLaunch);
  return vec3(p.x,y,p.y);
}
`
const shoal=frame+`
vec4 paint(Hit h){
  float r=length(h.pos.xz),beat=uT-uHit;
  vec3 p=vec3(h.pos.xz*1.21,.66*uT+uPattern);
  float n=strata(p),lens=lattice(vec3(h.pos.xz*4.9+3.1*n,-uT));
  float glint=bell((lens-.56)*24.)*smoothstep(.25,.74,n);
  float wake=bell((h.pos.y-.22)*10.);
  float line=bell((r-3.55+.53*(n-.5))*12.);
  float sun=gloss(h.normal,h.view,15.);
  float flash=bell(beat*4.7);
  float focus=bell((h.pos.x+n*.73-.36)*1.31)*smoothstep(-2.,1.,h.pos.z);
  vec3 c=mix(uDeep*.27,uBody,.026+.29*n*n+.41*wake+.071*focus);
  c+=uGlow*(.47*sun+.12*glint+.21*line*n+.047*focus+.22*flash*wake);
  float recede=smoothstep(uReturn+.53,uDuration,uT);
  float bank=outAt(3.17,4.,r+.73*(n-.5)+recede*(2.6+1.94*lens));
  return vec4(c,bank*.86*smoothstep(.0,.53,uT)*outAt(uDuration-.31,uDuration-.035,uT));
}
`
const touch=frame+`
float since(float slot){return uT-uReturn+.089*sin(6.74*slot+uPattern);}
`
const rings=touch+landing+`
vec3 surface(vec2 q){
  float t=since(seat.x),a=q.x*turn,r=q.y*(.025+1.29*grow(t,2.07));
  float y=.097*sin(13.*(q.y-.95))*bell((q.y-.85)*4.)*outAt(.32,1.,t);
  y+=.76*bell((t-.144)*8.1)*bell(r*9.)*uPath;
  vec2 p=unitAt(a)*r;
  return landing(seat.x)+vec3(p.x,y,p.y);
}
`
const rebound=touch+landing+`
vec4 mote(float q){
  float t=since(seat.x)+q*uDuration-uT-.123*trait.x;
  if(t<0.||t>.71)return vec4(0.);
  vec3 p=landing(seat.x);
  p.xz+=unitAt(turn*seat.y)*t*(.35+.73*seat.z);
  p.y+=t*(1.71+2.03*trait.w-6.1*t);
  float r=(.011+.027*trait.y)*smoothstep(.0,.041,t)*smoothstep(.11,.29,p.y);
  return vec4(p,r);
}
`
const reflected=touch+`
vec4 paint(Hit h){
  float age=since(h.seat.x),r=h.uv.y;
  float n=lattice(vec3(5.*h.pos.xz,uT*3.));
  float lip=(bell((r-.91+.049*n)*32.)+.54*bell((r-.58)*28.))*(.21+.91*n);
  float veil=bell((r-.84)*7.)+.64*bell(r*3.5);
  vec3 c=mix(uBody*.55,uGlow,.21+.57*lip);
  c+=.79*gloss(h.normal,h.view,20.)+.42*lip*n;
  float a=smoothstep(.0,.05,age)*outAt(.41,1.08,age+.15*(.5-n));
  return vec4(c,(lip+veil*.43)*a*outAt(uDuration-.25,uDuration-.035,uT));
}
`

export default function morpho(s){
  const pair=copiesOf(2,i=>[[2*i-1,0,0,0],[0,0,0,0]])
  const waves=copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])
  const pool=sheet(s,'Restless cobalt basin',[136,90,54],[70,48,27],basin,shoal,{closed:true,order:1})
  const jaws=sheet(s,'Converging surf',[95,61,35],[35,21,13],incoming,foam,{copies:pair,order:2})
  const lips=copiesOf(s.own.count*8,(i,n)=>[[i%2?1:-1,(i/n-.5)*1.59,s.roll.range(.065,.24),s.roll.next()],[0,0,0,0]])
  const lace=sheet(s,'Fingers of water curling off the lip',[5,3,2],[13,9,5],curls,salt,{copies:lips,flat:true})
  const sprayLine=spray(s,'Spindrift from the inward curl',1260,810,whitecaps)
  const crown=sheet(s,'Collision and receding pressure front',[210,128,78],[24,14,9],tops,spume,
    {copies:waves,closed:true})
  const foamDrops=spray(s,'Crown spray in free fall',1700,811,pearls)
  const contacts=sheet(s,'A splash beneath each returning scale',[46,32,17],[24,16,9],rings,reflected,
    {copies:droplets(s,s.own.count,812),order:4,closed:true})
  const reboundDrops=spray(s,'Drops rebounding from scale impacts',271,813,rebound)
  const {birth,home,hit}=s.record
  return intervals(s,[pool],[jaws,0,birth+.41],[sprayLine,.19,birth+.69],[lace,.14,birth+.21],
    [crown,birth-.1,birth+1.32,hit+.026,hit+1.39],[foamDrops,birth-.09,birth+1.57,hit+.03,hit+1.65],
    [contacts,home-.091],[reboundDrops,home-.09])
}
