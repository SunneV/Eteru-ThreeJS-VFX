import {AdditiveBlending,SphereGeometry} from 'three'
import {bodies,copiesOf,mark,surface} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'
import {dust} from './dust.js'

// A blade turns around its outer rivet. Closing the aperture covers the
// centre with overlapping bronze sectors, opening it exposes their tips.
export const landing=`
vec2 sector(float slot,float v,float w,float open,float spread){
  float stepAngle=turn/uCount;
  float sweep=(.54+.12*uLayout)*v*uDirection;
  vec2 p=unitAt(sweep+w*stepAngle*.55)*(1.08-1.06*v);
  vec2 pivot=vec2(1.08,0.);
  float hinge=uDirection*((1.43+1.21*spread)*open);
  p=pivot+spun(hinge)*(p-pivot);
  float a=slot*stepAngle+uPattern+uDirection*(.54*open+.24*spread);
  return spun(a)*p*(1.+.32*spread);
}
vec3 landing(float slot){
  vec2 p=sector(slot,.74,0.,1.,1.);
  return vec3(p.x,.487,p.y);
}
`

const hinge=frame+landing+`
float shutterShade(float t){
  return 1.-.81*smoothstep(-.17,.13,t-uBirth)*outAt(.51,.91,t-uBirth);
}
float lift(float t){
  return smoothstep(.16,1.32,t-uBirth);
}
// The last scales arrive at return + 90 ms. Their bronze sockets then
// sweep back with the vanes and the centre darkens under the closed tips.
float shut(float t){return smoothstep(uReturn+.091,uReturn+.63,t);}
float openIris(float t){
  float age=t-uBirth,lag=t-uLaunch;
  float catchUp=.17*smoothstep(.19,1.08,t)*outAt(1.13,1.55,t);
  float rise=catchUp+smoothstep(-.47,.24,age)+.12*sin(age*12.)*grow(age,24.)*exp(-max(0.,age)*6.);
  rise+=.083*smoothstep(.0,.13,lag)*outAt(.13,.62,lag);
  return rise*(1.-shut(t));
}
float kick(float t,float slot){
  float lag=t-uHit-.077*(1.+sin(slot+uPattern));
  return grow(lag,24.)*sin(8.7*lag+.71)*exp(-max(.0,lag)*2.18);
}
vec3 hingeFrame(vec3 p,float t){
  float spread=lift(t);
  p.xz=spun(uDirection*.76*outAt(.13,uBirth+.25,t))*p.xz;
  p.yz=spun(1.17*(1.-spread))*p.yz;
  p.y+=mix(uOrigin,.18,spread)+.76*sin(3.14159*spread);
  // Lift the opening tips clear of the ground, then park the iris behind
  // the downstroke. It can slide back once the vanes are horizontal.
  float age=t-uBirth;
  p.y+=.36*smoothstep(-.4,.085,age)*outAt(.17,.61,age);
  p.z-=2.96*smoothstep(-.27,.75,age)*outAt(1.43,2.33,age);
  return p;
}
vec3 vane(float t,float slot,float v,float w){
  float spread=lift(t),jolt=kick(t,slot);
  float swing=openIris(t)+.163*jolt;
  vec2 p=sector(slot,v,w,swing,spread);
  float shaft=bell(w*5.);
  float ridge=.053*shaft+.041*w*uDirection+.022*sin(3.14*v);
  float rise=.047+.21*spread*v+.067*v*v+ridge;
  rise+=.83*jolt*v+.047*spread*v*sin(5.*t+slot)*outAt(uShed,uReturn,t);
  return hingeFrame(vec3(p.x,rise,p.y),t);
}
float loss(float t,float v,float grain){
  float clock=t-uDuration+.456-.107*v-.121*grain;
  return smoothstep(.0,.14,clock);
}
`
const leaves=hinge+`
vec3 surface(vec2 q){
  return vane(uT,seat.x,q.x,q.y*2.-1.);
}
`
const bronze=hinge+`
vec4 paint(Hit h){
  float v=h.uv.x,w=h.uv.y*2.-1.,slot=h.seat.x;
  vec3 p=vec3(v*2.,w,slot+uPattern);
  float grain=strata(p*6.4),line=lattice(p*vec3(19.,72.,1.));
  float plume=sin(55.*(v-.16*abs(w)+w*w*.043)+2.*grain);
  float bevel=ink(abs(w)-.91,.039)+ink(w,.031);
  float reveal=smoothstep(.03,.61,uT-.21*v-.2*grain);
  float cut=loss(uT,v,grain);
  if(reveal<.032||cut>.92||h.pos.y<.02)discard;
  float arc=bell((v-.78)*7.);
  float hot=bell((uT-uReturn-.26*(.74-v))*7.)+.64*bell((uT-uReturn-.66)*12.)*v;
  float flash=bell((uT-uHit-.22*v)*5.)+.76*bell((uT-uBirth+.11)*4.1);
  float view=fresnel(h.normal,h.view,2.1);
  float age=smoothstep(.0,.52,uT);
  vec3 alloy=mix(vec3(.009,.058,.094),uBody,smoothstep(.38,.76,grain));
  float edge=smoothstep(.21,.91,abs(w));
  vec3 c=alloy*(.11+.53*keyed(h.normal)+.16*line+.14*plume);
  c*=1.-edge*.58;
  c+=mix(uBody,uGlow,.52)*(gloss(h.normal,h.view,11.)+.31*view);
  c+=uGlow*(bevel*.28+.032*plume+.052)*(.62+flash+.78*hot);
  c+=uBody*(hot*(.31+arc)+.61*flash+cut*1.21)*uPower;
  return vec4(c*age*shutterShade(uT),1.);
}
`
const barrel=hinge+`
vec3 surface(vec2 q){
  float b=q.y*turn;
  float radius=1.09+.104*cos(b)+.011*sin(5.*b);
  float a=q.x*turn+.54*uDirection*openIris(uT);
  vec2 p=unitAt(a)*radius*(1.+.32*lift(uT));
  return hingeFrame(vec3(p.x,-.012+.096*sin(b),p.y),uT);
}
`
const knurl=hinge+`
vec4 paint(Hit h){
  float a=h.uv.x*turn,k=h.uv.y;
  float noise=lattice(vec3(unitAt(a)*23.,k*9.));
  float grooves=bell(3.42*sin(a*uCount*4.+k*8.));
  float mount=bell(2.84*sin(a*.5*uCount));
  float cut=loss(uT,.21,noise);
  if(cut>.67||uT<.085+.43*noise)discard;
  vec3 c=mix(uDeep,uBody,.31+.47*noise)*(.22+.92*keyed(h.normal));
  c+=uGlow*(.72*gloss(h.normal,h.view,18.)+.31*grooves+.52*mount);
  return vec4((c+uBody*(.54*cut+.32*bell((uT-uBirth)*5.)))*shutterShade(uT),1.);
}
`

