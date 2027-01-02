import {copiesOf,motes} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {HIGH} from './timing.js'
import {BLOW,heat,LAST,LIGHT,SHUT} from './yearTime.js'
import {fall} from './yearFall.js'

// The fuses: where their burning heads are on the way to the figures.
export const fuse=gl`
vec3 fuseAt(float side,float t){
  float q=clamp(t/.46,0.,1.);
  return vec3(side*mix(wide+.35,wide-.05,q),.95+${HIGH-1.35}*pow(q,2.1)+.22*sin(q*11.+side)*(1.-q),-1.2*(1.-q)*(1.-q));
}
`
// Loose sparks. trait.w: 0 falls, bounces and runs on the ground, 1 spits from
// a running fuse, 2 is thrown off the strokes when they catch fire, 3 leaps up
// where the curtain hits the ground, 4 is a crumb of the figure that goes.
const loose=fall+gl`
vec4 mote(float l){
  float t=l*cycle,k=trait.w;
  vec4 none=vec4(0.);
  if(k<.5){
    float span=1.9+1.1*trait.x,n=floor((t-${LIGHT+.05})/span-seat.w),left=${LIGHT+.05}+(n+seat.w)*span,s=t-left;
    // After the last blow only a few drops still run off the glowing wire.
    if(n<0.||left>${SHUT}&&(left<${BLOW+.5}||left>${LAST-1.5}||trait.y>.30)||litFor(seat.x,left)<0.)return none;
    vec3 c=cellular3(vec3(n+1.,trait.y*91.,trait.z*53.));
    float g=4.6,v0=.4,y0=seat.y,hit=(sqrt(v0*v0+2.*g*y0)-v0)/g,hop=(v0+g*hit)*(.20+.26*c.z),air=2.*hop/g,hop2=hop*.42,air2=2.*hop2/g,y;
    vec2 go=(c.xy-.5)*vec2(1.0,1.5);
    vec3 p=vec3(seat.x,0.,seat.z);
    float fell=min(s,hit),ran=max(0.,s-hit);
    // After the ground it runs outwards, faster than it fell.
    p.xz+=go*fell+go*(2.3+c.z)*(1.-exp(-1.7*ran))/1.7+carried(seat.x,fell,left).xz*.8;
    if(s<hit)y=y0-v0*s-.5*g*s*s;
    else if(ran<air)y=hop*ran-.5*g*ran*ran;
    else if(ran<air+air2){float q=ran-air;y=hop2*q-.5*g*q*q;}
    else y=0.;
    float old=s/span,wink=.55+.45*sin(t*(23.+20.*c.x)+trait.y*60.);
    return vec4(p.x,max(y,0.)+.025,p.z,(.010+.026*c.y*c.y*c.y)*smoothstep(0.,.04,s)*(1.-old*old)*wink*(1.+.8*exp(-9.*abs(s-hit))));
  }
  if(k<1.5){
    // It already spits at the first moment.
    float left=seat.w*.90-.30,s=t-left,b=s/(.22+.60*trait.x);
    if(b<0.||b>1.)return none;
    vec3 p=fuseAt(seat.x,left),d=normalize(vec3(trait.xy-.5,trait.z-.5)+1e-4);
    p+=(d*vec3(4.6,4.6,3.4)*(.3+trait.y)+vec3(seat.x*1.6,1.1,0.))*(1.-exp(-3.*s))/3.;p.y-=2.4*s*s;
    return vec4(p.x,max(p.y,.03),p.z,(.012+.034*trait.y*trait.y*trait.y)*(1.-b*b));
  }
  if(k>2.5&&k<3.5){
    // The splash: short leaps, the higher the fuller the curtain stands there.
    float span=.48+.55*trait.x,n=floor(t/span-seat.w),left=(n+seat.w)*span,s=t-left,from=left-1.15,b=s/span;
    if(litFor(seat.x,from)<0.||from>${SHUT-.1})return none;
    vec3 c=cellular3(vec3(n+1.,trait.y*91.,trait.z*53.)),p=vec3(seat.x,0.,seat.z)+carried(seat.x,1.15,from);
    float full=smoothstep(.26,.62,lattice(vec3(seat.x*1.9+from*.5*turn,from*.8,pattern))),up=(1.2+2.6*c.z*c.z)*(.55+.45*full)*(.75+.45*grown(t));
    p+=vec3((c.x-.5)*1.7,up,(c.y-.35)*1.6)*s;p.y=max(.03,p.y-2.7*s*s);
    return vec4(p,(.010+.030*c.x*c.x*c.x)*(1.-b)*(.35+.65*full)*smoothstep(0.,.03,s));
  }
  if(k>3.5){
    float s=t-${LIGHT+.18}-.75*trait.z,b=s/(.5+.7*trait.x);
    if(b<0.||b>1.)return none;
    vec3 p=vec3(seat.xy,seat.z)+vec3((trait.y-.5)*1.1,.2-.5*trait.z*trait.z,(trait.x-.3)*.8)*s;
    p.y=max(p.y-2.3*s*s,.03);
    return vec4(p,(.010+.034*trait.y*trait.y*trait.y)*(1.-b*b)*(.6+.4*sin(t*29.+trait.x*50.)));
  }
  float s=litFor(seat.x,t),b=s/(.45+.95*trait.x);
  if(b<0.||b>1.)return none;
  vec3 d=normalize(vec3(seat.x*.16+(trait.y-.5)*1.5,(seat.y-${HIGH})*.5+trait.z-.25,(trait.x-.5)*1.8)+1e-4);
  vec3 p=vec3(seat.xy,seat.z)+d*(3.+8.5*trait.z*trait.z)*(1.-exp(-2.6*s))/2.6+wander(s*.6+trait.y,trait.z*40.)*.22*s;
  p.y-=1.5*s*s;
  return vec4(p.x,max(p.y,.03),p.z,(.010+.034*trait.y*trait.y*trait.y)*(1.-b*b)*smoothstep(0.,.03,s));
}
`
const speck=heat+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  float core=pow(1.-r,1.8);
  return vec4(cooling(.38+.35*fract(vTrait.z*7.)+.55*core),min(1.,core*1.5));
}
`
export function looseSparks(w,drawn){
  const {group,uniforms,detail,M,crowd,own:{roll}}=w,{edges,places,old,wide}=drawn,fresh=places.filter(([x])=>drawn.fresh[Math.min(3,Math.max(0,Math.floor((x+wide+.114)/2.109)))])
  const near=([x,y],deep=.2)=>[x,HIGH+y,roll.range(-deep,deep)]
  motes(group,{name:'Loose sparks',uniforms,detail,mote:M+loose,speck,stretch:4.5,copies:copiesOf(crowd(1200+1700*wide/4.1,200),i=>{
    const free=kind=>[roll.next(),roll.next(),roll.next(),kind],lane=i%10
    if(lane===0||lane===5)return [[i%20<10?1:-1,0,0,roll.next()],free(1)]
    if(lane===1)return [[...near(roll.pick(places)),0],free(2)]
    // The new figure catches fire alone: it gets a burst of its own.
    if(lane===2&&fresh.length)return i%20<10?[[...near(roll.pick(old.places)),0],free(4)]:[[...near(roll.pick(fresh)),0],free(2)]
    if(lane>6)return [[...near(roll.pick(edges),.3),roll.next()],free(3)]
    return [[...near(roll.pick(edges),.3),roll.next()],free(0)]
  })})
}
