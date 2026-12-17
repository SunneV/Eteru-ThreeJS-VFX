// Shots are evaluated in the renderer's local coordinates. No interpolation
// state survives a seek, camera switch, hit-point change or capture.
import {shotPlan,positionAt,flightProgress,guided,blades,hasTarget,wallCenter} from '../effects/ballistics/plan.js'
import {score} from '../packs/siege/score.js'
import {contacts} from './events/index.js'
import {windAt} from './engine.js'

const {sin,cos,PI,max,min,exp,abs}=Math,tau=2*PI
const clip=u=>min(1,max(0,u))
const step=(u,a,b)=>clip((u-a)/max(.000001,b-a))
const smooth=u=>u*u*(3-2*u)
const ease=(u,a,b)=>smooth(step(u,a,b))
const mix=(a,b,u)=>a+(b-a)*u
const blend=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)]
const weighted=(u,k)=>mix(u,smooth(u),min(1,.35+.65*k))
const air=(s,t)=>Number.isFinite(s.direction+s.gusts+s.wind)?windAt(s,t):[0,0]
const center=[0,2.52,0]
export const isBattle=s=>s.kind==='siege'||s.viewMode==='cinema'&&
  (s.kind==='volley'||s.kind==='bastion'&&s.shieldMode!=='still')

function rail(aim,yaw,up,r,lens,bank=0,rush=0){
  const eye=[aim[0]+r*sin(yaw),aim[1]+up,aim[2]+r*cos(yaw)]
  return {eye,aim,lens,bank,half:Math.hypot(up,r)*Math.tan(lens*PI/360),rush}
}
function rows(items){
  // Zero-interval shots and fast salvos often share a contact marker.
  const list=[]
  for(const entry of items){
    if(entry&&entry[0]<1&&(!list.length||entry[0]-list.at(-1)[0]>.0001))list.push(entry)
  }
  return list
}

// The default formation uses an analytical flight path rather than control
// points. The expressions mirror travel() in the instanced volley shader.
export function flightPoint(s,path,seconds,wx=0,wz=0){
  const t=flightProgress(step(seconds,path.launch,path.hit),s)
  const chaos=s.turbulence??1
  if(guided(s))return positionAt(path,t,wx,wz,chaos)
  const {i,angle}=path,v=s.variant??0,n=s.count??1,b=n>1?2*i/(n-1)-1:0
  const pat=s.pattern,c=4*t*(1-t),lift=.88+.16*(v%5)
  let x,y,z
  if(blades(s)){
    const row=i>=5?1:0,cols=row?n-5:min(5,n)
    const offset=i-row*5-.5*(cols-1),pitch=offset/max(1,.5*(cols-1))
    const span=offset*min(1.71,6.42/max(1,cols-1))
    let target=2.73*b-.83,height=.29+.57*abs(sin(angle)),depth=1.71
    if(pat==='line')target=-.41+1.36*b
    if(pat==='helix'){target=-1.32;height=.19;depth=1.76}
    if(pat==='rain')target=span-1.47
    if(pat==='swarm')target=.34*b
    if(pat==='orbit')target=-2.24*b
    x=mix(span,target,t)-c*(.54+.19*cos(angle))
    y=mix((n>5?3.88-row*1.83:3.31)-.42*pitch*pitch,height,t)+c*.26
    z=mix(-1.58+.21*abs(pitch),depth,t)
    const a=angle+t*tau*1.4
    if(pat==='helix'){x+=cos(a)*c*.54;y+=sin(a)*c*.54}
    if(pat==='swarm'||pat==='orbit'){x+=cos(a)*c*.48;z+=sin(a)*c*.48}
  }else if(pat==='line'){
    x=mix(-3.21,3.08,t);y=mix(1.84,.39,t)+lift*c+b*(.97-.48*t);z=sin(angle)*.52
  }else if(pat==='helix'){
    const a=angle+t*tau*(1.15+.16*(v%4)),r=.6+.49*c
    x=mix(-3.13,3.11,t);y=1.87+.64*c+r*sin(a);z=r*cos(a)
  }else if(pat==='rain'){
    x=max(-3.84,min(3.84,2.94*b-1.42*(1-t)+.67*c))
    y=5.38*(1-t)+.19+.26*c;z=.99*sin(angle)+.48*cos(angle+2.2*t)*c
  }else if(pat==='swarm'){
    const a=angle+t*5.7
    x=mix(-3.01,2.93,t)+.45*sin(a*1.63)*c
    y=mix(2.36,1.39,t)+.7*c+sin(a)*(1-t)*1.62;z=cos(a)*1.62*(1-t)
  }else if(pat==='orbit'){
    const a=angle-2.95*ease(t,0,.61),r=1.81*(1-ease(t,.22,1))
    x=cos(a)*r+mix(-.75,2.48,ease(t,.13,1));y=mix(2.42,.84,ease(t,.16,1))+sin(a)*r
    z=sin(a+.83)*.72*c+.4*b
  }else{
    x=mix(-3.17,3.01,t)-.21*abs(b)*t
    y=1.77+lift*c+(1.46*t+.26)*b;z=(.24+.86*t)*sin(angle)
  }
  const drift=(.014+.007*(v%3))*t*t+.029*c
  return [max(-3.92,min(3.92,x+wx*drift)),y+chaos*.071*sin(8.7*t+i*13+v)*c,
    max(-1.97,min(1.97,z+wz*drift))]
}

