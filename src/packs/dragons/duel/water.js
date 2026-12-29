import {Vector3} from 'three'
import {BOLTS_AT} from './wards.js'
import {COMETS} from './feathers.js'
import {WAVES,ageOf,lastsOf,swellHeight} from '../../../core/matter/swell.js'
import {HITS,SHOTS,birdAt,clashAt,dragonAt,middle,pastAt,sweptAt} from './flights.js'
import {PILLAR} from './course.js'
import {BAR,DUEL,PITCH,eased,mix} from './score.js'

// Everything that throws up the lake, as one list of columns: the lines both
// mages send over it, what falls into it, the wake of every beam, and the crowns
// of the great blows. kind 0 burns, 1 is lit by the storm, 2 is water.
const {lines,meetsA,sweeps,swept,crash,widens,gears,bursts,reborn,bird,dragon,five,storms,winds,above,last,one}=DUEL
// A shot is at its goal after so many seconds: on that very picture the lake answers.
export const FLIES=.07
export const LINES=[0,1,2].map(k=>lines+BAR*k)
// The way of line `k` of side `s`: straight, in a bow, and as two waves.
export const lineAt=(k,s,u,out)=>{const x=(s?1:-1)*mix(PITCH-2.4,.5,u);return out.set(x,0,k===0?1.2:k===1?1.2+(s?-1:1)*7*Math.sin(u*Math.PI):1.2+3.2*Math.sin(u*9+s*1.6)*(1-u))}
export function waterList(roll,{strikes=[],bolts=[]}){
  const list=[],p=new Vector3(),q=new Vector3()
  const add=(t,x,z,high,wide,kind,lasts)=>list.push({t,x,z,high,wide,kind,lasts})
  const crown=(t,x,z,many,r,high,wide,kind,lasts)=>{const a0=roll.range(0,6.2832);for(let i=0;i<many;i++){const a=a0+i/many*6.2832+roll.range(-.12,.12),far=r*roll.range(.88,1.14);add(t+roll.range(0,.07),x+Math.cos(a)*far,z+Math.sin(a)*far,high*roll.range(.7,1.25),wide*roll.range(.8,1.2),typeof kind==='function'?kind(Math.cos(a)):kind,lasts*roll.range(.85,1.1))}}
  const halves=x=>x<0?0:1
  BOLTS_AT.forEach((t,i)=>add(t+.03,-PITCH+roll.range(2.6,4.4),roll.range(-2.5,2.5),roll.range(2,3.6),.7,1,.7))
  COMETS.forEach(t=>add(t+.03,PITCH-roll.range(2.8,4.4),roll.range(-2.5,2.5),roll.range(2,3.6),.8,0,.8))
  LINES.forEach((t,k)=>{for(const s of [0,1])for(let i=0;i<9;i++){const u=(i+.5)/9;lineAt(k,s,u,p);add(t+.10+.66*u,p.x,p.z,mix(2.4,5.2,u)*(1+.25*k),mix(.7,1.15,u),s,.85)}add(t+.80,0,1.2,7+2*k,1.8,2,1.1)})
  crown(meetsA,0,1.2,7,2.6,6,1.4,halves,1.2);add(meetsA,0,1.2,13,2.6,2,1.5)
  crown(bird+.05,-PITCH,1,6,6,6,1.5,0,1.1);crown(dragon+.05,PITCH,1,6,6,6,1.5,1,1.1)
  // What falls out of the sky.
  strikes.forEach((m,i)=>add(m.t,m.x,m.z,roll.range(4,9),roll.range(.9,1.6),i%3?0:2,roll.range(.6,.95)))
  bolts.forEach(b=>add(b.t+.04,b.x,b.z,roll.range(9,17),roll.range(1.4,2.4),1,roll.range(.8,1.1)))
  // The needle draws a line: the lake goes off where it is, not behind it.
  for(let t=sweeps+.1;t<swept;t+=.115){sweptAt(t,p);add(t,p.x,p.z,roll.range(8,17),roll.range(1.3,2.1),1,roll.range(.8,1.05))}
  for(const {s,from} of SHOTS)[FLIES,.17,.27,.37,.47].forEach((d,i)=>{pastAt(s,from+d,p);if(p.y>=.6)return;add(from+d,p.x,p.z,i?roll.range(11,17):27,i?roll.range(1.9,2.8):3.6,s,i?1:1.4);if(!i)crown(from+d,p.x,p.z,7,4.5,9,1.8,s,1.1)})
  for(const [t,k] of HITS){middle(t,p);if(p.y<13&&t!==crash){add(t+.06,p.x,p.z,17*k,4.5,2,1.5);crown(t+.12,p.x,p.z,8,7,7,1.6,halves,1.1)}}
  middle(crash,p)
  add(crash,p.x,p.z,40,7,2,2.3);crown(crash+.03,p.x,p.z,9,7.5,24,3.4,halves,1.9);crown(crash+.26,p.x,p.z,12,17,12,2.4,2,1.5)
  // The hollow closes and throws up what is left of the blow.
  add(crash+1.75,p.x,p.z,24,4.6,2,2.4);crown(crash+1.9,p.x,p.z,5,3,11,1.8,2,1.8)
  // The strain above digs itself into the water.
  for(let t=widens+.4;t<bursts-.6;t+=.4){const a=t*2.1,r=roll.range(4,15);add(t,Math.cos(a)*r,-12+Math.sin(a)*r,roll.range(5,10)*(t>gears?1.7:1),roll.range(1.3,2.1),Math.round(t*2.5)%2,1)}
  crown(bursts+.16,0,-12,12,22,26,3.8,halves,2);crown(bursts+.42,0,-12,14,42,15,3,2,1.8)
  // She comes back out of the lake.
  birdAt(reborn,q);add(reborn-.10,q.x,q.z,58,7,0,2.6);crown(reborn-.04,q.x,q.z,9,8,20,3,0,1.5);crown(reborn+.2,q.x,q.z,10,18,7,2,0,1.1)
  return list.filter(c=>Number.isFinite(c.x)).sort((a,b)=>a.t-b.t)
}

