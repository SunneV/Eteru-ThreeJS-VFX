import {Matrix4,Quaternion,Vector3} from 'three'
import {spline} from '../../shared/showFlight.js'

// The round of the phoenix: it throws itself off the spot, tears round the
// valley with one wing towards the ground, pulls up and shoots into the sky,
// where it stops dead. Where it is comes from a course, how it lies in the air
// from its weight: the air under its wings has to carry it and to push it round
// the turn, so it leans as far as its speed asks for.
// Marks of a course: metres aside, height over the start and metres ahead. The
// versions take it round the far side of the valley and close past the lens,
// the other way round, or in an eight through the middle.
const courses=[
  [[0,0,0],[-1.6,1.6,-2.6],[-6.4,5.4,-9.5],[-6.6,8.6,-21],[4.6,7.2,-28],[17.6,5.0,-20],[21,3.9,-5],[14.4,3.5,8.4],[3.2,3.6,13.4],[-5.2,5.2,8.6],[-4.6,9.4,2.2],[-1.6,14.6,-.2]],
  [[0,0,0],[1.7,1.4,2.2],[8.6,3.6,7.8],[18.4,4.4,1.6],[19.4,5.6,-12],[9.6,8.2,-24.6],[-5.6,7.6,-25],[-16.4,5.2,-12.4],[-14.6,3.9,1.8],[-6.6,4.4,8.0],[-.6,8.8,5.0],[.6,14.6,1.0]],
  [[0,0,0],[-2.2,1.5,-1.7],[-9.8,4.8,-6.8],[-19.2,5.8,-15.6],[-15.4,5.2,-25],[-3.6,4.6,-19.6],[4.4,4.0,-7],[10.6,3.7,3.6],[6.2,3.7,11.6],[-3.4,5.2,9.6],[-4.6,9.6,2.8],[-1.6,14.6,.2]]
]
export const RATE=120
const ease=x=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u)}
const Y=new Vector3(0,1,0),basis=new Matrix4(),a1=new Vector3(),b1=new Vector3(),c1=new Vector3()
// {heading, climb}: which way round, which course. from, to: seconds in which
// it flies, low, top: height of start and stop, wide: how much of the round
// there is room for. Gives {place(T,out), turn(T,out), fast(T)}, place
// without the heave of its strokes.
export function birdRound({heading,climb=0,wide=1},{from,to,low,top}){
  const rest=top-low,marks=[...courses[climb].map(([x,y,z])=>[x*heading*wide,y*(.5+.5*wide),z*wide]),[0,rest*.90,0],[0,rest,0]]
  const long=[0];marks.forEach((m,i)=>{if(i)long.push(long[i-1]+Math.hypot(...m.map((v,k)=>v-marks[i-1][k])))})
  const ways=[0,1,2].map(k=>spline(long,marks.map(m=>m[k]))),all=long.at(-1),span=to-from,n=Math.ceil(span*RATE)+1,place=[],turn=[],speed=[]
  const at=(s,out)=>{let i=0;while(i<long.length-2&&long[i+1]<s)i++;return out.set(ways[0](i,s),low+ways[1](i,s),ways[2](i,s))}
  // It breaks away, is fastest low over the ground and in the climb, and has
  // the last two metres to stop.
  const pace=s=>Math.min(1,.10+Math.sqrt(s/(all*.075)))*(.86+.14*ease((s/all-.3)/.3)+.22*ease((s/all-.80)/.1))*Math.min(1,.03+Math.sqrt((all-s)/2.2))
  const fine=1600,when=[0];for(let i=1;i<=fine;i++)when.push(when[i-1]+1/pace((i-.5)/fine*all))
  for(let i=0,j=0;i<n;i++){
    const t=Math.min(1,i/RATE/span)*when[fine]
    while(j<fine-1&&when[j+1]<t)j++
    place.push(at((j+(t-when[j])/(when[j+1]-when[j]))/fine*all,new Vector3()))
  }
  const flat=i=>Math.max(0,Math.min(n-1,i))
  for(let i=0;i<n;i++)speed.push(place[flat(i+3)].clone().sub(place[flat(i-3)]).multiplyScalar(RATE/(flat(i+3)-flat(i-3))))
  // The way its back looks, carried on from moment to moment.
  const back=new Vector3(0,0,-1),ahead=new Vector3(0,1,0)
  for(let i=0;i<n;i++){
    const v=speed[i],fast=v.length(),free=ease(i/RATE/.44),end=ease((i/RATE-(span-.95))/.7)
    a1.copy(speed[flat(i+5)]).sub(speed[flat(i-5)]).multiplyScalar(RATE/(flat(i+5)-flat(i-5))).addScaledVector(Y,19)
    // Head first along its way, once it has one. Up there it stands upright.
    b1.copy(v).normalize().lerp(Y,Math.max(1-free,end)).normalize()
    ahead.lerp(b1,fast>1?.16:.05).normalize()
    a1.addScaledVector(ahead,-a1.dot(ahead))
    const pull=Math.min(1,a1.length()/14)*free*(1-end)
    if(pull>.001)back.lerp(a1.normalize(),.085*pull)
    if(end>0)back.lerp(c1.set(0,0,-1),.10*end)
    back.addScaledVector(ahead,-back.dot(ahead)).normalize()
    // Its head is its y, its breast its z.
    c1.copy(back).negate();a1.crossVectors(ahead,c1)
    turn.push(new Quaternion().setFromRotationMatrix(basis.makeBasis(a1,ahead,c1)))
  }
  // A body has weight: it neither starts nor ends a turn at once. Smoothed once
  // forwards and once backwards, so nothing comes late.
  const soft=1-Math.exp(-1/(RATE*.085)),q=new Quaternion()
  for(let i=0;i<n;i++)turn[i].copy(q.slerp(turn[i],soft))
  q.identity()
  for(let i=n-1;i>=0;i--)turn[i].copy(q.slerp(turn[i],soft))
  q.identity()
  for(let i=0;i<RATE*.16;i++)turn[i].slerp(q,1-ease(i/RATE/.16))
  const where=T=>Math.max(0,Math.min(n-1.001,(T-from)*RATE))
  return {place(T,out){const x=where(T),i=Math.floor(x);return out.copy(place[i]).lerp(place[i+1],x-i)},turn(T,out){const x=where(T),i=Math.floor(x);return out.copy(turn[i]).slerp(turn[i+1],x-i)},
    // How fast it is, in metres a second.
    fast(T){return speed[Math.round(where(T))].length()}}
}
