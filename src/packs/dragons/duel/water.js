import {Vector3} from 'three'
import {BOLTS_AT} from './wards.js'
import {COMETS} from './feathers.js'
import {HITS,SHOTS,birdAt,middle,pastAt,sweptAt} from './flights.js'
import {BAR,DUEL,PITCH,mix} from './score.js'

// Everything that throws up the lake, as one list of columns: the lines both
// mages send over it, what falls into it, the wake of every beam, and the crowns
// of the great blows. kind 0 burns, 1 is lit by the storm, 2 is water.
const {lines,meetsA,sweeps,swept,crash,widens,gears,bursts,reborn,bird,dragon}=DUEL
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
  // The needle draws a line that goes off behind it.
  for(let t=sweeps;t<swept;t+=.115){sweptAt(t,p);add(t+.34,p.x,p.z,roll.range(8,17),roll.range(1.3,2.1),1,roll.range(.8,1.05))}
  for(const {s,from} of SHOTS)for(const d of [.16,.28,.40]){pastAt(s,from+d,p);if(p.y<.6)add(from+d+.08,p.x,p.z,roll.range(15,24),roll.range(2.2,3.2),s,1.2)}
  for(const [t,k] of HITS){middle(t,p);if(p.y<13&&t!==crash){add(t+.06,p.x,p.z,17*k,4.5,2,1.5);crown(t+.12,p.x,p.z,8,7,7,1.6,halves,1.1)}}
  middle(crash,p)
  add(crash,p.x,p.z,40,7,2,2.3);crown(crash+.03,p.x,p.z,9,7.5,24,3.4,halves,1.9);crown(crash+.26,p.x,p.z,12,17,12,2.4,2,1.5)
  // The strain above digs itself into the water.
  for(let t=widens+.4;t<bursts-.6;t+=.4){const a=t*2.1,r=roll.range(4,15);add(t,Math.cos(a)*r,-12+Math.sin(a)*r,roll.range(5,10)*(t>gears?1.7:1),roll.range(1.3,2.1),Math.round(t*2.5)%2,1)}
  crown(bursts+.16,0,-12,12,22,26,3.8,halves,2);crown(bursts+.42,0,-12,14,42,15,3,2,1.8)
  // She comes back out of the lake.
  birdAt(reborn,q);add(reborn-.10,q.x,q.z,58,7,0,2.6);crown(reborn-.04,q.x,q.z,9,8,20,3,0,1.8);crown(reborn+.2,q.x,q.z,10,18,9,2,2,1.4)
  return list.filter(c=>Number.isFinite(c.x)).sort((a,b)=>a.t-b.t)
}

