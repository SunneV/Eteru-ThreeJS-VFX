import {AdditiveBlending,DataTexture,FloatType,NearestFilter,RedFormat} from 'three'
import {copiesOf,dice,kinks,motes,surface} from '../../../core/formKit/index.js'
import {wheelTurn} from './rings.js'
import {WIDE} from './gates.js'
import {DOORS,TOUCH,turning} from './doors.js'
import {DUEL,GOLD,PITCH,RINGS,SKY,dark,eased,held,struck} from './score.js'

// Where the greatest wheels drive each other. Tooth after tooth is forced past the
// next: stone that burns against iron that carries current. What is ground off
// flies as a fan of white iron, falls, jumps once on the water and goes out; and
// between the two rims, which move apart above and below the place they touch, arcs
// stand, climb as the gap widens and snap. Under the clouds the second pair does
// the same, only greater.
const {meets,bird,dragon,rushes}=DUEL,FROM=meets-.1,TO=rushes+1,HZ=90,TEETH=RINGS[3].sectors,f=x=>x.toFixed(3)
// Which tooth is in the other's gap, and how hard they grind at a moment.
export const toothAt=T=>wheelTurn(T)*TEETH/(2*Math.PI)
export function grindAt(T){
  if(T<meets||T>TO)return 0
  const quick=(wheelTurn(T+.02)-wheelTurn(T-.02))/.04,u=toothAt(T)%1,bites=Math.exp(-(((u<.5?u:u-1)/.16)**2))
  return Math.min(1.5,(1.5*struck(meets,.20,T)+held(quick/1.35)**.8*(.34+.80*bites))*(1-.90*dark(T))*(1+.5*struck(bird,.4,T)+.5*struck(dragon,.4,T)))*(1-eased(rushes-1.2,rushes+.4,T))
}
// Seconds at which a tooth bites, for the lamp that goes with it.
export const BITING=[];for(let T=meets+.02,last=Math.floor(toothAt(meets));T<rushes;T+=.01){const n=Math.floor(toothAt(T));if(n!==last){last=n;BITING.push(T)}}
let told
const written=()=>{
  if(told)return told
  const n=Math.ceil((TO-FROM)*HZ),list=Float32Array.from({length:n},(_,i)=>grindAt(FROM+i/HZ))
  told=new DataTexture(list,n,1,RedFormat,FloatType);told.minFilter=told.magFilter=NearestFilter;told.userData.shared=true;told.needsUpdate=true
  return told
}
const f3=v=>`vec3(${f(v.x)},${f(v.y)},${f(v.z)})`
// Told where the first pair touches, seen where this pair does.
const power=turning+`
uniform vec4 uTilt;
uniform float uHigh;
vec3 along(vec3 v){return uHigh<.5?v:turnBy(uTilt,v)*${f(GOLD)};}
vec3 there(vec3 p){return uHigh<.5?p:${f3(TOUCH[1])}+along(p-${f3(TOUCH[0])});}
uniform sampler2D uGrind;
float grindAt(float T){float x=(T-${f(FROM)})/${f(TO-FROM)};return x<=0.||x>=1.?0.:texture2D(uGrind,vec2(x,.5)).r;}
`
const spark=power+`
uniform float uT,uWay;
varying vec3 vLit;
vec4 mote(float x){
  float T=uT+(x-life)*4.;
  vLit=vec3(0.);
  if(seat.x>1.5){
    // The heart of it: a light that flickers where both touch.
    float now=grindAt(uT)*(.75+.25*sin(uT*83.+seat.y*9.));
    vLit=vec3(now*(seat.y<.5?2.6:.62),2.,0.);
    return now<.02?vec4(0.):vec4(there(vec3(0.,1.1+uWay*.35,-3.55)),(seat.y<.5?1.7:5.0)*(.55+.55*now)*(1.+.9*uHigh));
  }
  // Every spark is thrown again and again, each time as hard as they grind then.
  float lasts=(.42+.95*trait.y*trait.y)*(seat.x>.5?.62:1.),lap=lasts+.05+.25*trait.w,n=floor((uT+trait.x*lap)/lap),born=n*lap-trait.x*lap,t=T-born;
  float force=grindAt(born);
  vec3 r=cellular3(vec3(seat.y,n,2.)),r2=cellular3(vec3(seat.y,n,7.));
  if(t<0.||t>lasts||r2.x>force)return vec4(0.);
  // Thrown the way the rims run, a third is torn back; most of it out of the plane towards us.
  float up=uWay*(r.x<.72?1.:-.8),speed=(5.5+17.*r.y*r.y)*(.55+.5*force),wide=(r2.y-.5)*1.7;
  vec3 v=normalize(vec3(wide,up*(.62+.5*r.z),.15+.95*r2.z*r2.z))*speed,p=vec3((r2.y-.5)*.5,1.2+(r.z-.5)*2.6,-4.2+.5);
  float drag=1.1;p=there(p)+along(v)*(1.-exp(-drag*t))/drag-vec3(0.,4.9*t*t,0.);
  float left=1.-t/lasts;
  if(p.y<.03){p.y=.03+abs(p.y)*.32;left*=.55;}
  // Current does not fly like iron: it jumps from side to side.
  if(seat.x>.5)p+=(cellular3(vec3(seat.y,floor(T*38.),n))-.5)*(.25+1.1*t);
  vLit=vec3(left*(.9+1.3*r2.x),seat.x,left);
  return vec4(p,(.024+.044*r.y*r.y)*(.7+.5*left)*(1.+1.6*uHigh));
}
`
const speck=`
uniform vec3 deep,body,glow,body2,glow2;
varying vec3 vLit;
vec4 speck(vec2 q,float speed){
  if(vLit.x<=.004)discard;
  float r=length(q);if(r>1.)discard;
  if(vLit.y>1.5){float ray=pow(max(0.,1.-r),3.)+.55*exp(-abs(q.x)*26.)*pow(max(0.,1.-abs(q.y)),3.)+.35*exp(-abs(q.y)*34.)*pow(max(0.,1.-abs(q.x)),3.);vec3 c=mix(mix(body,glow,.75),mix(body2,glow2,.75),smoothstep(-.4,.4,q.x));return vec4(mix(c,vec3(1.),.35*ray)*ray*vLit.x*1.5,min(1.,ray*vLit.x));}
  vec3 a=vLit.y>.5?mix(body2,glow2,.55):mix(mix(deep,body,.75),glow,smoothstep(.15,.75,vLit.z));
  float core=smoothstep(.62,0.,r),halo=pow(max(0.,1.-r),2.);
  return vec4((a*halo*1.3+mix(a,vec3(1.),.65*vLit.z)*core*3.2)*vLit.x,min(1.,(core+halo)*vLit.x));
}
`
// Arcs. seat.x 0: a ladder between the rims. 1: along the rim of the storm. seat.y number.
const arc=kinks+power+`
uniform float uT;
uniform vec4 uOpen;
varying vec2 vArc;
vec3 onRim(float side,float a,float r){return there(vec3(side*${f(PITCH)}-side*cos(a)*r,1.2+sin(a)*r,-3.62));}
vec3 surface(vec2 u){
  float lap=seat.x<.5?.30+.20*trait.x:.10+.12*trait.x,n=floor(uT/lap+trait.y),age=fract(uT/lap+trait.y),born=(n-trait.y)*lap;
  vec3 r=cellular3(vec3(seat.y,n,3.));
  float open1=uHigh<.5?uOpen.y:max(uOpen.w,.35),lit=seat.x<.5?min(1.,1.25*grindAt(born+.02)):open1*(.30+.7*grindAt(born));
  // Up there it only stands once the wheel is whole.
  if(uHigh>.5)lit*=smoothstep(${f(SKY.spent-.2)},${f(SKY.spent+.2)},uT);
  vArc=vec2(0.);
  if(lit<.03||r.x>.35+.75*lit)return vec3(0.,-60.,0.);
  float beat=floor(uT*27.+seat.y*.37),id=seat.y*3.1+beat*1.7;
  vec3 a,b;float wide,jag;
  if(seat.x<.5){
    // The ladder climbs with its age: the gap grows, the arc bows and snaps.
    float side=r.y<.72?1.:-1.,climb=(.05+.46*age*(.6+.6*r.z))*side,lean=.05*(r.z-.5);
    a=onRim(-1.,climb+lean,${f(PITCH-.25)});b=onRim(1.,climb-lean,${f(PITCH-.25)});wide=.80;
    jag=.30*distance(a,b)+.10;
    vec3 p=mix(a,b,u.y)+kinked(u.y,id,jag)+vec3(0.,side*.55*distance(a,b)*u.y*(1.-u.y)*(1.+2.*age),.25*u.y*(1.-u.y));
    vArc=vec2(lit*(.8+.5*r.y)*(1.-.75*smoothstep(.75,1.,age)),u.y);
    vec3 q=mix(a,b,u.y+.02)+kinked(u.y+.02,id,jag),sidew=normalize(cross(q-p+1e-4,eyePoint()-p)+1e-5);
    float least=.020*distance(eyePoint(),p);
    return p+sidew*(u.x-.5)*max(wide,least);
  }
  float from=r.y*6.28318,span=(.14+.40*r.z)*(trait.z<.5?1.:-1.),ang=from+span*u.y,ang2=ang+span*.02,rad=${f(WIDE)}*min(1.,open1)+.25+1.3*(cellular(vec3(seat.y,n,11.))-.4)*sin(3.1416*u.y);
  vec3 p=onRim(1.,ang,rad)+kinked(u.y,id,.5),q=onRim(1.,ang2,rad)+kinked(min(1.,u.y+.02),id,.5),sidew=normalize(cross(q-p+1e-4,eyePoint()-p)+1e-5);
  vArc=vec2(lit*(.7+.6*trait.w)*(1.-age*.7),1.);
  return p+sidew*(u.x-.5)*max(.85,.022*distance(eyePoint(),p));
}
`
const arcPaint=`
uniform vec3 deep,body,glow,deep2,body2,glow2;
varying vec2 vArc;
vec4 paint(Hit h){
  if(vArc.x<=.01)discard;
  // Its foot on the burning wheel is still fire.
  vec3 b=mix(body,body2,smoothstep(.02,.36,vArc.y)),g=mix(glow,glow2,smoothstep(.02,.36,vArc.y));
  float x=abs(h.uv.x*2.-1.),core=smoothstep(.20,.05,x),sheath=pow(max(0.,1.-x),3.2),halo=pow(max(0.,1.-x),1.5),ends=smoothstep(0.,.04,h.uv.y)*smoothstep(1.,.96,h.uv.y);
  return vec4((mix(b,g,.85)*core*3.+b*sheath*1.0+b*halo*.16)*vArc.x*ends,min(1.,(core+sheath)*vArc.x));
}
`
// One pair of wheels: that on the lake or that in the sky.
function pair(group,{high,roll,plan,uniforms,detail,open}){
  // The rim of the left wheel runs up at the place they touch when it turns to the left.
  const own={...uniforms,uGrind:{value:written()},uWay:{value:plan.turn},uOpen:open,uHigh:{value:high},uTilt:{value:DOORS[2].turn}},many=detail.copies(high?1100:1900,high?140:220),name=high?', in the sky':''
  return [motes(group,{name:'Ground off the wheels'+name,uniforms:own,detail,mote:spark,speck,stretch:15,order:6.55,blending:AdditiveBlending,
    copies:copiesOf(many+2,i=>[[i<2?2:i%7<2?1:0,i<2?i:i*.731,0,0],[roll.next(),roll.next(),roll.next(),roll.next()]])}),
  surface(group,{name:'Arcs between the wheels'+name,columns:2,rows:detail.pick(40,26,16),flat:true,transparent:true,blending:AdditiveBlending,order:6.9,uniforms:own,detail,shape:arc,paint:arcPaint,
    copies:copiesOf(detail.pick(26,18,10),i=>[[i%13<6?0:1,i+1,0,0],[roll.next(),roll.next(),roll.next(),roll.next()]])})]
}
export function grinding(group,{roll,plan,...rest}){
  const low=pair(group,{high:0,roll,plan,...rest}),high=pair(group,{high:1,roll:dice(plan.seed,31),plan,...rest})
  return T=>{for(const p of low)p.visible=T>FROM&&T<TO;for(const p of high)p.visible=T>SKY.spent-.3&&T<SKY.breaks+.05}
}
