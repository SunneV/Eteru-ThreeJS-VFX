import {Group,Vector3} from 'three'
import {bodies,copiesOf,mark,volume} from '../../../../core/formKit/parts.js'
import {tornFire} from '../../../../core/formKit/tornFire.js'
import {groundBlow} from '../../../../core/formKit/groundBlow.js'
import {grit} from '../../../../core/matter/grit.js'
import {stoneGeometry,stoneSurface,stoneTones} from '../../../../core/matter/stone.js'
import {eased,frame,lamp,matter,scatter,structure} from '../matter.js'
import {ironBasin} from './basin.js'

export const plan=seed=>structure(seed,749,4,8)

// Metres along an inclined axis. The bend is fixed in the air so both the
// smoke and the chips left behind follow the original route of the stone.
const course=frame+`
uniform float uDistance;
vec2 bend(float s){
  float w=sin(.20944*clamp(s,0.,15.));
  return vec2(uDirection*w*.76,w*w*.57)*uPath;
}
float remaining(float t){
  float f=t/uHit;
  return 15.*(1.-.15*f-.85*f*f);
}
`

// A dark stone and its smaller satellites. A piece leaving the crust travels
// at its original speed and is quickly overtaken by the accelerating head.
const iron=course+`
void pose(inout vec3 p,inout vec3 n){
  float first=1.-step(.01,seat.z),s=max(0.,uT-seat.z);
  float chip=rush(s,2.4)*(1.-first);
  float y=mix(uDistance,remaining(seat.z)-s*(.35+seat.z*1.23),chip);
  float span=smoothstep(.0,.38,uT)*(1.-smoothstep(uHit-.024,uHit+.14,uT));
  float radius=1.47*uSize*span;
  if(first<.5)radius*=seat.w*chip*(1.-smoothstep(.42,.95,s));
  vec2 q=polar(seat.x)*(1.93+1.84*trait.y)*chip+bend(y);
  vec3 c=vec3(q.x,y,q.y);
  p*=radius;
  float roll=uT*(1.73+trait.x*.8)+seat.y;
  p.xy=spun(roll)*p.xy;
  p.yz=spun(roll*1.26)*p.yz;
  p+=c;
}
`
const crust=course+stoneSurface+`
vec4 paint(Hit h){
  vec3 n=normalize(cross(dFdx(h.pos),dFdy(h.pos))+1e-8);
  vec3 q=h.rest*1.82+uPattern;
  vec4 a=grit(q*1.45),b=grit(q*3.9+a.xyz);
  vec2 plates=broken(q+.61*(a.xyz-.5)+.19*(b.xyz-.5));
  float seam=exp(-plates.x*13.),ember=.73+.38*smoothstep(.4,2.3,uT);
  vec3 c=stoneLight(h.rest*1.75,h.trait.z,h.pos,n,.9,.44*ember,vec3(.18,-1.,-.3),1.75,uDeep,uBody,uGlow);
  float glow=seam*(.72+.57*b.w)*ember+.48*fresnel(n,h.view,3.);
  c+=(mix(uDeep,uBody,sat(glow*1.26))*glow+uGlow*.74*glow*glow)*uPower;
  return vec4(c,1.);
}
`

// One continuous field for the bow, burning wake and the tongues stripped
// from it. The sampling ellipsoid spans the entire flight, including the
// last of the fire going into the impact.
const mass=course+grit+`
float heat,fold;
float unionOf(float a,float b,float k){
  float h=max(k-abs(a-b),0.)/k;
  return min(a,b)-h*h*k*.25;
}
float density(vec3 p){
  vec3 q=p*vec3(3.35,12.4,3.35)+vec3(0.,7.5,0.);
  float s=q.y,x=s-uDistance,r=uSize*1.40;
  if(x < -1.92 || s>17.42 || s<-.39 || dot(p,p)>=.9801)return 0.;
  q.xz-=bend(s);
  // A rising parcel keeps its folds, then opens and cools, exposing soot.
  vec3 flow=vec3(q.x,q.y*.58-uT*2.7,q.z);
  vec4 g=grit(flow*1.53+uPattern),b=grit(flow*3.17+(g.yzw-.5)*1.75);
  float grain=g.x-.5+.54*(b.x-.5);
  float a=atan(q.z,q.x)*uCount+uDirection*(x*.47+uT*1.6);
  float rib=.5+.5*cos(a+2.9*(g.y-.5));
  float len=length(q.xz),age=sat(x/14.);
  float bow=length(vec2(len,x))-(1.14+.09*rib)*r;
  float width=r*(.94+.28*rib)*(1.-.88*age);
  float tail=max(len-width,-x+.28);
  float detail=.36+.83*smoothstep(-1.,1.,x);
  float k=unionOf(bow,tail,.63)+(grain*1.55-.31*rib)*detail;
  k+=.71*age+.58*smoothstep(14.55,17.4,s);
  float leave=smoothstep(uHit,uHit+.53,uT);
  k+=leave*(1.43+.75*g.z);
  // A last octave can move the density boundary by at most .12*1.55*1.19.
  if(k>.39)return 0.;
  #if OCTAVES > 1
    float fine=.24*(grit(flow*7.9+(b.yzw-.5)*1.52).y-.5);
    grain+=fine;
    k+=fine*1.55*detail;
  #endif
  float veil=(1.-smoothstep(-.33,.16,k))*smoothstep(-.42,.09,s)*(1.-smoothstep(.79,.99,length(p)));
  heat=.76-.64*age-.49*grain-.48*sat(len/r)+.29*rib-.52*leave;
  fold=.61*b.y+.39*g.z;
  // The head is a thin sheath. The far side occludes only where lit.
  return veil*(.53+.47*fold)*(.41+.59*smoothstep(.11,1.52,x))*smoothstep(.0,.52,uT);
}
vec3 tint(vec3 p,float d,float depth){
  float hot=heat+.54*(fold-.5)+.15*d;
  vec3 soot=vec3(.018,.012,.014)*(.55+fold);
  vec3 fire=mix(uDeep*.51,uBody*1.26,smoothstep(.42,.93,hot));
  fire=mix(fire,uGlow*1.53,smoothstep(.98,1.28,hot));
  return mix(soot,fire*uPower,smoothstep(.0,.37,hot))*(1.-.49*depth);
}
`

