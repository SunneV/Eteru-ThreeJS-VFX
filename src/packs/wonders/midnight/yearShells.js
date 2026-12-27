import {AdditiveBlending} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {BEAT,heat,LIGHT} from './yearTime.js'
import {COUNTRIES,hearted,nation,nationColours,starColour} from './yearFlags.js'
import {seen} from './yearWheel.js'

// The small fireworks behind the year. Each burns in the colours of one
// country. Beats after the first blow; on every fourth one a great shell opens
// right behind the figures. Towards the end they come faster.
const beats=[3,4,6,7,8,10,11,12,13,14,14.5,15],great=[4,8,12,15]
export const SHELLS=String(beats.length)
export const ball=gl`
vec3 ballOf(float a,float h){return vec3(vec2(cos(a),sin(a))*sqrt(max(0.,1.-h*h)),h).xzy;}
`
// seat: which shell, two angles, speed. trait: seconds it burns, free, the
// number of its colour, what it is: 0 a star, 1 the tail of the climbing
// shell, 2 a running fuse. shells (declared with the spots): place and moment.
// kinds: character, size, light, lean of a ring.
const small=ball+gl`
uniform vec4 kinds[${SHELLS}];
vec3 starAt(vec4 seat,vec4 trait,float s){
  int i=int(seat.x+.5);
  vec4 b=shells[i],k=kinds[i];
  if(trait.w>.5){float q=1.-s;return b.xyz+vec3(.30*(q-1.+s)-.55*q*sin(k.w)-.06*sin(q*9.)*q,-3.4*q*(.55+.45*q),0.);}
  vec3 d=k.x>.5&&k.x<1.5?vec3(cos(seat.y),0.,sin(seat.y)):ballOf(seat.y,seat.z);
  if(k.x>.5&&k.x<1.5){d.yz=spun(k.w)*d.yz;d.xy=spun(k.w*.7)*d.xy;}
  float palm=k.x>1.5&&k.x<2.5?1.:0.;
  vec3 p=b.xyz+d*seat.w*k.y*(1.-exp(-3.6*s))/2.7;
  p.y-=mix(.34,.80,palm)*s*s;
  return p;
}
vec3 leftAt(vec4 seat,vec4 trait,float s,float old){
  vec3 p=starAt(seat,trait,s);
  p.y-=.10*old+.05*old*old;
  return p+wander(s*.4+old*.2,trait.y*40.)*wild*.07*old;
}
`
const twig=small+gl`
vec3 surface(vec2 u){
  int i=int(max(0.,seat.x)+.5);
  float t=now()-shells[i].w,burn=trait.x,long1=kinds[i].x>1.5&&kinds[i].x<2.5?1.7:.95,s,old;
  if(trait.w>1.5){
    // The fuse and what still glows behind it.
    float at=now()-u.y*.34;
    if(at<0.||now()>.95)return vec3(0.,-9.,0.);
    vec3 q=fuseAt(seat.x,at),run=fuseAt(seat.x,at+.02)-fuseAt(seat.x,at-.02),eye=eyePoint()-q;
    return q+normalize(cross(run,eye)+1e-5)*(u.x-.5)*mix(.11,.05,u.y);
  }
  if(trait.w>.5){
    // The climb, in the half second before the break.
    float q=1.+t/.55;
    if(q<0.||q>1.7)return vec3(0.,-9.,0.);
    s=clamp(q-u.y*.55,0.,1.);old=0.;
  }else{
    if(t<0.||t>burn+.9)return vec3(0.,-9.,0.);
    float head=min(t,burn);s=mix(head,max(0.,min(head,t-long1)),u.y);old=t-s;
  }
  vec3 p=leftAt(seat,trait,s,old),go=leftAt(seat,trait,s+.02,old)-leftAt(seat,trait,s-.02,old),toEye=eyePoint()-p;
  return p+normalize(cross(go,toEye)+1e-5)*(u.x-.5)*max((.030+.034*trait.y)*kinds[i].y*.8*mix(1.,.45,u.y),.0032*length(toEye));
}
`
const twigFire=small+heat+nation+gl`
vec4 paint(Hit h){
  int i=int(max(0.,h.seat.x)+.5);
  float kind=kinds[i].x,t=now()-shells[i].w,burn=h.trait.x,x=abs(h.uv.x*2.-1.),line=pow(1.-x,2.),a,hot;
  if(h.trait.w>1.5){
    a=line*(exp(-7.*h.uv.y)*1.3+.6*(1.-h.uv.y)*(.4+lattice(vec3(h.uv.y*26.-now()*9.,h.seat.x,1.))))*smoothstep(.95,.55,now());hot=1.05-.75*h.uv.y;
    return vec4(cooling(hot),min(1.,a*force));
  }
  if(h.trait.w>.5){
    float q=1.+t/.55;
    a=line*pow(1.-h.uv.y,1.5)*smoothstep(1.35,1.,q)*(.25+.75*lattice(vec3(h.uv.y*40.,floor(t*30.),1.)));
    if(a<.005)discard;
    return vec4(cooling(.65-.3*h.uv.y),min(1.,a*force));
  }
  float old=h.uv.y,out1=1.-smoothstep(burn*.62,burn+.7,t+.35*(h.trait.y-.5)),core=smoothstep(.6,.05,x);
  // Two sizes of grain, so that no trail looks like a string of beads.
  float grain=.6*lattice(vec3(old*41.+t*3.,h.trait.y*60.,h.uv.x*2.+floor(t*20.)*.4))+.4*lattice(vec3(old*97.+t*5.,h.trait.y*31.,h.uv.x*4.));
  if(kind>2.5){
    // Crackle: the star is dark on its way and snaps at its end.
    float snap=step(.55,cellular(vec3(floor(t*22.+h.trait.y*9.),h.trait.y*70.+h.seat.y,2.)))*smoothstep(.25,.5,t);
    a=line*(exp(-9.*old)*(.5+2.0*snap)+.45*smoothstep(.42,.75,grain)*(1.-old))*out1;
  }else a=(line*(exp(-12.*old)*1.3+pow(1.-old,1.5)*(.12+1.2*smoothstep(.28+.34*old,.58+.34*old,grain)))+.35*core*(1.-old)*smoothstep(.5,.7,grain))*out1;
  // It breaks as a star with a hundred points: white tips, colour to the heart.
  float open=exp(-5.5*t);
  a+=line*.85*open*(1.-old);
  hot=(1.-.55*old)*(1.05-.34*t/burn)-.30*open*(1.-exp(-7.*old));
  if(a<.005)discard;
  return vec4(nationFire(h.trait.z,hot)*kinds[i].z,min(1.,a*1.25*force));
}
`
// crowded: the wishes stand in the sky, and the shells keep behind them.
// A ring that leans too little is seen from its edge, as a bar.
const leaning=v=>Math.sign(v)*(.55+.45*Math.abs(v)/.9)
export function shellsOf(own,crowded){
  const {roll,direction}=own,from=roll.int(0,3),land=roll.int(0,COUNTRIES-1)
  let n=0
  return beats.map((beat,i)=>{
    const big=great.includes(beat),side=(i%2?-1:1)*direction,kind=big?[0,2][(from+n++)%2]:(from+i)%4,size=big?roll.range(2.1,2.45):roll.range(1.20,1.50)
    const place=big?seen(side*roll.range(.3,2.2),roll.range(3.0,4.0),roll.range(16.5,18)):seen(side*roll.range(2.9,4.1),roll.range(2.7,4.1),roll.range(14.5,17))
    return {place,at:LIGHT+BEAT*beat,big,kind,size,country:(land+i*7)%COUNTRIES,lean:leaning(roll.range(-.9,.9)),light:crowded?.55:1.2}
  })
}
export function smallShells(w,shells){
  const {group,uniforms,detail,H,own:{roll,count:rich}}=w,rows=[]
  shells.forEach(({kind,country,big},k)=>{
    const count=Math.round([78,60,36,72][kind]*(big?kind===2?2.2:1.7:1)*rich/25*detail.pick(1,.7,.45))
    for(let i=0;i<count;i++){
      const ring=kind===1&&i%4>0,heart=kind===1?!ring:(hearted(country)||big)&&i%3===0,h=kind===2?roll.range(.05,.85):1-2*(i+.5)/count,speed=(kind===2?roll.range(4.0,5.8):roll.range(5.2,6.0))*(heart?kind===1?.3:.48:1)
      const angle=ring?i*6.2832/count:i*2.39996,flat=ring?1:Math.sqrt(1-h*h),up=ring?Math.sin(angle):kind===2?h*2-1:h
      rows.push([[k,angle,h,speed],[(kind===2?roll.range(1.2,1.7):roll.range(.95,1.35))*(big?1.2:1),roll.next(),starColour(country,.5+.5*Math.cos(angle)*flat,.5-.5*up,heart),0]])
    }
    rows.push([[k,0,0,0],[1,roll.next(),0,1]])
  })
  for(const side of [-1,1])rows.push([[side,0,0,0],[1,0,0,2]])
  surface(group,{name:'Shells',columns:1,rows:detail.pick(18,12,8),uniforms:{...uniforms,kinds:{value:shells.flatMap(s=>[s.kind,s.size,s.light,s.lean])},nations:{value:nationColours()}},
    detail,copies:copiesOf(rows.length,i=>rows[i]),shape:H+twig,paint:H+twigFire,transparent:true,blending:AdditiveBlending,order:3})
}
