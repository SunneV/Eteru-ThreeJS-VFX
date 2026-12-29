import {mark} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'
import {beads,droplets,intervals,sheet,spray} from './water.js'

export const landing=`
vec3 landing(float slot){
  float a=turn*slot/uCount+uPattern;
  float r=2.52+.37*sin((2.+uLayout)*a)+.24*cos(9.43*slot+uPattern);
  vec2 p=unitAt(a)*r*vec2(uSize,.84+.06*uPath);
  return vec3(p.x,.083,p.y);
}
`

// A train of heavy, oblique drops feeds one lens. The same schedule
// controls the oscillation of its skin and the arc of a detached bead.
const angles=frame+`
float axis(float slot){return slot*2.39996*uDirection+uPattern;}
`
const lens=angles+`
float strike(float slot){return .37+slot*(uBirth-.55)/(uCount-1.);}
float fill(float t){return .153+.619*smoothstep(.22,uBirth-.05,t);}
vec3 influx(float slot,float t){
  float contact=strike(slot),left=max(0.,contact-t);
  float angle=axis(slot);
  float height=fill(contact);
  vec2 p=unitAt(angle+.28*uDirection*left)*(.46*height+(1.6+.79*sin(angle))*left);
  float y=uOrigin+height*.7+left*(3.74+3.45*left)*uPath;
  return vec3(p.x,y,p.y);
}
`
const rain=lens+`
void pose(inout vec3 p,inout vec3 n){
  float left=strike(seat.x)-uT;
  if(left<-.09||left>.81){p=vec3(0.);return;}
  float r=(.128+.124*seat.y)*smoothstep(-.09,.04,left)*outAt(.4,.8,left)*smoothstep(0.,.16,uT);
  float stretch=.72+.98*smoothstep(.0,.32,left)-.12*bell(left*18.);
  p.xz*=1.24/sqrt(stretch);
  p.y*=stretch;
  p.xz*=1.-.12*n.y;
  n.y/=stretch;
  p=influx(seat.x,uT)+p*r;
}
`
// The hole travels down the near side first. Its rim and opacity use
// the same arrival time so a strip cannot linger over the rising thorax.
const drain=`
float opening(vec2 uv){
  float nearSide=smoothstep(-.4,.8,sin(uv.x*turn));
  return .44*(1.-uv.y)-.046-.12*sin(uv.y*3.14159)*nearSide;
}
`
const skin=lens+drain+`
vec3 surface(vec2 q){
  float a=q.x*turn,b=(q.y-.5)*3.14159;
  float t=uT-uBirth;
  vec3 d=vec3(cos(b)*cos(a),sin(b),cos(b)*sin(a));
  float beat=(uT-.37)*(uCount-1.)/(uBirth-.55);
  float wave=smoothstep(.22,.52,uT)*outAt(-.18,.018,t);
  float shiver=sin(beat*turn)*wave;
  float flare=.074*bell((d.y-.83)*5.)*shiver;
  float next=clamp(floor(beat+.5),0.,uCount-1.);
  vec3 feed=normalize(influx(next,uT)-vec3(.0,uOrigin,.0));
  float neck=bell((1.-dot(feed,d))*8.6);
  float bridge=outAt(.0,.49,abs(beat-next))*neck*wave;
  float n=lattice(vec3(d*2.1+vec3(uPattern,-2.62*uT,.0)));
  float tear=grow(t-opening(q)+.038*(n-.5),4.7);
  float width=fill(uT)+flare+.093*(n-.41)+.18*bridge+.12*bell((t-.05)*8.);
  vec3 p=d*width;
  p.xz*=1.-.068*shiver;
  p.y*=1.+.117*shiver;
  p.xz+=unitAt(a)*tear*(.91+.46*n);
  p.y+=uOrigin+tear*(.18+.16*sin(4.*a+uPattern))-3.4*tear*tear;
  return p;
}
`
const mirror=frame+drain+`
vec4 paint(Hit h){
  float t=uT-uBirth;
  vec3 r=reflect(-h.view,h.normal);
  float rim=fresnel(h.normal,h.view,2.4);
  vec3 p=vec3(h.pos.xz*1.58,h.pos.y*2.67-uT);
  float film=strata(p+uPattern);
  float waterline=bell((r.y+.28+.43*(film-.5))*6.);
  float window=bell((r.x+.66)*6.)*smoothstep(.23,.77,r.y);
  float disc=bell((h.normal.y+.44+.13*sin(h.normal.x*7.+uT*2.))*14.);
  float honey=bell((h.normal.y+.61)*6.)*smoothstep(-.63,.65,h.normal.x);
  float sparkle=gloss(h.normal,h.view,126.)*(h.side>0.?.14:1.);
  vec3 c=mix(uDeep*.23,uBody,.032+.22*keyed(h.normal)+.12*film);
  c+=mix(uBody,uGlow,.33)*(rim*1.31+waterline*.34+window+.32*disc);
  c+=uGlow*(honey*.78+rim*.18)+vec3(2.1)*sparkle;
  c+=uGlow*.21*bell((r.y-.53+.22*sin(5.*r.x+2.7*film))*12.)*film;
  float start=smoothstep(.28,.49,uT);
  float rip=outAt(-.03,.185,t-opening(h.uv)+.13*(film-.5));
  float alpha=mix(.22,.96,clamp(.17+rim+window+honey+.6*sparkle,.0,1.));
  return vec4(c,start*rip*smoothstep(.0,.11,h.pos.y)*alpha);
}
`
const resonance=angles+landing+`
float first(float i){return .38+.89*(.5+.5*cos(i*3.1+uPattern));}
float transit(float i){return .81+.17*sin(axis(i)+uLayout);}
float arrived(float i){return uT-uHit-transit(i)-.03;}
float returning(float i){return uT-uReturn+.082*sin(5.58*i+uPattern);}
float waterAge(float i){
  return max(0.,uT-first(i)-2.36*clamp(floor((uT-first(i))/2.36),0.,1.));
}
float wave(float r,float t){
  float front=r-grow(t,2.54);
  return bell(front*7.)*sin(front*21.)*smoothstep(.0,.1,t)*outAt(.65,1.49,t);
}
`
const basins=resonance+`
vec3 surface(vec2 q){
  float a=q.x*turn,r=q.y;
  float i=seat.x;
  vec2 p=unitAt(a)*r*(.59+.42*seat.y+.13*cos(3.*a+9.*seat.z)+.061*cos(7.*a+uPattern));
  p=spun(seat.w*turn)*p*vec2(.86+.32*seat.z,.81+.25*seat.w);
  float splash=wave(r,waterAge(i))+.87*wave(r,arrived(i))+wave(r,returning(i));
  float y=.077*splash+.014*cos(21.*r+2.*uT+seat.w)*r;
  return landing(i)+vec3(p.x,y,p.y);
}
`
const wet=resonance+`
vec4 paint(Hit h){
  float i=h.seat.x,r=h.uv.y;
  float wetting=smoothstep(-.017,.38,uT-first(i));
  float n=lattice(vec3(h.pos.xz*4.3,uT*.7));
  float ring=abs(wave(r,waterAge(i)))+abs(wave(r,arrived(i)))+abs(wave(r,returning(i)));
  float gleam=bell((r-.911+.076*(n-.5))*36.);
  float light=gloss(h.normal,h.view,27.);
  float lace=lattice(vec3(h.pos.xz*11.+n,uT*1.1));
  float lens=bell((lace-.62)*21.)*smoothstep(.21,.62,n);
  float ignite=bell((returning(i)-.19)*4.3);
  vec3 c=mix(uDeep*.31,uBody,.029+.26*n*n+.19*ring);
  c+=mix(uBody,uGlow,.41+.32*ignite)*(gleam*(.17+.52*n)+.54*ring+.69*light+.19*ignite+.085*lens);
  float boil=smoothstep(uReturn+.38,uDuration-.03,uT);
  float edge=r+.1*(n-.47)+boil*(.14+1.67*n);
  return vec4(c,outAt(.84,1.,edge+.77*(1.-wetting))*wetting*outAt(uDuration-.28,uDuration-.04,uT));
}
`