function volleyShots(s){
  const paths=shotPlan(s),first=paths[0],last=paths.at(-1),d=s.duration
  const target=hasTarget(s),gate=blades(s)
  const breach=contacts(s).find(e=>e.breach)
  const a=first.launch/d,b=first.hit/d
  return rows([
    gate?[0,'Gate reveal']:target?[0,'Line of fire']:[0,'Caster view'],
    [a,gate?'Blade release':'Side launch'],
    [mix(a,b,.42),s.pattern==='rain'||s.pattern==='cascade'?'Diving pursuit':'Flight tracking'],
    [b,target?'Shield close-up':'Impact angle'],
    breach&&[breach.at,'Breach close-up'],
    last.passes&&[last.hit/d,'Through the breach'],
    [mix(last.hit/d,1,.26),'Salvo pullback']
  ])
}
function volleyFrame(s,p,seconds){
  const paths=shotPlan(s),first=paths[0],last=paths.at(-1),count=paths.length
  const t=p*s.duration,k=s.smoothing??.68
  const [wx,wz]=air(s,seconds)
  const wall=hasTarget(s),gate=blades(s)&&!guided(s),rain=s.pattern==='rain'||s.pattern==='cascade'
  const unitary=count===1
  const wide=gate||rain||s.pattern==='pincer'
  const charge=weighted(step(t,0,first.launch),k)
  const leg=step(t,first.launch,first.hit)
  const chase=weighted(leg,k)
  const spread=clip((count-1)/7)
  const head=flightPoint(s,first,t,wx,wz)
  const cloud=flightPoint(s,paths[Math.floor(count*.5)],t,wx,wz)
  const tip=blend(head,cloud,(wide?.52:.29)*spread)
  const end=flightPoint(s,first,first.hit,wx,wz)
  const shots=contacts(s),breach=shots.find(h=>h.breach)
  const side=gate?-.51:rain?.22:wall?-.59:-.38
  if(t<first.hit){
    // Establish the two sides. Once released, retain a small lead in
    // front of the head so the incoming surface is visible by arrival.
    const tipLock=(unitary?.95:wide?.56:.71)*charge*(wall?.54+.46*chase:1)
    const aim=blend(center,tip,tipLock)
    const rush=ease(leg,.42,.89)
    const pull=sin(PI*chase)
    const lens=39-5*charge+5.6*chase
    const lead=blend(aim,end,(.075+.16*chase)*pull)
    const yaw=side*(.4+charge*.71)-.22*pull+(wall?.13:.49)*chase
    const h=rain?3.7-3.1*charge+4.83*chase:gate?1.49-1.93*charge+4.1*chase:2.1-.85*charge+1.14*pull-1.55*chase
    const radius=14.52-charge*(unitary?6.28:wide?2.16:3.34)-pull*(unitary?1.18:1.55)+rush*1.21+(wall?1.75*(1-chase):0)
    return rail(lead,yaw,h,radius,lens,(rain?-.074:.064)*pull,.67*rush)
  }
  const tail=step(t,last.hit,s.duration)
  const reveal=ease(tail,.26,1)
  const contact=step(t,first.hit,last.hit+first.base*.064)
  const shock=1-exp(-max(0,t-first.hit)*5)
  if(wall){
    // Track the centre of recent hits, never an index in a list of
    // simultaneous shots. The camera can glide across a fan or a rake.
    const point=[0,0,0]
    let total=0
    for(const ev of shots){
      const offset=ev.at*s.duration-t,weight=exp(-abs(offset)*(offset>0?7:3))*ev.power
      if(ev.point){for(let j=0;j<3;j++)point[j]+=ev.point[j]*weight;total+=weight}
    }
    const a=total>.00001?point.map(x=>x/total):wallCenter
    const breakAt=breach?breach.at*s.duration:1e6
    const lock=ease(t,breakAt-.25,breakAt)*(1-ease(t,breakAt+.03,breakAt+.42))
    const exit=last.passes?ease(t,breakAt,last.hit+.1):0
    const aim=blend(blend(wallCenter,a,.4+.25*lock),center,reveal)
    // The undamaged surface normal is (-.6,0,.8). Cross that line only
    // after the fracture, so the final shots disappear behind the wall.
    const yaw=-.84+.37*contact+.46*exit-.25*reveal
    const h=.71+1.68*shock+.97*reveal-.89*lock
    const radius=8.09+1.44*shock+4.5*reveal-1.27*lock
    return rail(aim,yaw,h,radius,42+3*lock,-.046*(1-shock),.33*lock+.22*(1-shock))
  }
  const floor=rain||gate||s.pattern==='line'
  const aim=blend(blend(end,center,.14+spread*.46),center,reveal)
  aim[1]=max(floor?1.25:1.6,aim[1])
  return rail(aim,.39-.3*contact-.25*reveal,1.2+shock*(floor?3.1:1.72)+reveal*1.63,
    8.18+spread*2.35+shock*1.48+4.17*reveal,42,-.036*(1-shock),.32*(1-shock))
}

