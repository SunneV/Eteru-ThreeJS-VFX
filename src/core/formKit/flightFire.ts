import {AdditiveBlending} from 'three'
import {flightFrame,flightPath} from './flight.js'
import {copiesOf,motes,surface,volume} from './parts.js'
import {burning} from './skins.js'

// Fire that belongs to a flying body: tongues rooted on it, the smoke on its
// old way, sparks, and the bloom of the hit. Forms bring the body itself.
// Uniforms: those of flightOf and paletteOf, `wild` and `ending` (-1..1).
// `headAt(clock)` holds the head back while it is born and stops it at the hit.
export const flightHead=flightPath+flightFrame+`
uniform float clock,wild;
float headAt(float c){return min(flight.x,c-.09*(1.-smoothstep(.08,.24,c)));}
`
const travel=flightHead
const tongue=travel+`
uniform float life;
vec3 surface(vec2 u){
  float v=u.y,id=seat.w,c=clock,head=headAt(c);
  float gather=smoothstep(.02,.1,c),wind=1.-smoothstep(.06,.15,c);
  float beat=.72+.4*lattice(vec3(c*21.+id*9.,id*31.,2.));
  float lengthOf=seat.z*beat*mix(.55,1.,smoothstep(.1,.24,c));
  // Every tongue follows the path the ball has just left.
  float at=head-.115*lengthOf*v;
  mat3 frame=flightFrame(at);
  vec3 lick=wander(c*4.2-v*.62+trait.x,id*7.)*wild;
  float a=seat.x+trait.z*v+wind*(2.6-4.*v)+.4*lick.z;
  float r=seat.y*(1.-.55*v*v)+(.1+.18*trait.w)*sin(v*2.6)+wind*v*.75;
  vec3 ring=vec3(cos(a),0.,sin(a));
  float wide=trait.y*pow(max(0.,sin(3.1416*min(1.,.16+v*.84))),.8)*(1.-.35*v)*gather;
  vec3 p=ring*(r+lick.x*.22*v)+vec3(-ring.z,0.,ring.x)*(u.x-.5)*wide;
  p.y-=.32*sin((u.x-.5)*3.1416)*sin((u.x-.5)*3.1416)*wide;
  p.y+=lick.y*.1*v+wind*v*.55*(id-.5);
  p.y-=.62*lengthOf*v*wind*.2;
  return flightAt(at)+frame*p*gather+vec3(0.,.16*v*v*trait.w,0.);
}
`
const tonguePaint=burning+`
uniform float clock,life;
uniform vec4 flight;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float v=h.uv.y,id=h.seat.w,after=max(0.,clock-flight.x);
  float across=1.-abs(h.uv.x*2.-1.);
  vec3 q=vec3(h.uv.x*2.2*h.trait.y/.4+id*17.,v*3.1*h.seat.z-clock*17.,id*5.+clock*3.);
  float warp=lattice(q*.8+5.),n=strata(q+vec3(1.1*warp,.9*warp,0.));
  float body0=across*.95+.42*(1.-v)+.95*(n-.5)-.34-.42*v*v-after*18.;
  if(body0<=0.)discard;
  float heat=clamp(body0*1.15+.34*(1.-v)-.12,0.,.93)*(.72+.3*n);
  float a=smoothstep(0.,.13,body0);
  vec3 col=burning(heat,deep,body,glow);
  col*=mix(.62,1.,smoothstep(.0,.55,across));
  return vec4(col,a*(.96-.35*v));
}
`

// `wide` scales the matter with the size of the body.
type FlightPart = Pick<Parameters<typeof surface>[1],'detail'|'uniforms'>
type FirePart = FlightPart & {roll:{range:(a:number,b:number)=>number,next:()=>number}}
interface BloomPart extends FlightPart {
  flight: ReturnType<typeof import('./flight.js').flightOf>
  radii?:number[]
  rise?:number
  lobes?:[number,number,number]
  strength?:number
  steps?:number[]
}
export function flightFlames(group,{roll,count,root,long,wide=1,...rest}:FirePart & {count:number,root:number,long:number,wide?:number}){
  return surface(group,{...rest,name:'Fire',columns:rest.detail.pick(10,6,4),rows:rest.detail.pick(26,16,8),shape:tongue,paint:tonguePaint,transparent:true,order:4,
    copies:copiesOf(count,i=>[[i/count*6.283*2.4+roll.range(-.4,.4),root*roll.range(.55,1.1),long*roll.range(.6,1.75),roll.next()],
      [roll.next(),roll.range(.34,.62)*wide,roll.range(-1.3,1.3),roll.range(-.5,1)]])})
}