const flight=resonance+`
vec3 casting(float i,float k){
  vec3 target=landing(i),source=vec3(.0,uHeight,.0);
  vec3 p=mix(source,target,k);
  p.xz+=spun(1.5708)*target.xz*(k*(1.-k))*.68*uDirection;
  // Near drops fall clear as the transparent hindwings beat a second time.
  float front=smoothstep(-.49,1.04,target.z);
  p.y+=k*(1.-k)*(4.84+.82*sin(i+uPattern)-3.36*front);
  p.x+=k*(1.-k)*front*(target.x<0.?-1.31:1.31);
  return p;
}
`
const thrown=flight+`
void pose(inout vec3 p,inout vec3 n){
  float i=seat.x,progress=(uT-uHit-.03)/transit(i);
  if(progress<0.||progress>1.08){p=vec3(0.);return;}
  float k=clamp(progress,0.,1.);
  float size=(.083+.066*seat.y)*smoothstep(.0,.11,k)*outAt(.969,1.08,progress);
  vec3 stretch=vec3(1.,.89+.65*k*k,1.);
  p=casting(i,k)+p*size*stretch;
  n/=stretch;
}
`
const shatter=flight+`
vec4 mote(float q){
  float t=q*uDuration;
  float radius=.007+.033*trait.w*trait.w;
  if(trait.x<.61){
    float a=turn*seat.y;
    float b=.37+seat.z*1.18;
    float age=t-uBirth-.162*seat.z;
    if(age<.0||age>1.17)return vec4(.0);
    vec2 d=unitAt(a+.23*uDirection*age);
    vec2 xz=d*(.87*sin(b)+grow(age,2.8)*(.74+1.57*seat.w));
    // The front lip drains first while spray rises along the flanks.
    float lip=smoothstep(-.49,.79,d.y)*grow(age,7.);
    float flank=abs(d.x);
    float y=uOrigin+.87*cos(b)+age*(trait.y*(.74+1.36*flank)-5.67*age)-.79*lip;
    float size=radius*(.54+.43*flank)*(1.-.53*lip)*smoothstep(.0,.052,age)*smoothstep(.03,.24,y);
    return vec4(xz.x,y,xz.y,size);
  }
  float i=seat.x;
  float k=(t-uHit-.03-.146*seat.w)/transit(i);
  if(k<.0||k>1.)return vec4(.0);
  vec3 p=casting(i,k);
  p.xz+=unitAt(turn*seat.y)*sin(k*3.14159)*.29*trait.z;
  p.y+=k*(1.-k)*(.62*seat.z-.24);
  return vec4(p,radius*(.73-.22*smoothstep(.03,1.,p.z))*smoothstep(.0,.21,k)*outAt(.86,1.,k));
}
`
const showers=resonance+`
vec4 mote(float q){
  float t=q*uDuration,i=seat.x,fall=t-first(i)-2.36*step(.5,trait.x);
  if(fall<-.79||fall>.51)return vec4(0.);
  vec3 p=landing(i);
  float age=fall+.43*(.5-seat.y);
  if(age<0.){
    p.y-=age*(6.71+seat.z);
    p.xz+=vec2(-.61*uDirection,.21)*age+unitAt(6.28*trait.z)*seat.w*.47;
  }else{
    p.xz+=unitAt(6.28*trait.z)*(.47*seat.w+age*.88);
    p.y+=age*(1.9*trait.y-6.*age);
  }
  float r=(.005+.013*trait.w)*smoothstep(.0,.25,t)*outAt(3.43,4.52,p.y);
  return vec4(p,r*smoothstep(.035,.12,p.y));
}
`
const splash=resonance+`
vec3 crown(float a,float u,float age){
  float phase=seat.x*4.29+uPattern;
  float edge=pow(.5+.5*cos((5.+uLayout+mod(seat.x,3.))*a+phase+.36*sin(4.*a)),3.);
  float skew=.54+.29*seat.w+.27*cos(a+phase);
  float leap=grow(age,16.)*outAt(.12,.67,age);
  float r=.054+grow(age,3.8)*.39+.13*u*u*leap*(.47+edge);
  float y=u*leap*(.14+.45*edge)*uPath*skew;
  vec2 p=unitAt(a)*r+unitAt(phase)*y*.53;
  return vec3(p.x,y,p.y);
}
vec3 surface(vec2 q){
  float i=seat.x,t=seat.y<.5?arrived(i):returning(i);
  return landing(i)+crown(turn*q.x,q.y,t);
}
`
const froth=resonance+`
vec4 paint(Hit h){
  float i=h.seat.x,t=h.seat.y<.5?arrived(i):returning(i);
  float rim=fresnel(h.normal,h.view,2.);
  float noise=lattice(vec3(h.pos.xz*15.,h.pos.y*8.-uT*6.));
  float edge=smoothstep(.64,.99,h.uv.y+.21*(noise-.5));
  vec3 c=mix(uBody*.52,uGlow,.14+.39*edge+.24*rim)+gloss(h.normal,h.view,37.);
  float alpha=(.23+.46*edge+.24*noise)*smoothstep(.0,.07,t)*outAt(.28,.65,t+.21*(noise-.57));
  return vec4(c,alpha);
}
`
const shadow=frame+`
vec4 mark(vec2 p,float r,float a){
  float n=lattice(vec3(p*2.,uPattern+.67*uT));
  float ring=bell((r-1.64*grow(uT-uBirth,3.1))*15.)*outAt(.21,.89,uT-uBirth);
  float beat=uT-uLaunch;
  ring+=bell((r-1.73*grow(beat,4.2))*13.)*smoothstep(.0,.07,beat)*outAt(.23,.68,beat);
  vec3 c=mix(uDeep*.29,uBody,.11+.14*n)+uGlow*(.53*ring+.23*bell(r*2.6));
  return vec4(c,outAt(.5,1.92,r)*smoothstep(.19,.62,uT)*outAt(.73,1.41,uT-uBirth));
}
`