const scores=new Map()
function readScore(s){
  if(!scores.has(s.variant))scores.set(s.variant,score(s.variant))
  return scores.get(s.variant)
}
// Match the flight() curve in the siege shader, including its world-space
// wind displacement. Concurrent trajectories share a weighted centre.
function siegeFocus(s,p,time){
  const {paths}=readScore(s),[wx,wz]=air(s,time)
  let total=0,x=0,y=0,z=0
  for(let i=0;i<paths.length;i++){
    const line=paths[i],{from,to,a,b,arc,curl,bank}=line
    const delay=max(from-p,p-to,0)
    if(delay>.14)continue
    const k=step(p,from,to),weight=exp(-delay*38)*Math.sqrt(line.width)
    const e=4*k*(1-k),angle=tau*(k*curl+.195*i)
    x+=weight*(mix(a[0],b[0],k)+wx*.023*.49*e)
    y+=weight*(mix(a[1],b[1],k)+e*(arc+sin(angle)*abs(curl)*.63))
    z+=weight*(mix(a[2],b[2],k)+e*(bank+cos(angle)*abs(curl)*.63+wz*.027*.48))
    total+=weight
  }
  return total>.001?[x/total,y/total,z/total]:s.cine.origin
}
const siegeMoves=[
  'Shield interception','Battery crossing',
  'Overhead target','Mirror relay',
  'Seal puncture','Relay tracking',
  'Through the gate','Core approach'
]
function siegeShots(s){
  const {cine,hinge}=readScore(s)
  return rows([[0,'Establishing shot'],[cine.launch,'Payload pursuit'],
    [hinge,siegeMoves[Math.floor(s.variant/5)]],[cine.hit,'Impact cut'],[cine.wave,'Pullback']])
}
function siegeFrame(s,p,seconds){
  const {cine:c,hinge}=readScore(s)
  const group=Math.floor(s.variant/5)
  const setup=ease(p,0,c.launch),leg=step(p,c.launch,hinge),transfer=ease(p,hinge,c.hit)
  const flip=s.variant%2?-1:1
  const centerShot=group===1||group===3||group===5||group===7
  const track=siegeFocus(s,p,seconds)
  const start=blend(center,track,(centerShot?.36:.68)*setup)
  const speed=sin(PI*leg)**2
  if(p<hinge){
    const high=group===2?3.68:group===4?-.5:1.45
    return rail(start,flip*(-.34-.18*setup+.43*leg),2.52+(high-2.52)*setup+.47*speed,
      15.26-(centerShot?1.82:4.08)*setup,39+4*leg,.05*flip*speed,.46*speed)
  }
  if(p<c.hit){
    const lock=ease(p,max(hinge,c.hit-.09),c.hit)
    const switchBack=group===0||group===4
    const aim=blend(blend(center,track,switchBack?.74:.4),c.focus,lock*.65)
    const tilt=[-.76,.41,.69,-.27,-.54,.18,.52,-.65][group]
    const height=group===2||group===5?4.7:group===6?-.12:1.71
    return rail(aim,tilt*(1-transfer*.66),height+2*sin(PI*transfer),
      (switchBack?8.66:12.81)+2.38*transfer,44-.8*transfer,flip*.039*(1-transfer),.48*sin(PI*transfer))
  }
  const pull=1-exp(-(p-c.hit)*9.3),rise=ease(p,c.hit,c.wave+.11),tail=ease(p,c.wave,1)
  const aim=blend(c.focus,center,pull)
  aim[1]=max(1.25,aim[1])
  return rail(aim,flip*(.48-.34*rise+.16*tail),1.16+4.03*rise+1.38*tail,
    8.17+6.6*pull+1.36*tail,51-10*rise,-.051*flip*(1-rise),.71*sin(PI*rise))
}