// Project the actual hinged leaves from the flash at thorax height. The
// shadow travels with the swinging plate, even when looking from the side.
const shadow=hinge+`
vec3 surface(vec2 q){
  if(uT<uBirth+1.57)return vec3(0.);
  vec3 p=vane(uT,seat.x,q.x,q.y*2.-1.);
  float k=uHeight/max(.68,uHeight-p.y);
  return vec3(k*p.x,.039,k*p.z);
}
`
const umbra=hinge+`
vec4 paint(Hit h){
  float v=h.uv.x,g=strata(h.pos*4.);
  float cover=outAt(.42,.99,abs(2.*h.uv.y-1.))*outAt(3.21,4.36,length(h.pos.xz));
  cover*=smoothstep(1.57,2.,uT-uBirth)*(1.-loss(uT,v,g));
  return vec4(uDeep*.13,cover*(.36+.48*bell((uT-uHit-.18)*2.))*(.84+.16*g));
}
`
const reflected=frame+`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.9,uPattern));
  float impact=bell((r-4.1*grow(uT-uHit,4.6)+.36*n)*3.1)*outAt(.35,.91,uT-uHit)*step(uHit,uT);
  float veil=bell(r*.87)*outAt(.27,1.92,uT-uBirth);
  float halo=bell((r-2.31)*.72)*smoothstep(.77,1.8,uT-uBirth);
  float lamp=.23+bell((uT-uHit-.19)*2.3)+.58*bell((uT-uReturn)*4.);
  vec3 c=mix(uDeep,uBody,n)*(.39*veil+.74*halo*lamp)+uGlow*.49*impact;
  float life=smoothstep(.0,.57,uT)*outAt(uDuration-.96,uDuration-.08,uT);
  float coverage=clamp(.24*veil+.74*halo*lamp+.49*impact,.0,1.);
  return vec4(c/max(.01,coverage),coverage*life*outAt(3.01,4.43,r));
}
`
const pin=hinge+`
void pose(inout vec3 p,inout vec3 n){
  float radius=seat.y<.1?.087:.132;
  vec3 q=vane(uT,seat.x,seat.y,.0);
  // The receiving amber eye stays attached to the closing blade.
  p.y*=.71;
  mat2 tilt=spun(1.17*(1.-lift(uT)));
  p.yz=tilt*p.yz;n.yz=tilt*n.yz;
  p=q+p*radius;
}
`
const amber=hinge+`
vec4 paint(Hit h){
  if(uT<.16+.19*h.seat.y||loss(uT,h.seat.y,.59)>.57||h.pos.y<.019)discard;
  float lit=bell((uT-uReturn)*5.1)+.52*bell((uT-uHit-.18)*3.8);
  float rim=fresnel(h.normal,h.view,.83);
  vec3 c=mix(uDeep,uBody,.28+keyed(h.normal)*.51)+uGlow*gloss(h.normal,h.view,31.);
  return vec4(c+mix(uBody,uGlow,rim)*(.26+lit*1.63)*uPower,1.);
}
`
const patina=hinge+`
vec4 mote(float q){
  float t=q*uDuration;
  float start=seat.y<.31?(seat.y<.21?uBirth:uLaunch):(seat.y<.74?uHit:uReturn);
  float age=t-start-.24*seat.w;
  if(age<0.||age>1.65)return vec4(0.);
  vec3 p=vane(start+.24*seat.w,seat.x,seat.z,2.*trait.z-1.);
  if(start<uHit)p+=vec3(.29*p.x,.2*(p.y-uOrigin),-.57)*smoothstep(.0,.39,age);
  p.xz+=grow(age,2.81)*unitAt(trait.x*turn)*(.19+trait.y*.97);
  p.y+=age*(1.1+2.49*trait.w-4.41*age);
  if(p.y<.03)p.y=.03+abs(sin(p.y*1.92))*.32*exp(p.y);
  float live=outAt(.29,1.61,age)*outAt(uDuration-.41,uDuration-.07,t);
  return vec4(p,(.009+.019*trait.w)*live);
}
`

