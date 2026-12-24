import {copiesOf,motes} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {climb} from './rocketClimb.js'
import {air} from './rocketPage.js'
import {clump,flying} from './rocketStars.js'
import {WISH} from './timing.js'

// Loose sparks, all in one draw. seat: a place on the page or free numbers, a
// moment, what it is. trait: free numbers, the last is its colour.
//   0 shed by the climbing rocket   1 thrown by the blow
//   2 splashes and rises off the letters   3 what they fall apart into
//   4 the hot head of the rocket and its glow
const eye='vec3 eyePoint(){return (inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;}\n'
const crumbs=eye+air+flying+climb+gl`
vec4 mote(float l){
  float t=l*cycle,k=seat.w,s,b;vec4 none=vec4(0.);
  if(k>3.5){
    if(t<.04||t>${WISH.blow+.02})return none;
    return vec4(shellAt(t),seat.z*(.85+.3*lattice(vec3(t*31.,seat.z*9.,1.)))*smoothstep(.03,.09,t));
  }
  if(k<.5){
    float at=.03+${WISH.blow-.05}*seat.z;s=t-at;b=s/(.20+.75*trait.x*trait.x);
    if(b<0.||b>1.)return none;
    vec3 go=shellAt(at)-shellAt(at-.02),d=ballAt(trait.y*6.2832,trait.z*2.-1.);
    // It is kicked off the ground: there the sparks fly far.
    float kick=smoothstep(.05,.02,seat.z)*step(0.,low);
    vec3 p=shellAt(at)+(d*(.55+1.9*trait.x)*(1.+3.*kick)+vec3(0.,1.6*kick,0.)-go*14.)*(1.-exp(-3.*s))/3.+wander(s*.8,trait.y*30.)*.34*s*wild;
    p.y=max(low,p.y-1.8*s*s);
    return vec4(p,(.013+.044*trait.z*trait.z*trait.z)*(1.-b*b));
  }
  if(k<1.5){
    s=t-${WISH.blow};
    if(seat.z>.5){
      // The ball crackles where its stars went out.
      float at=.75+.62*trait.x;b=(s-at)/.20;if(b<0.||b>1.)return none;
      return vec4(inBall(vec3(seat.xy,2.4+1.7*trait.y),trait.z,at,s-at),.062*sin(3.1416*b)*(.35+.65*trait.z));
    }
    b=s/(.22+.50*trait.x);
    if(b<0.||b>1.)return none;
    vec3 d=ballAt(seat.x,seat.y),p=HEART+d*(5.+22.*trait.y*trait.y)*(1.-exp(-5.5*s))/5.5*size*force+wander(s,trait.z*30.)*.3*s*wild;
    p.y-=1.2*s*s;
    return vec4(p,(.012+.026*trait.z*trait.z)*(1.-b*b)*smoothstep(0.,.06,s));
  }
  if(k<2.5){
    float at=${WISH.blow}+(seat.z<0.?litAt(-seat.z-1.):seat.z);s=t-at;b=s/(.28+.42*trait.x);
    if(b<0.||b>1.)return none;
    vec3 p=hang(seat.xy,.03)+wander(s*.9,trait.y*50.)*.42*s*wild;
    // A star that strikes its place splashes, later the heat carries sparks up.
    if(seat.z<0.){p+=ballAt(trait.y*6.2832,trait.z*2.-1.)*(1.2+3.6*trait.x)*(1.-exp(-6.*s))/6.;p.y-=1.4*s*s;return vec4(p,(.014+.020*trait.x)*(1.-b*b));}
    p.y+=(.45+.8*trait.z)*s;p.x+=turn*(.2+.6*trait.x)*s*s;
    return vec4(p,(.010+.026*trait.x*trait.x)*(1.-b));
  }
  // Two thirds flash up and are gone, the rest is heavier and falls to the ground.
  bool long1=seat.z>.66;
  s=t-${WISH.blow}-freeAt(seat.xy)-.10*fract(seat.z*7.3);b=s/(long1?1.0+.65*trait.x:.18+.42*fract(seat.z*3.1));
  if(b<0.||b>1.)return none;
  vec3 p=fallen(seat.xy,trait.xyz,s);
  float when1=.35+.5*fract(seat.z*19.),snap=smoothstep(when1,when1+.015,b)*smoothstep(when1+.10,when1+.03,b),flicker=.45+.55*step(.40,fract(t*11.+seat.z*37.));
  return vec4(p,((long1?.011:.015)+.046*trait.x*trait.x*trait.x)*(1.-b*b)*flicker+.052*snap*step(.86,seat.z));
}
`
const speck=gl`
uniform vec3 coal,brass,straw,flags[3],heats[3];
uniform vec4 sheet;
vec3 pick3(vec3 a,vec3 b,vec3 c,float h){float n=sheet.w;a=mix(a,b,step(1./n,h));return n>2.5?mix(a,c,step(2./n,h)):a;}
vec4 speck(vec2 f,float speed){
  float k=vSeat.w;
  if(k>3.5){
    // A round glow, although fast sparks are drawn long.
    f.y*=1.+min(3.,speed*24.);
    float r=length(f);if(r>1.)discard;
    if(vSeat.z>.4)return vec4(mix(coal,brass,.55),pow(1.-r,2.6)*.42);
    return vec4(mix(brass,mix(straw,vec3(1.),.5),pow(1.-r,1.4))*2.4,smoothstep(1.,.35,r));
  }
  float r=length(f);if(r>1.)discard;
  float cross1=max(exp(-22.*abs(f.x))*pow(1.-abs(f.y),2.),exp(-22.*abs(f.y))*pow(1.-abs(f.x),2.)),core=pow(1.-r,3.);
  vec3 c,hot;
  if(k<.5){c=mix(coal,brass,.4+.6*vTrait.z);hot=mix(straw,vec3(1.),.3);}
  else{c=pick3(flags[0],flags[1],flags[2],vTrait.w);hot=mix(c,pick3(heats[0],heats[1],heats[2],vTrait.w),.8);}
  return vec4(mix(c,hot,min(1.,core*1.2))*(1.+2.0*core+.8*cross1),min(1.,core*1.1+.75*cross1));
}
`
// `writing`: turn of every place in the writing.
export function dust(w,places,writing){
  const {group,own,M,uniforms,detail,roll,crowd}=w
  const heads=2,shed=crowd(820,90),blow=crowd(600,80),rise=crowd(own.count*22,50),fall=crowd(3000,320)
  motes(group,{name:'Glitter',uniforms,detail,mote:M+crumbs,speck,stretch:3,order:9,copies:copiesOf(heads+shed+blow+rise+fall,n=>{
    const free=[roll.next(),roll.next(),roll.next()],i=n-heads
    if(i<0)return [[0,0,n?.62:.13,4],[...free,0]]
    if(i<shed)return [[0,0,i%6?Math.pow(roll.next(),1.15):roll.range(0,.02),0],[...free,0]]
    if(i<shed+blow)return [[roll.range(0,6.283),roll.range(-1,1),i%2,1],[...free,roll.next()]]
    const at=Math.floor(roll.next()*places.length),[x,y,hue]=places[at]
    return i<shed+blow+rise?[[x,y,i%3?roll.range(.3,WISH.fall-WISH.blow+.1):-1-writing.turn[at],2],[...free,hue]]:[[x,y,roll.next(),3],[...clump(at,roll),hue]]
  })})
}