const smokeDensity=lobes=>`
#define LOBES ${lobes}
uniform float clock,wild;
uniform vec4 flight;
float density(vec3 p){
  float after=clock-flight.x,q=after/(1.-flight.x);
  if(after<=0.)return 0.;
  vec3 r=p;
  r.y+=.14-.42*q;r.x+=ending*.3*q*(p.y+.5);
  // Unequal lobes push out of the blow and roll over each other.
  float swell=.3+.7*(1.-exp(-after*17.)),shape=-9.;
  for(int i=0;i<LOBES;i++){
    vec3 way=cellular3(vec3(float(i)*7.1,ending*31.+40.,9.))*vec3(1.5,1.1,1.4)-vec3(.75,.42,.7);
    float size=.2+.24*fract(float(i)*.618+ending*3.);
    shape=max(shape,1.-length(r-way*swell*(.62+.3*q))/(size*(swell+.35*q)));
  }
  if(shape<-.55)return 0.;
  vec3 flow=vec3(p.x*2.6,p.y*2.6-after*5.2,p.z*2.6)+ending*7.;
  float n=strata(flow+1.1*lattice(flow*.8+3.));
  float fold=abs(2.*lattice(flow*2.3+1.6*n)-1.);
  return max(0.,shape+1.1*(n-.5)+.5*(fold-.42)-1.25*smoothstep(.3,1.,q)+.06)*smoothstep(0.,.012,after);
}
`
const smokeTint=burning+`
uniform vec3 deep,body,glow;
vec3 tint(vec3 p,float d,float depth){
  float after=clock-flight.x,q=after/(1.-flight.x);
  float core=1.32*exp(-after*4.6),n=lattice(p*5.2-vec3(0.,after*9.,0.)+ending*3.);
  // Thick matter glows from inside, folds and the upper side go to smoke first.
  float heat=clamp(core*(.1+1.05*min(1.,d*1.5))*(.3+1.15*n)-.3*depth*q-.6*q*max(0.,p.y+.2),0.,1.);
  vec3 col=burning(heat,deep,body,glow);
  return col+vec3(.02,.017,.017)*(.6+p.y)*smoothstep(.2,.7,q);
}
`
// Returns the update that keeps the bloom hidden before the hit.
export function flightBloom(group,{flight,radii=[1.9,1.8,1.5],rise=.62,lobes=[7,5,4],strength=7,steps=[34,22,12],...rest}:BloomPart){
  const bloom=volume(group,{...rest,name:'Bloom',radii,density:'uniform float ending;\n'+smokeDensity(rest.detail.pick(...lobes)),tint:smokeTint,strength,steps,order:5})
  flight.carry(bloom,flight.hit)
  bloom.quaternion.identity()
  bloom.position.y+=rise
  return ()=>{bloom.visible=flight.uniforms.clock.value>flight.hit}
}