const lens=hinge+`
vec3 surface(vec2 q){
  float v=q.y;
  vec2 p=unitAt(q.x*turn)*v*.953;
  return hingeFrame(vec3(p.x,-.012-.21*v*v,p.y),uT);
}
`
const catseye=hinge+`
vec4 paint(Hit h){
  float v=h.uv.y,a=h.uv.x*turn;
  float n=strata(vec3(unitAt(a)*24.,v*4.76));
  float iris=bell((v-.67)*4.)*n;
  float life=smoothstep(.0,.51,uT)-smoothstep(-.12,.28,uT-uBirth);
  life+=smoothstep(uReturn-.64,uReturn-.06,uT)*(1.-shut(uT));
  if(life<=.0)discard;
  float glass=gloss(h.normal,h.view,43.)+.39*fresnel(h.normal,h.view,.63);
  vec3 c=mix(uDeep*.31,uBody,iris*.42)+uGlow*glass*.51;
  float flare=bell((uT-uBirth+.045)*5.)+.72*bell((uT-uReturn-.16)*5.);
  return vec4(c+mix(uBody,uGlow,n)*flare*(.046+.31*iris),life);
}
`

export default function build(s){
  const {group,detail,own,uniforms}=s,n=own.count,base={detail,uniforms}
  const copies=copiesOf(n,i=>[[i,0,0,0],[0,0,0,0]])
  surface(group,{...base,name:'Overlapping bronze vanes',columns:detail.pick(74,49,22),rows:detail.pick(34,18,8),
    copies,shape:leaves,paint:bronze})
  surface(group,{...base,name:'Knurled iris barrel',columns:detail.pick(156,94,46),rows:detail.pick(25,14,7),
    shape:barrel,paint:knurl,closed:true})
  bodies(group,{...base,name:'Bronze pivots and amber eyes',geometry:new SphereGeometry(1,detail.pick(18,12,8),detail.pick(14,9,6)),
    copies:copiesOf(2*n,i=>[[i%n,i<n?.02:.74,0,0],[0,0,0,0]]),pose:pin,paint:amber})
  surface(group,{...base,name:'Smoked glass behind the iris',shape:lens,paint:catseye,transparent:true,
    columns:detail.pick(109,68,31),rows:detail.pick(22,16,6),closed:true})
  mark(group,{...base,name:'Reflected eyeshine',radius:4.54,paint:reflected,blending:AdditiveBlending})
  surface(group,{...base,name:'Blade shadows',copies,columns:detail.pick(48,27,15),rows:detail.pick(15,9,4),
    shape:shadow,paint:umbra,transparent:true,flat:true,order:2})
  dust(s,'Shaken bronze filings',943,2610,patina,{stretch:3.1})
}