function bastionShots(s){
  if(s.shieldMode==='raise')return [[0,'Shield base'],[.24,'Full silhouette'],[.8,'Fade-out']]
  if(s.shieldMode==='powered'||!contacts(s).length)return [[0,'Full shield'],[.33,'Surface glide'],[.72,'Return']]
  return [[0,'Shield profile'],[.19,'Target approach'],[.36,'Impact close-up'],
    [.54,s.shieldMode==='break'?'Shattering glass':'Pulse propagation'],[.8,'Pullback']]
}
function bastionFrame(s,p){
  const sign=(s.variant%2?-1:1)
  const impact=contacts(s).length>0
  const build=s.shieldMode==='raise'
  const shape=[1,2,6,9,10,11,15,21,24,30,37].includes(s.variant)
  const arc=sin(PI*p)**2
  const approach=impact?ease(p,.19,.36)*(1-ease(p,.405,.68)):0
  const close=build?ease(p,.015,.24)*(1-ease(p,.7,.98)):arc
  const dome=s.variant===3||s.variant===34,seal=s.variant===0
  // A hemisphere projects the impact several metres in front of its
  // centre. Frame that curved surface and keep the pressure ring in view.
  const aim=[approach*(s.impactX??0)*1.32,
    2.66+approach*((s.impactY??0)*1.36+(dome||seal?.16:0)),dome?1.09*approach:0]
  if(build)aim[1]-=1.57*(1-ease(p,0,.22))
  const height=shape?3.1:dome&&impact?3.47:1.18
  return rail(aim,.33*sign*sin(tau*p)*(impact?1.21:.71),1.91+(height-1.91)*close-(dome?.54:1.32)*approach,
    13.12-1.37*close-(dome?.97:seal?2.36:3.46)*approach,38+.86*close)
}