const lag=travel+`
vec3 surface(vec2 u){
  float at=min(flight.x,headAt(clock))-.03-u.y*(.2+.14*trait.x),age=clock-at;
  float open=smoothstep(-.03,.02,at)*sin(3.1416*pow(u.y,.55));
  vec3 way=wander(at*3.6+trait.y,trait.z)*wild*(.08+.9*age);
  float wide=(.12+1.25*age*trait.w)*open;
  vec3 p=flightAt(at)+way*vec3(.3,.35,.5);
  // The ribbon stands across the way, whichever way that is.
  vec3 side=flight.z>1.5?normalize(cross(flightAt(at+.01)-flightAt(at-.01)+vec3(0.,1e-5,0.),vec3(0.,0.,1.))):vec3(0.,1.,0.);
  p+=side*(u.x-.5)*wide;
  p.y+=.55*age+.5*age*age;
  p.z+=(u.x-.5)*wide*seat.x+seat.y*age;
  return p;
}
`
const lagPaint=`
uniform float clock;
uniform vec4 flight;
uniform vec3 deep,body;
vec4 paint(Hit h){
  float across=1.-abs(h.uv.x*2.-1.),id=h.trait.z,old=smoothstep(flight.x,flight.x+.45,clock);
  vec3 q=vec3(h.uv.x*2.4+id*9.,h.uv.y*5.-clock*4.,id*5.+clock);
  float n=strata(q+.9*lattice(q*1.4)),roll=1.-abs(2.*lattice(q*2.2+n)-1.);
  float a=smoothstep(.36+.3*old,.72,n+.3*across-.12)*across*(1.-.6*h.uv.y)*smoothstep(.1,.2,clock);
  vec3 col=mix(vec3(.02,.017,.018),vec3(.085,.072,.07),roll*(.35+.65*(1.-h.uv.x)));
  col+=mix(deep,body,.3)*.42*pow(max(0.,1.-h.uv.y*1.9),2.)*(1.-old)*(.35+n)*step(clock,flight.x+.03);
  return vec4(col,a*.72*(1.-old));
}
`
export function flightSmoke(group,{roll,wide=1,...rest}:FirePart & {wide?:number}){
  return surface(group,{...rest,name:'Smoke trail',columns:rest.detail.pick(8,5,3),rows:rest.detail.pick(36,22,12),shape:lag,paint:lagPaint,transparent:true,order:3,
    copies:copiesOf(rest.detail.pick(4,3,2),()=>[[roll.range(-.9,.9),roll.range(-.6,.6),0,0],[roll.next(),roll.next(),roll.next(),roll.range(.6,1.2)*wide]])})
}

// Motes bring their own time, so they take the way without the clock.
export const flightPast=flightHead.replace('clock,wild','wild')
const mote=flightPast+`
vec4 mote(float t){
  float id=trait.z,a=trait.x*6.2832;
  if(seat.w<.5){
    float q=t/(.06+.08*id);
    if(q>=1.)return vec4(0.);
    float r=(.35+1.1*trait.y)*(1.-q)*(1.-q);
    vec3 p=flightAt(0.)+vec3((id-.5)*1.3*(1.-q),cos(a+4.*q)*r,sin(a+4.*q)*r);
    return vec4(p,.018*smoothstep(0.,.3,q));
  }
  float born=seat.w<1.5?seat.x*flight.x:flight.x,age=(t-born)/trait.w;
  if(age<=0.||age>=1.)return vec4(0.);
  vec3 way=vec3(.8*(trait.y-.45),cos(a),sin(a));
  vec3 p=flightAt(seat.w<1.5?headAt(born):flight.x);
  float push=seat.w<1.5?.42:1.9*(.35+trait.y);
  p+=way*push*(1.+seat.y)*wild*(1.-exp(-3.*age))+.16*age*wander(age*.8+id,id*23.);
  p.y+=.3*age-(seat.w<1.5?.35:1.5)*age*age;
  p.y=max(p.y,.02);
  return vec4(p,mix(.009,.024,fract(id*13.))*(1.-age*age));
}
`
const speck=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  float core=pow(1.-r,1.8),cool=fract(vTrait.z*7.);
  return vec4(mix(mix(deep,body,cool),glow,core*.8)*(.5+1.2*core),core);
}
`

export function flightSparks(group,{roll,count=210,power=1,...rest}:FirePart & {count?:number,power?:number,detail:{copies:(count:number,minimum:number)=>number}}){
  return motes(group,{...rest,name:'Sparks',mote,speck,stretch:2.6,blending:AdditiveBlending,copies:copiesOf(rest.detail.copies(count,26),i=>
    [[Math.min(.99,.2+Math.floor(roll.next()*5)*.17+roll.range(0,.06)),power-1,0,i%6===0?0:i%6<3?1:2],[roll.next(),roll.next(),roll.next(),roll.range(.12,.42)]])})
}