// The forward edge shears over the rim of the iron before breaking up.
// Every rib keeps an angular station on the plunging body.
const swept=course+`
vec3 wayOf(float v){
  float w=uT*(3.+trait.x)-4.5*v+seat.x;
  float x=-1.24*uSize+v*seat.y*(.94+.08*sin(w));
  float y=uDistance+x;
  float r=(.92+.76*rush(x+1.29*uSize,2.54)+.48*v*trait.z)*uSize;
  float a=seat.x+uDirection*(.54*sin(w*.81)*v+.37*uT+v*1.22*uPath);
  vec2 q=bend(y)+polar(a)*r+.36*vec2(sin(w*1.5),cos(w*2.1))*v*v;
  return vec3(q.x,y,q.y);
}
float girthOf(float v){return seat.z*(1.-.33*v);}
`
const sear=course+`
uniform float life,pattern;
float powerOf(vec4 a,vec4 b,float v){
  float y=uDistance-1.24*uSize+v*a.y;
  float live=smoothstep(.18,.58,uT)*(1.-smoothstep(uHit-.015,uHit+.32,uT));
  warm=-.097-.26*v+.14*(b.y-.5)+.17*(uPower-1.);
  return live*(1.-smoothstep(15.,18.,y))*(.68+.18*sin(uT*6.+a.x));
}
`

const shedding=course+`
vec4 mote(float clock){
  float t=clock*uDuration,birth=seat.x*uHit,age=t-birth;
  float f=age/(.66+.95*trait.x);
  if(f<0.||f>=1.)return vec4(0.);
  float y=remaining(birth)-age*(.93+2.*birth)*(.16+.96*trait.z)+1.16*(trait.y-.37);
  vec2 d=polar(TAU*floor(seat.z*uCount)/uCount+seat.y*.98);
  vec2 q=bend(y)+d*(.66+seat.w*.68+trait.z*rush(age,2.6)*2.11);
  vec3 p=vec3(q.x,y,q.y)+.41*age*wander(age*.56,seat.w*27.);
  float live=smoothstep(.0,.12,f)*(1.-smoothstep(.23,1.,f));
  return vec4(p,(.014+.039*pow(trait.w,3.))*live*smoothstep(.0,.74,y)*smoothstep(.0,.31,t)*(1.-smoothstep(uHit,uHit+.46,t)));
}
`

const warning=frame+grit+`
vec4 mark(vec2 p,float r,float a){
  float t=uT-uHit;
  vec4 q=grit(vec3(p*2.56,uPattern));
  float scatter=cos(a*uCount+uPattern)+.44*sin(a*22.+uPattern);
  float rim=r+.42*(q.x-.5)+.084*scatter;
  float age=max(0.,t);
  float hot=peak((rim-1.-rush(age,8.)*4.8)*4.)*step(0.,t)*exp(-age*3.22);
  float warm=peak((rim-1.6+1.18*min(0.,t))*5.)*peak(t*2.96);
  float crack=t>0.?broken2(p*1.61+q.xy*.56+uPattern).x:0.;
  float shed=step(0.,t)*rush(age,17.)*exp(-age*.68)*exp(-crack*14.);
  float a1=(hot+.47*warm+.71*shed)*(1.-smoothstep(5.1,6.7,r))*(1.-smoothstep(5.85,uDuration,uT));
  return vec4(mix(uDeep,uGlow,sat(a1*1.4))*uPower,sat(a1*1.36));
}
`

