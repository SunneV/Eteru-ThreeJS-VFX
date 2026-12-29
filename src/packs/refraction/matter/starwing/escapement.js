import {mark} from '../../../../core/formKit/parts.js'
import {frame} from '../scene.js'

export const colors=frame+`
// Stops are in linear light. The recipe controls the two cool bands and
// the warm highlight, with ruby and violet between them.
vec3 spectral(float x){
  float t=fract(x)*5.;
  vec3 pink=vec3(1.,.04,.36),mint=mix(uBody,vec3(.09,.95,.32),.58);
  vec3 amber=mix(vec3(1.,.21,.016),uGlow,.27);
  if(t<1.)return mix(pink,uDeep,t);
  if(t<2.)return mix(uDeep,uBody,t-1.);
  if(t<3.)return mix(uBody,mint,t-2.);
  if(t<4.)return mix(mint,amber,t-3.);
  return mix(amber,pink,t-4.);
}
`

const first=7.54,interval=.116,angle=Math.PI/6

// Slot numbers are fixed on the metal face. Only the hand moves. The
// order of impact runs against the hand's original sense of rotation.
export function train({direction,layout,count}){
  const stop=direction>0?11-layout:6+layout
  return Array.from({length:12},(_,i)=>{
    const slot=(stop-direction*(i+1)+12)%12
    const a=angle*(slot+.5),side=Math.cos(a)<0?-1:1,lower=+(Math.sin(a)>0)
    const j=Math.floor(Math.abs(Math.asin(Math.sin(a)))/angle)
    const station=(lower?[.26,.49,.71]:[.79,.53,.31])[j]
    return {slot,a,side,lower,station:j,rib:Math.round(station*count),at:first+i*interval}
  })
}

export const hours=`
uniform float uNeedle,uStop;
const float tooth=turn/12.;
float landAt(float slot){
  float order=mod((uStop-slot)*uDirection+11.,12.);
  return ${first}+${interval}*order;
}
float widthOfDial(){return 3.09*uSize;}
vec2 atHour(float slot){return unitAt((slot+.5)*tooth);}
vec3 jewel(float slot){
  vec2 p=atHour(slot)*widthOfDial()*.87;
  return vec3(p.x,.107,p.y);
}
float releaseTime(float s,float k){return uHit+.873+.12*k+.38*s;}
float ribAt(float s,float v){return v*uCount+.44*sin(3.14159*s)*(1.-2.*v);}
float veinAt(float s,float rib){
  float bend=.44*sin(3.14159*s);
  return (rib-bend)/(uCount-2.*bend);
}
float fadeAt(float grain,float slot){return uDuration-.47+.17*grain+.073*sin(slot*tooth);}
`

