import {copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'
import {beads,droplets,intervals,sheet,spray} from './water.js'
import {iceBed} from './frost/ice.js'

export const landing=`
vec3 landing(float slot){
  float a=turn*slot/uCount+uPattern;
  float r=(2.51+.36*cos((2.+uLayout)*a)+.11*sin(slot*8.9))*uSize;
  vec2 p=unitAt(a)*r;
  return vec3(p.x,.39+.16*(1.-sin(a))+.066*cos(4.79*slot),p.y);
}
`

// A folded lance has a central keel, paired facets and a notched edge.
// The tip lags the hinge. Once the outer whorl has thawed its endpoint
// is exactly landing(i), also used by the runoff and returning scales.
const clock=frame+`
float warming(float i,float v){return uT-uHit-.031-.031*cos(4.19*i)-.41*v;}
float nectar(float i){return uT-uReturn+.084*sin(4.21*i+uPattern);}
float wilt(float i){return smoothstep(.16,1.04,nectar(i)+.08*cos(4.3*i));}
`
const flower=clock+landing+`
vec3 petal(float i,float layer,float x,float v){
  vec3 tip=landing(i);
  float blade=length(tip.xz);
  float heat=grow(warming(i,v),3.7);
  float delay=.19*v+.07*sin(8.43*i+uPattern);
  float lift=smoothstep(.17+.16*layer,1.39,uT-delay);
  float age=uT-uBirth-delay-.094*layer;
  // The bud releases its tall centre before the butterfly lifts. The
  // downstroke then flexes each blade from its root out to its point.
  float openBud=smoothstep(-.41,.016,uT-uBirth-.13*delay-.023*layer);
  float fold=mix(smoothstep(-.59,.48,age),1.,openBud);
  float beat=uT-uLaunch-.11*v;
  float bow=openBud*outAt(.27,.96+.51*layer,beat);
  float flex=smoothstep(.0,.13,beat)*outAt(.13,.52,beat);
  float bounce=sin(8.2*max(0.,age))*exp(-max(0.,age)*3.3)*.17;
  float width=min(v*1.95,(1.-v)*2.21);
  width=min(width,.76+.064*sin(13.*v+3.1*layer));
  width*=.64+.087*cos(i*2.4)-.116*layer;
  float jag=abs(fract(8.*v)-.5);
  float rib=abs(x);
  float s=sin(3.141593*v);
  float closedRad=.075+(.66-.19*layer)*s+.24*v+.16*v*cos(2.1*i+layer);
  float openedRad=blade*v*(1.-.254*layer+bounce)+.082*s*(1.-rib);
  float radial=mix(closedRad,openedRad,fold);
  radial+=v*((.085+.15*layer)*bow+.187*flex);
  float outward=.09+(tip.y-.09)*v+s*(.45-.092*layer-.18*heat)+layer*v*.446;
  float spire=.104+v*(1.51+.16*layer+.18*cos(4.08*i+layer))+.16*s;
  float keel=-.11*min(1.,rib*3.)+.137*abs(rib-.39)-.034;
  float y=mix(spire,outward,fold)+s*keel;
  y+=width*(.11*rib-.08*rib*jag)+.13*v*(1.-heat)*fold;
  y+=bounce*v-.27*v*wilt(i);
  y*=1.-v*((.142+.20*layer)*bow+.185*flex);
  float across=x*width*(.68+.46*fold+.27*jag);
  vec2 p=spun((.61*layer*turn/uCount+.11*(1.-v)*v)*uDirection)*tip.xz/blade;
  p=mat2(p,vec2(-p.y,p.x))*vec2(radial,across);
  return vec3(p.x,.045+lift*(y-.045),p.y);
}
`
const blossom=flower+`
vec3 surface(vec2 q){return petal(seat.x,seat.y,2.*q.x-1.,q.y);}
`
const glass=clock+`
vec4 paint(Hit h){
  float i=h.seat.x,v=h.uv.y,x=abs(h.uv.x*2.-1.),layer=h.seat.y;
  float vein=v-.23*x-.043*x*x;
  float cell=fract(vein*8.);
  float fern=ink(cell-.5,.042)*outAt(.45,.99,x);
  float edge=ink(x-1.,.04)+ink(x,.033);
  float barb=ink(fract(12.*(x-.78*cell))-.5,.014)*outAt(.16,.42,abs(cell-.5));
  vec3 p=vec3(6.*x,19.*v,i+uPattern);
  float brittle=strata(p);
  float frost=clamp(.81*fern+.32*barb+.88*edge+.24*brittle,0.,1.);
  float facets=.27*step(.35,x)+.12*step(.81,x)+.17*step(.56,cell);
  float shine=gloss(h.normal,h.view,49.)+.68*fresnel(h.normal,h.view,2.1);
  float light=keyed(h.normal);
  float warm=warming(i,v);
  float flame=bell((warm-.089)*6.8);
  float thaw=grow(warm,3.8)*(.5+.5*bell((v-.85)*3.));
  float rise=bell((nectar(i)-.41*(1.-v))*5.93);
  float glint=bell((h.normal.x+.44)*8.)*smoothstep(.1,.79,v);
  float shadow=mix(.29,1.,smoothstep(.04,.77,v));
  vec3 blue=mix(uDeep*.38,uBody,(.039+.21*v+.07*light+.15*facets)*shadow);
  vec3 amber=mix(vec3(.14,.016,.006),uGlow,.16+.51*frost+.11*light);
  float melt=thaw*(.18+.49*frost)+.62*flame+.31*rise;
  vec3 c=mix(blue,amber,min(1.,melt))*(1.-.09*layer);
  c+=mix(uBody,uGlow,thaw)*(.38*frost+.51*shine+.24*glint)*shadow;
  c+=uGlow*(rise+flame)*(.11+.42*frost);
  float age=uT-.14*layer;
  float growth=smoothstep(.0,.44,age-.69*v+.17*(brittle-.5));
  float split=outAt(.03,.37,wilt(i)*1.57-(.76*v+.46*brittle+.1));
  return vec4(c,(.76+.22*frost)*growth*split*outAt(uDuration-.27,uDuration-.037,uT));
}
`

// Melt tracks the midrib before overcoming surface tension. A second,
// smaller bead falls from the same point after the first has left.
const melt=flower+`
void pose(inout vec3 p,inout vec3 n){
  float i=seat.x;
  float age=warming(i,1.)-.67*seat.y;
  float t=max(0.,age-.71);
  float k=smoothstep(-.31,.51,age);
  vec3 stem=petal(i,0.,0.,.51+.49*k);
  float r=(.112-.031*seat.y)*smoothstep(-.27,.41,age)*outAt(.24,.43,t);
  stem.y-=t*t*5.2+.034*k;
  stem.xz+=normalize(stem.xz)*.34*t;
  float stretch=1.+.51*bell((age-.69)*14.)+.93*t;
  p=stem+p*r*vec3(1.,stretch,1.)*smoothstep(.043,.165,stem.y);
  n.y/=stretch;
}
`
const falling=clock+landing+`
float touch(float i){
  float start=warming(i,1.)-.71-sqrt(max(.0,(landing(i).y-.108)/5.2));
  return start-.67*step(.67,start);
}
vec2 puddle(float i){
  vec3 stop=landing(i);
  return stop.xz+.34*normalize(stop.xz)*sqrt(max(.0,(stop.y-.108)/5.2));
}
`
const thawed=falling+`
vec3 surface(vec2 q){
  float t=touch(seat.x),r=.033+.62*q.y*grow(t,3.9);
  vec2 p=puddle(seat.x)+unitAt(turn*q.x)*r;
  return vec3(p.x,.084+.026*sin(14.*q.y),p.y);
}
`
const hollow=falling+`
vec4 paint(Hit h){
  float r=h.uv.y;
  float wave=touch(h.seat.x);
  float froth=bell((r-.91)*28.)+.61*bell((r-.56)*21.);
  float light=gloss(h.normal,h.view,25.);
  vec3 c=mix(uDeep*.41,uGlow,.08+.29*froth)+uBody*(.19*light+.23*froth);
  return vec4(c,(.21+.53*froth)*smoothstep(.0,.08,wave)*outAt(.34,.67,wave));
}
`
const recoil=falling+`
vec4 mote(float q){
  float t=touch(seat.x)+q*uDuration-uT-.019*seat.y;
  if(t<.0||t>.49)return vec4(.0);
  vec2 p=puddle(seat.x)+unitAt(turn*seat.z)*t*(.33+.85*trait.x);
  float y=.079+t*(.88+1.56*seat.w-6.1*t);
  float r=(.011+.023*trait.z)*smoothstep(.0,.049,t)*smoothstep(.08,.14,y);
  return vec4(p.x,y,p.y,r);
}
`
const veins=flower+`
vec4 mote(float q){
  float i=seat.x,v=seat.y;
  float second=step(.51,trait.y);
  float t=q*uDuration-mix(uHit+.41*v,uReturn+.33*(1.-v),second)-.18*trait.w;
  if(t<0.||t>.71)return vec4(0.);
  vec3 p=petal(i,0.,2.*seat.z-1.,v);
  p.y+=t*(.39+1.26*seat.w)-t*t;
  p.xz+=normalize(p.xz)*t*trait.z*.48;
  return vec4(p,(.007+.024*trait.x)*smoothstep(.0,.055,t)*outAt(.25,.68,t));
}
`

export default function frost(s){
  const {own,record:{hit,home}}=s
  const leaves=copiesOf(3*own.count,i=>[[i%own.count,Math.floor(i/own.count),0,0],[0,0,0,0]])
  const drops=copiesOf(2*own.count,i=>[[i%own.count,Math.floor(i/own.count),0,0],[0,0,0,0]])
  const corolla=sheet(s,'Three whorls of faceted frost',[22,14,9],[39,24,16],blossom,glass,{copies:leaves,order:3})
  corolla.material.depthWrite=true
  const drips=beads(s,'Melt following the keel of each petal',drops,melt)
  const ripples=sheet(s,'Thaw under the tips',[33,24,15],[15,11,6],thawed,hollow,
    {copies:droplets(s,own.count,830),closed:true,order:2})
  const beadsOut=spray(s,'Runoff rebounding from the split ice',219,834,recoil)
  const flecks=spray(s,'Hoarfrost swept from the hot veins',924,831,veins)
  return intervals(s,...iceBed(s),[corolla],[drips,hit-.01,hit+2.31],[ripples,hit+1.19,hit+2.98],
    [beadsOut,hit+1.19,hit+2.72],[flecks,hit,hit+1.31,home])
}