const afterglow=frame+`
vec4 mote(float clock){
  float t=clock*uDuration-uHit-seat.w*seat.w*1.17;
  if(t<=0.)return vec4(0.);
  float rise=trait.z*6.15+1.25,age=t/(1.+1.47*trait.y);
  vec2 d=polar(TAU*seat.z);
  vec2 q=d*(.44*seat.y+(1.1+4.63*trait.x)*rush(t,2.41));
  float y=.17+rise*t-4.9*t*t;
  float stay=smoothstep(0.,.04,t)*(1.-smoothstep(.65,1.,age))*smoothstep(-.36,.1,y);
  return vec4(q.x,max(.024,y),q.y,(.012+.036*seat.x*seat.x)*stay);
}
`

function descent(work){
  const {group,detail,own,uniforms,roll,recipe}=work,track=new Group()
  const axis=new Vector3(own.direction*[.38,.16,.51][own.layout],1,[-.3,.18,-.16][own.layout]*own.path).normalize()
  track.name='Plunge'
  track.quaternion.setFromUnitVectors(new Vector3(0,1,0),axis)
  track.position.y=.36
  group.add(track)
  const chips=copiesOf(1+own.count,i=>[[roll.range(0,6.283),roll.range(0,6.283),i?roll.range(.55,2.44):0,roll.range(.16,.33)],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const stone=bodies(track,{name:'Falling iron',uniforms:{...uniforms,...stoneTones('fire')},detail,copies:chips,
    geometry:stoneGeometry(detail.pick(8,5,2),recipe.seed),pose:iron,paint:crust})
  volume(track,{name:'Bow and wake',uniforms,detail,centre:[0,7.5,0],radii:[3.35,12.4,3.35],
    density:mass,tint:'',steps:[39,27,19],strength:5.4,order:4,sunk:true})
  const rows=Array.from({length:own.count*3},(_,i)=>[
    [i*6.283/(own.count*3),roll.range(4.5,8.9),roll.range(.31,.67),i],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const flame=tornFire(track,{name:'Shearing flame',rows,uniforms:{...uniforms,deep:uniforms.uDeep,body:uniforms.uBody,
    glow:uniforms.uGlow,pattern:uniforms.uPattern},detail,way:swept,power:sear,run:49,long:5.45,torn:1.04,soot:.64,steps:[42,24,12]})
  const shed=scatter({...work,group:track},'Shed sparks',[1990,1100,375],shedding)
  return {track,axis,stone,flame,shed}
}

export default function build(stage){
  const work=matter(stage,plan(stage.recipe.seed)),{detail,group,own,uniforms,roll,hit,power,duration}=work
  uniforms.uDistance={value:15}
  const {track,axis,stone,flame,shed}=descent(work),lake=ironBasin(work,axis)
  const front=mark(group,{name:'Pressure front',uniforms,detail,radius:7.3,paint:warning})
  const ejecta=scatter(work,'Crater sparks',[1430,720,260],afterglow)
  const impact=groundBlow(group,{roll,detail,take:duration,hits:hit,wide:.84*own.size,pace:.57,wall:false,
    reach:4.7*own.size*(.8+.2*power),uniforms:{...uniforms,prey:{value:new Vector3()},pattern:uniforms.uPattern,
      deep:uniforms.uDeep,body:uniforms.uBody,glow:uniforms.uGlow},matter:{dome:false,rubble:{count:detail.pick(74,51,51)},
      plume:{puffs:8+own.layout,rise:1.,char:2.9,cool:1.64,throw:1.3,twist:own.direction*.43}}})
  // Resolve the named layer once. A blast may supply its own smoke, in
  // which case its controller owns visibility for the entire take.
  const smoke=group.getObjectByName('Smoke of the crater')
  const p=new Vector3()
  return t=>{
    const f=t/hit,s=15*(1-.15*f-.85*f*f),a=Math.max(0,t-hit)
    uniforms.uDistance.value=s
    track.visible=t<hit+.55
    stone.visible=t<hit+.18
    flame.visible=t>.14&&t<hit+.36
    shed.visible=t<hit+.50
    // At most 1.17 s of launch delay and 1.58 s to fall below y=-.36.
    ejecta.visible=t>hit-.04&&t<hit+2.8
    // The smoke uses the take clock. The blast manages its own paced clock.
    if(smoke)smoke.visible=t>hit+.86&&t<duration-.11
    front.visible=t>hit-.82
    lake.visible=t>=hit&&t<duration
    const w=Math.sin(.20944*Math.max(0,s))
    p.set(own.direction*w*.76*own.path,Math.max(0,s),w*w*.57*own.path).applyQuaternion(track.quaternion)
    const powerAt=t<hit?eased(0,.39,t)*(23+12*f):58*Math.exp(-4.6*a)+16*Math.exp(-.91*a)+3.5*Math.exp(-.56*a)
    lamp(work,p.x,p.y+.61,p.z,powerAt,23)
    // The shared blast skips writing its slots while hidden. Give a hidden
    // slot a canonical state too, including a seek past its cooling time.
    if(t<hit||a>2.)impact(hit)
    impact(t)
  }
}