export default function glasswing(s){
  const {group,detail,uniforms,own,record:{birth,hit,home}}=s
  const sites=droplets(s,own.count,820)
  const pool=mark(group,{name:'Reflected water lens',radius:2,detail,uniforms,paint:shadow})
  const globe=sheet(s,'Quivering water lens',[98,64,34],[58,39,23],skin,mirror,{closed:true})
  const drops=beads(s,'Heavy drops feeding the lens',sites,rain)
  const ponds=sheet(s,'Rain catching in hollows',[53,32,19],[27,17,10],basins,wet,{copies:sites,closed:true,order:1})
  const drizzle=spray(s,'Rain and its recoil',273,821,showers,4.9)
  const scatter=beads(s,'Globes cast by the power stroke',sites,thrown)
  const burst=spray(s,'Fine mist from the torn lens and the scattered beads',719,823,shatter)
  const events=droplets(s,own.count*2,822)
  for(let i=0;i<events.count;i++)events.seat[0][i*4+1]=i<own.count?0:1
  const caps=sheet(s,'Water cups catching the beads',[44,32,21],[9,6,4],splash,froth,{copies:events,closed:true})
  return intervals(s,[pool,.19,birth+1.41],[globe,.28,birth+.78],[drops,0,birth],[ponds,.35],[drizzle,0,4.15],
    [burst,birth,birth+1.42,hit+.03,hit+1.23],[scatter,hit+.03,hit+1.18],[caps,hit+.63,hit+1.79,home-.09,home+.87])
}