// What bends the lake, as [second, x, z, width, depth]: every blow, every shot
// that ends in it, and the wake of those that fly low over it.
function strokesOf(strikes,bolts){
  const list=[],p=new Vector3(),add=(t,q,wide,deep)=>list.push([t,q.x,q.z,wide,deep])
  LINES.forEach((t,k)=>add(t+.80,p.set(0,0,1.2),1.6,.45+.2*k))
  add(meetsA,p.set(0,0,1.2),3,1.2);add(bird,p.set(-PITCH,0,-3),5,1.5);add(dragon,p.set(PITCH,0,-3),5,1.5)
  strikes.forEach(m=>add(m.t,m,1.7,.6));bolts.forEach(b=>add(b.t,b,2.1,.8))
  for(let t=sweeps+.1;t<swept;t+=.34)add(t,sweptAt(t,p),2.7,1.3)
  for(const {s,from,to} of SHOTS)for(const [t,wide,deep] of [[from+FLIES,4.4,2.6],[to-.12,3,1.3]])if(pastAt(s,t,p).y<.6)add(t,p,wide,deep)
  for(const [t,k] of HITS){middle(t,p);if(t!==crash&&t<last&&p.y<34)add(t,p,8.5,2.4*Math.min(1.4,k)*(1-p.y/36))}
  add(crash,middle(crash,p),12,6)
  for(let t=widens+.6;t<bursts-.4;t+=.8)add(t,p.set(Math.cos(t*2.1)*9,0,-12+Math.sin(t*2.1)*9),3.4,.9)
  add(bursts+.03,clashAt(bursts,p),18,7)
  // She lifts the lake before she breaks through it.
  add(reborn-.35,birdAt(reborn,p),5.6,-2.3)
  for(let t=bird+1;t<last;t+=.42)for(const at of [birdAt,dragonAt]){at(t,p);if(p.y<11&&(at===birdAt||t>dragon+1))add(t,p,3.1,.85*(1-p.y/11))}
  // The last light touches the lake with one ring.
  add(one,p.set(0,0,2),2.6,.62)
  return list.sort((a,b)=>a[0]-b[0])
}
// How high the lake lifts what floats at a place: the great blows alone, their
// ring runs out to the shore and passes under both mages.
let great
export function rideAt(T,x,z){
  const p=new Vector3();great??=[[meetsA,0,1.2,3,1.2],[crash,middle(crash,p).x,p.z,12,6],[bursts+.03,clashAt(bursts,p).x,p.z,18,7],[reborn-.35,birdAt(reborn,p).x,p.z,5.6,-2.3]]
  const high=swellHeight(great.filter(([t,,,wide])=>T>t&&T-t<lastsOf(wide)).map(([t,wx,wz,wide,deep])=>[wx,wz,T-t,wide,deep]),x,z)
  return 2.4*Math.tanh(high/2.4)
}
// (T, places where something strikes it right now) => {waves, dents} for the
// stage, see stillWater.js: the strongest that are still felt.
export function lakeOf({strikes=[],bolts=[]}){
  const all=strokesOf(strikes,bolts),p=new Vector3()
  return (T,now=[])=>{
    const waves=[],dents=now.map(c=>[c.x,c.z,1.5+c.wide*.5,.5+.42*c.wide])
    for(const [t,x,z,wide,deep] of all){if(t>T)break;const age=T-t;if(age<lastsOf(wide))waves.push([x,z,age,wide,deep,Math.abs(deep)*Math.exp(-.24*ageOf(age,wide))])}
    waves.sort((a,b)=>b[5]-a[5]);waves.length=Math.min(WAVES,waves.length)
    // Their wings press it down, the whirl draws it up.
    for(const at of [birdAt,dragonAt])if(T>(at===birdAt?bird:dragon)+.6&&T<last){at(T,p);if(p.y<10)dents.push([p.x,p.z,5.5,.75*(1-p.y/10)])}
    const drawn=Math.max(eased(storms+.6,storms+2.4,T)*(1-eased(bursts,bursts+1,T)),eased(winds-1.6,winds-.2,T)*(1-eased(above+.6,above+1.8,T)))
    if(drawn>.01)dents.unshift([PILLAR[0],PILLAR[1],8,-2.6*drawn])
    return {waves,dents}
  }
}