export function battleShots(s){
  return s.kind==='volley'?volleyShots(s):s.kind==='siege'?siegeShots(s):bastionShots(s)
}
export function battleFrame(s,p,t){
  return s.kind==='volley'?volleyFrame(s,p,t):s.kind==='siege'?siegeFrame(s,p,t):bastionFrame(s,p)
}
export function battleLight(s,p,seconds){
  const t=s.duration*p
  let point,power=0
  if(s.kind==='volley'){
    const paths=shotPlan(s)
    const path=paths.find(line=>line.hit>=t&&!line.passes)||paths.at(-1)
    const [wx,wz]=air(s,seconds)
    point=flightPoint(s,path,t,wx,wz)
    power=9*ease(t,0,paths[0].launch)*(1-ease(t,paths.at(-1).hit,s.duration))
  }else if(s.kind==='siege'){
    point=siegeFocus(s,p,seconds)
    power=(5+13*ease(p,0,s.cine.launch))*(1-ease(p,s.cine.hit,.92))
  }else if(contacts(s).length){
    point=[2*(s.impactX||0),2.73+2*(s.impactY||0),1]
    power=5
  }else return null
  let x=0,y=0,z=0,weight=0
  for(const e of contacts(s)){
    const age=t-e.at*s.duration
    if(age<0||age>1.3)continue
    const energy=exp(-age*5)*e.power
    const hit=e.point||(s.kind==='volley'?flightPoint(s,shotPlan(s)[e.index],t,...air(s,seconds)):point)
    x+=energy*hit[0];y+=energy*hit[1];z+=energy*hit[2];weight+=energy
  }
  if(weight>.0001)point=blend(point,[x/weight,y/weight,z/weight],min(1,weight*3))
  point=[point[0],max(.84,point[1]),point[2]]
  return {point,power:(power+32*min(1.75,weight))*(s.loop?1:1-ease(p,.91,1)),reach:10+2*min(1,weight)}
}

// A legacy arrow's scene node is only updated at the effect cadence. Evaluate
// its exact analytical path for the camera between poses. The parent applies
// all editor transforms and the caller's own object hierarchy.
export function arrowAnchor(s,subject,seconds,target){
  if(!subject.parent||subject.name!=='Flight anchor')return subject.getWorldPosition(target)
  const seed=s.seed??s.id
  function hash(x){const value=sin(68.138*x+seed*.671)*31337.375;return value-Math.floor(value)}
  const clock=seconds/(2.32+hash(47)*.44)
  const bounce=[378,392,484,686].includes(s.id)
  const hit=[361,380,401,403,511,530,554,582,601,774].includes(s.id)?.42:.79
  const u=clip(clock/hit)
  const f=bounce?(clock<.19666667?clock/.59:clock<.86333333?1/3+(clock-.19666667)*.5:2/3+(clock-.86333333)/.41):
    (u*.82+.18*u*u)*.89+max(clock-hit,0)*1.3
  const [wx,wz]=air(s,seconds/((s.rate??1)*(s.energy??1)))
  const height=bounce?abs(sin(tau*f*1.5))*(2.99-.89*f)-.9:sin(PI*f)*(1.12+.55*hash(7))
  target.set((f-.5)*6.92,1.31+height+.018*wx*f,.41*sin(tau*f)+wz*f*.11)
  return subject.parent.localToWorld(target)
}