const dial=colors+hours+`
vec4 mark(vec2 p,float r,float a){
  float u=r/widthOfDial();
  if(u>1.19&&(uT<uHit||uT>uHit+.91))return vec4(0.);
  float age=uT-uHit;
  float slot=mod(floor(a/tooth),12.),v=fract(a/tooth)-.5;
  float n=strata(vec3(p*2.7,uPattern));
  float rise=smoothstep(.03,1.3,uT-.44*u);
  float glare=bell((age-.12)*5.7);
  float dusk=.43+.57*outAt(3.31,4.37,uT)+.57*smoothstep(6.76,7.53,uT);
  float vanish=uT-(uDuration-.258+.081*n+.032*sin(a)-.14*u);
  float life=rise*dusk*outAt(-.099,.106,vanish);

  // The brass sockets keep a dark outline when the springs leave them.
  float rim=ink(u-.993,.008)+.61*ink(u-.966,.004);
  rim+=.61*ink(u-.782,.006)+.51*ink(u-.723,.005);
  float ticks=ink(fract(5.*v+.5)-.5,.047)*smoothstep(.796,.821,u)*outAt(.86,.884,u);
  float notch=ink(v,.057)*smoothstep(.726,.75,u)*outAt(.89,.94,u);
  float oval=length(vec2(v*3.1,(u-.87)*9.));
  float seat=ink(oval-.61,.063);
  float lag=uT-landAt(slot);
  float set=smoothstep(-.032,.016,lag);
  float flash=bell(lag*12.7),dawn=bell((uT-8.98+.09*u)*16.);
  float sweep=bell((u-.87+.73*grow(lag,9.3))*15.)*grow(lag,77.)*outAt(.06,.32,lag);
  float pulse=bell(v*7.)*(sweep+bell((u-.87)*9.)*flash);
  float route=ink(v*u,.005)*smoothstep(.12,.22,u)*outAt(.68,.8,u);
  float spoke=route*(.21+.19*set);
  float gear=ink(u-.141,.008)+ink(u-.207-.019*step(.0,cos(a*24.)),.007);
  float foils=ink(u-.425-.237*cos(v*turn),.004)*.54;
  float spin=a-uNeedle;
  float stem=ink(sin(spin)*u,.026)*step(0.,cos(spin))*outAt(.4,.79,u);
  float shadow=bell((sin(spin)*u-.033)*21.)*step(0.,cos(spin))*outAt(.65,.85,u);
  float gold=.68*rim+.56*ticks+.81*notch+.74*seat+spoke+.56*gear+.31*foils;

  float stroke=bell((r-grow(age,3.8)*4.82+n*.31)*7.)*grow(age,77.)*outAt(.34,.91,age);
  float hot=bell(r*(1.89-.62*n))*glare*3.+stroke;
  float stain=bell(1.16*u)*(.58+.42*n)*outAt(.92,1.14,u);
  vec3 core=mix(uDeep,uBody,n)*.22*stain;
  vec3 lit=mix(vec3(.91,.21,.019),uGlow,n*.85);
  vec3 crystal=mix(spectral(slot/12.),uGlow,.18);
  vec3 c=lit*gold*(.58+.27*n)+core+uGlow*hot*uPower;
  c*=1.-clamp(.93*shadow+stem,.0,.93);
  c+=crystal*(1.36*pulse+set*(.24*rim+.78*notch+.48*seat+.74*spoke))*uPower;
  float catchLight=bell((uT-8.34-u*.17)*17.);
  c+=uGlow*(.46*gear+.72*spoke+.17*rim)*(dawn+.44*bell(vanish*22.)+.91*catchLight);
  c+=uBody*bell(u*5.)*catchLight;
  return vec4(c,clamp((stain+gold+hot+pulse)*life,0.,1.));
}
`

export function clock(scene){
  const {group,detail,uniforms,own,hit,light,power}=scene
  const tracks=train(own)
  const {slot,a:lock}=tracks[11]
  const pointer={value:lock}
  uniforms.uNeedle=pointer
  uniforms.uStop={value:slot}
  mark(group,{name:'Clock of the first stars',radius:5.72,uniforms,detail,paint:dial})
  return {tracks,update(t){
    const age=t-hit,going=Math.min(0,age)*1.79
    const jam=Math.max(0,age)
    const kick=.22*Math.sin(29*jam)*Math.exp(-11*jam)
    // Each detent catches a returning star, then lets the wheel go back
    // one notch. A short overshoot stops at the next tooth.
    const beats=Math.max(0,Math.min(12,(t-first-.018)/interval))
    const i=Math.floor(beats),x=Math.min(1,(beats-i)*1.21)
    const step=x*x*(3-2*x+5.2*(1-x)**2)
    pointer.value=lock+own.direction*(going+kick-angle*(i+step))
    if(t<first-.21)return
    const j=Math.max(0,Math.min(11,Math.floor((t-first)/interval+.5)))
    const pulse=Math.exp(-((t-tracks[j].at)**2)*720)
    const heat=Math.min(1,Math.max(0,(t-first+.21)*5),Math.max(0,(9.28-t)*3.3))
    const orbit=pointer.value+own.direction*Math.PI*.09
    light.position[0]=1.57*own.size*Math.cos(orbit)*heat
    light.position[2]=1.57*own.size*Math.sin(orbit)*heat
    light.position[1]+=.79*heat
    light.intensity+=power*(3.74+4.41*pulse)*heat
  }}
}
