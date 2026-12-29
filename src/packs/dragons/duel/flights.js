import {Matrix4,Quaternion,Vector3} from 'three'
import {bakeFlight} from '../../../core/formKit/index.js'
import {spline} from '../../../shared/showFlight.js'
import {fly} from '../flight.js'
import {track} from '../timing.js'
import {DUEL,PITCH,eased,held,mix} from './score.js'

// The two in the air, second by second of the story, in metres of the lake. The
// fire keeps the left, the storm the right half; when they race they change
// sides, in the fall they hold each other, and at the end both go up side by
// side. Where they are comes from marks, how they lie in the air from their
// weight.
const {bird,dragon,stops,cries,charges,passes,misses,above,falls,locks,parts,draws,spits,widens,cracks,bursts,climbs,folds,blacks,hits}=DUEL
const wave=(from,to,n,at)=>Array.from({length:n+1},(_,i)=>{const T=from+(to-from)*i/n;return [T,...at(T)]})
// Claw in claw they turn round each other while they fall, `s` -1 the bird.
const spinAt=T=>.35+8.6*eased(locks-.05,parts+.1,T),dropAt=T=>19.6-14.4*held((T-locks)/(parts-locks-.04))**1.7
const claws=s=>T=>{const a=spinAt(T);return [s*3.1*Math.cos(a),dropAt(T),-4.4+2.4*held((T-locks)/.9)-s*3.1*Math.sin(a)]}
// Up through the smoke, round each other, slower and slower.
const riseAt=T=>{const u=held((T-climbs+.1)/(folds-climbs+.4));return 9+38*(1-(1-u)**1.9)},roundAt=T=>7.4*eased(climbs-.4,folds+.2,T)
const upward=s=>T=>{const a=roundAt(T);return [s*8.2*Math.cos(a),riseAt(T),-3-s*7.4*Math.sin(a)]}
const fire=[[bird-.45,-14.7,4.2,-27],[bird-.2,-14.7,4.4,-22],[bird,-14.6,5.0,-13],[bird+.25,-14,6.6,-3],[bird+.6,-9.2,11.4,7.4],[bird+1,-3.2,17.6,11.6],[bird+1.5,-2.4,23.6,3.4],[bird+2.1,-9.4,25.2,-7],[bird+2.7,-16.8,22.2,-5],[stops-.12,-15.5,20.8,-.8],[stops+.12,-14.8,20.5,.4],[stops+.6,-14.8,20.3,.6],[cries+1,-15,20.6,.6],[charges-.35,-15.4,21.2,.4],
  [charges,-14.4,18.8,.2],[charges+.38,-10,9.2,-1],[passes,0,4.9,-2.5],[passes+.34,10.4,8.8,-1.2],[passes+.85,19,20,-3.4],[passes+1.35,19.6,26,-10.4],[passes+1.85,13.4,25.6,-15.6],[misses-.15,10.6,24.4,-11.6],[misses+.32,12.6,26.4,-3.4],[above-.1,1.2,36.4,-4.6],[above+.12,.2,37.2,-5],[falls-.1,0,37,-5],[falls+.22,-.4,33,-5],[locks-.12,-2.2,22.6,-4.8],
  ...wave(locks,parts-.05,6,claws(-1)),[parts+.22,-7.2,7.4,-1],[parts+.58,-12.6,12.4,.4],[parts+1.15,-15.6,16.8,1],[spits,-15.4,17.3,1],[widens,-15.6,17.2,1],[widens+.3,-16.6,17.4,.8],[cracks,-16.2,17.3,.8],[bursts,-16.6,17.4,.8],[bursts+.35,-22.4,20,-3],[bursts+.85,-21.6,13.6,-9],
  ...wave(climbs,folds,8,upward(-1)),[folds+.4,-7.6,47.4,-1],[blacks,-7.4,47.8,0],[blacks+.25,-6.8,44.6,0],[hits,-1.6,18,0],[hits+.6,-1.2,12,0]]
const storm=[[dragon-.6,14.7,4.4,-28],[dragon-.25,14.7,4.6,-21.4],[dragon,14.5,5.4,-12],[dragon+.25,13.6,7.4,-2.4],[dragon+.6,8.6,12.6,8],[dragon+.95,6.6,18.6,10],[dragon+1.3,10.6,22,5.2],[stops-.1,14.4,21.4,1],[stops+.12,15,21,.4],[stops+.6,15,20.8,.4],[cries+1,15.2,20.9,.4],[charges-.35,15.6,21.4,.2],
  [charges,14.6,19,.4],[charges+.38,10,9,1.6],[passes,0,4.8,2.9],[passes+.34,-9.8,9.8,.6],[passes+.85,-19,20.6,-2.6],[passes+1.35,-20.6,26,-8.6],[passes+1.85,-14.6,24,-14.6],[misses-.15,-9.6,20.4,-12],[misses+.3,-5.6,18.6,-9.2],[above,-1.6,19,-6.8],[falls,0,19.8,-5.4],[locks-.14,.9,20,-4.8],
  ...wave(locks,parts-.05,6,claws(1)),[parts+.22,7.2,7.2,-.8],[parts+.58,12.6,12,.6],[parts+1.15,15.6,16.2,1.2],[spits,15.4,16.8,1.2],[widens,15.6,16.7,1.2],[widens+.3,16.8,16.9,1],[cracks,16.3,16.8,1],[bursts,16.8,16.9,1],[bursts+.35,22.6,19.4,-3],[bursts+.85,21.8,13,-9],
  ...wave(climbs,folds,8,upward(1)),[folds+.4,7.6,47.2,-1],[blacks,7.4,47.6,0],[blacks+.25,6.8,44.4,0],[hits,1.6,18,0],[hits+.6,1.2,12,0]]
const course=keys=>{
  const times=keys.map(k=>k[0]),ways=[1,2,3].map(k=>spline(times,keys.map(v=>v[k])))
  return (T,out)=>{
    const t=Math.min(times.at(-1),Math.max(times[0],T))
    let i=0
    while(i<times.length-2&&times[i+1]<t)i++
    return out.set(ways[0](i,t),ways[1](i,t),ways[2](i,t))
  }
}
export const birdAt=course(fire),dragonAt=course(storm)
// How much each holds itself in the air instead of flying: 1 in front of the
// other, in the grip and behind the beam.
export const poised=T=>Math.max(eased(stops-.34,stops+.02,T)*(1-eased(charges-.42,charges-.08,T)),eased(above-.26,above+.05,T)*(1-eased(falls-.16,falls+.12,T)),eased(locks-.16,locks+.02,T)*(1-eased(bursts+.02,bursts+.3,T))*(1-.75*eased(parts-.05,parts+.1,T)*(1-eased(parts+.25,parts+.6,T))),eased(folds-.1,folds+.35,T)*(1-eased(blacks-.05,blacks+.2,T)))
// The dragon turns against the bird while that hangs over it.
const holds=T=>Math.max(poised(T)*(T<above-.4||T>falls?1:0),eased(misses-.5,misses-.05,T)*(1-eased(bursts+.02,bursts+.3,T))*(T<parts?1:0))
// Which way they face, as an angle round the height: 0 at the lens, a quarter
// turn along the lake. They show the lens as much of their wings as they can.
const facing=s=>T=>{
  // In the grip breast to breast.
  const spin=s<0?spinAt(T)+Math.PI/2:spinAt(T)-Math.PI/2
  const open=-s*(T<charges?.80:T<folds-1?1.02:.55)
  return mix(open,spin,eased(locks-.25,locks,T)*(1-eased(parts-.02,parts+.22,T)))
}
export const birdFaces=facing(-1),dragonFaces=facing(1)
const Y=new Vector3(0,1,0),RATE=120
// How the bird lies in the air: head first along its way, its back where the air
// pushes; poised it stands upright with its breast to the other.
function birdTurns(from,to){
  const n=Math.ceil((to-from)*RATE)+1,place=[],turn=[],v=new Vector3(),lift=new Vector3(),ahead=new Vector3(0,.3,1).normalize(),back=new Vector3(0,1,0),x=new Vector3(),z=new Vector3(),m=new Matrix4(),q=new Quaternion(),up=new Quaternion(),face=new Quaternion()
  for(let i=0;i<n;i++)place.push(birdAt(from+i/RATE,new Vector3()))
  const flat=i=>Math.max(0,Math.min(n-1,i)),speed=i=>v.copy(place[flat(i+3)]).sub(place[flat(i-3)]).multiplyScalar(RATE/6)
  for(let i=0;i<n;i++){
    const T=from+i/RATE,free=1-poised(T)
    lift.copy(speed(i+5)).sub(x.copy(speed(i-5))).multiplyScalar(RATE/10)
    lift.copy(place[flat(i+8)]).add(place[flat(i-8)]).addScaledVector(place[flat(i)],-2).multiplyScalar((RATE/8)**2).addScaledVector(Y,14)
    const fast=speed(i).length()
    if(fast>2)ahead.lerp(v.normalize(),.18).normalize()
    lift.addScaledVector(ahead,-lift.dot(ahead))
    const pull=Math.min(1,lift.length()/14)
    if(pull>.001)back.lerp(lift.normalize(),.09*pull)
    back.addScaledVector(ahead,-back.dot(ahead)).normalize()
    z.copy(back).negate();x.crossVectors(ahead,z)
    q.setFromRotationMatrix(m.makeBasis(x,ahead,z))
    // Upright: its z looks at the other. It leans back when it stops.
    const s=T-stops,brake=s>0?-.36*Math.exp(-s*3.4)*Math.sin(Math.min(Math.PI,s*7)):0,s2=T-widens,push=s2>0?.30*eased(0,.25,s2)*(1-eased(bursts-.1,bursts+.1,T)):0
    up.setFromAxisAngle(Y,birdFaces(T)).multiply(face.setFromAxisAngle(new Vector3(1,0,0),brake+push+.10*Math.sin(T*2.1)*.4))
    turn.push(q.clone().slerp(up,1-free))
  }
  const soft=1-Math.exp(-1/(RATE*.07)),r=new Quaternion()
  r.copy(turn[0]);for(let i=0;i<n;i++)turn[i].copy(r.slerp(turn[i],soft))
  r.copy(turn[n-1]);for(let i=n-1;i>=0;i--)turn[i].copy(r.slerp(turn[i],soft))
  return (T,out)=>{const k=Math.max(0,Math.min(n-1.001,(T-from)*RATE)),i=Math.floor(k);return out.copy(turn[i]).slerp(turn[i+1],k-i)}
}
// Strokes (start, seconds, strength).
export const birdStrokes=[[16.05,.80,1.1],[16.95,.90,1.2],[17.85,.86,.9],[19.55,1.15,.9],[20.75,1.15,.8],[21.55,.95,1.2],[22.55,.62,1.1],[23.5,.86,1.2],[24.3,.90,1.2],[25.15,.84,1.3],[25.95,.60,1.0],[28.86,.86,1.5],[29.8,1.05,.9],[30.95,1.1,.7],[32.2,1.15,.7],[33.4,1.15,.75],[34.55,1.1,.8],[36.95,.80,1.4],[37.7,.80,1.35],[38.45,.86,1.2]]
export const dragonStrokes=[[17.95,1.0,1.2],[19.6,1.3,1.0],[20.95,1.25,.9],[21.75,1.0,1.25],[22.7,.75,1.0],[23.6,1.0,1.2],[24.55,1.0,1.1],[25.5,1.1,.9],[26.6,1.1,.9],[28.84,1.0,1.5],[29.9,1.2,1.0],[31.1,1.2,.8],[32.35,1.25,.75],[33.6,1.25,.8],[34.8,1.2,.8],[36.9,.95,1.4],[37.75,.95,1.3],[38.6,1.0,1.15]]
// The bird speeds when it is not poised.
const flown=T=>(1-poised(T))*eased(bird-.2,bird+.1,T)
const birdDives=T=>Math.max(eased(charges-.05,charges+.2,T)*(1-eased(passes-.1,passes+.2,T))*.7,eased(falls,falls+.25,T)*(1-eased(locks-.1,locks,T)),eased(blacks,blacks+.25,T))
// Breath and voice: at the lens, over the dragon, behind the flame.
const cryOf=T=>Math.max(eased(cries-.05,cries+.12,T)*(1-eased(cries+.8,cries+1.2,T)),.8*eased(above+.12,above+.25,T)*(1-eased(falls-.15,falls,T)),eased(spits-.05,spits+.05,T)*(1-eased(bursts-.1,bursts+.1,T)),.7*eased(climbs+.3,climbs+.5,T)*(1-eased(folds-.6,folds-.2,T)))
const breathOf=T=>eased(cries-.55,cries-.1,T)*(1-eased(cries-.08,cries+.08,T))+eased(draws+.2,spits-.15,T)*(1-eased(spits-.12,spits+.04,T))
const shutOf=T=>.55*eased(bird+1.05,bird+1.25,T)*(1-eased(bird+1.5,bird+1.7,T))*0+.5*birdDives(T)*(T>falls?1:.35)+.75*eased(folds+.35,blacks-.05,T)
export const BIRD_MAPS={from:15.5,hz:60,columns:Math.ceil((hits+.6-15.5)*60)+1}
export function bakeBird({pairs,reach,size}){
  const turn=birdTurns(BIRD_MAPS.from-.3,hits+1)
  const level=T=>flown(T)*(1-.8*birdDives(T))
  function wish(k,T,[lift,spread,scale,beat]){
    const own=.5*(lift-[1.08,.12,-.5][k]),pose=[.80-.42*k+own,spread*1.08,scale*1.08,beat*.85,0,-1.6]
    const to=(goal,u)=>{if(u>0)for(let i=0;i<6;i++)pose[i]=mix(pose[i],goal[i],Math.min(1,u))}
    to([.20-.10*k,spread*1.12,scale*1.06,beat*.95,0,-1.6],level(T))
    // Thrown up for the breath before its cry and before the flame.
    to([1.05-.42*k+own,spread*1.12,scale*1.14,beat,0,-1.6],Math.max(eased(cries-.55,cries-.05,T)*(1-eased(cries+.8,cries+1.2,T)),.8*eased(draws,spits-.2,T)*(1-eased(spits-.05,spits+.2,T))))
    to([-.5-.2*k,.93,scale*1.0,0,.4,-1.62],birdDives(T))
    // Laid together at the top.
    to([-.86-.16*k,.86,scale*.98,0,.7,-1.66],eased(folds+.2,blacks,T))
    // In the grip: wide, dragged round.
    to([.62-.36*k,spread*1.12,scale*1.08,beat*.2,0,-1.6],eased(locks-.1,locks+.05,T)*(1-eased(parts,parts+.2,T)))
    return pose
  }
  return {turn,...bakeFlight({maps:BIRD_MAPS,place:birdAt,turn,size:()=>size,strokes:birdStrokes,pairs,reach,
    acting:T=>[[flown(T),Math.max(birdDives(T),0),breathOf(T),cryOf(T)],[shutOf(T),0,1,poised(T)*birdFaces(T)]],
    acts:{wish,level,limp:T=>.8*birdDives(T),soar:()=>0,brace:T=>Math.exp(-(((T-stops-.12)/.2)**2))+Math.exp(-(((T-above-.08)/.16)**2))+.8*Math.exp(-(((T-parts-.08)/.16)**2)),free:15.7,near:T=>T>passes-.5&&T<passes+.7||T>parts-.3&&T<parts+.3,struck:hits}})}
}
// The clock of the dragon starts before it is seen.
export const DRAGON_FROM=dragon-.7
export function bakeDragon(){
  const own=keys=>track(keys.map(([T,v])=>[T-DRAGON_FROM,v])),at=t=>t+DRAGON_FROM,never=900
  const marks={take:hits+.5-DRAGON_FROM,falls:never,opens:never,brakes:never,lands:never,slams:never,leaps:never,looks:never,roars:cries-DRAGON_FROM,quiet:cries+1.1-DRAGON_FROM,crouches:never,widens:widens-DRAGON_FROM,spent:bursts-DRAGON_FROM}
  const yaw=[];for(let T=DRAGON_FROM;T<hits+.4;T+=.05)yaw.push([T,dragonFaces(T)])
  return fly({side:1,wide:1,scale:1},{marks,strokes:dragonStrokes.map(([a,b,c])=>[a-DRAGON_FROM,b,c]),
    acted:t=>holds(at(t)),aims:t=>{const T=at(t);return Math.max(eased(misses-.35,misses-.05,T)*(1-eased(above-.1,above+.2,T)),eased(draws+.3,spits-.2,T)*(1-eased(bursts-.05,bursts+.2,T)))},
    target:t=>beamTarget(at(t)),
    comes:(t,out)=>dragonAt(at(t),out),goes:(t,out)=>dragonAt(at(t),out),grounded:()=>0,
    roll:own([[dragon-.6,-2.2],[dragon+.1,-.5],[dragon+.5,0],[passes-.3,0],[passes,-1.0],[passes+.45,-.15],[passes+1.4,0],[climbs-.2,0],[folds-.3,6.2832],[hits,6.2832]]),
    wag:own([[dragon-.6,.2],[stops,1.0],[charges,.4],[misses,.8],[locks,1.2],[parts,.5],[draws,1.0],[bursts,.6],[hits,.2]]),
    stand:{y:()=>0,z:()=>0,yaw:own(yaw),
      pitch:own([[dragon,.5],[stops-.2,1.0],[stops+.15,1.42],[stops+.7,.95],[cries-.1,1.18],[cries+.15,.80],[charges-.5,.72],[misses-.3,.75],[misses+.1,.60],[above,.95],[falls+.3,1.2],[locks,1.45],[parts-.05,1.40],[parts+.5,.9],[draws+.4,1.02],[spits-.12,1.16],[spits+.05,.78],[widens-.05,.74],[widens+.12,.98],[widens+.6,.80],[cracks,.74],[bursts,.80],[bursts+.3,1.3],[folds,1.2],[hits,1.2]]),
      roll:own([[stops,0],[cries,.06],[charges,-.05],[locks,.1],[parts,-.1],[draws,.04],[widens,-.03],[bursts,.05],[hits,0]])},
    neck:{lift:own([[dragon,0],[stops,.5],[cries-.12,1.3],[cries+.14,.40],[cries+1.2,.72],[charges,.1],[misses-.4,.4],[misses-.08,1.0],[misses+.06,.3],[above,.9],[locks,.4],[parts,.5],[draws+.3,.8],[spits-.12,1.1],[spits+.05,.34],[widens-.05,.3],[widens+.1,.2],[bursts-.05,.3],[bursts+.3,.9],[climbs,.05],[hits,0]]),
      curl:own([[dragon,0],[stops,.5],[cries-.12,1.6],[cries+.14,.4],[charges,.1],[misses-.08,1.0],[misses+.06,.15],[above,.6],[locks,1.0],[parts,.6],[draws+.4,.9],[spits-.12,1.2],[spits+.05,.1],[bursts,.1],[bursts+.3,.7],[climbs,0],[hits,0]]),
      yaw:own([[dragon,0],[cries,.05],[cries+.8,-.12],[locks,.25],[parts,-.2],[draws,0],[hits,0]]),
      jaw:own([[dragon,.5],[stops,.3],[cries-.1,.1],[cries+.08,1.12],[cries+1.0,1.0],[cries+1.3,.2],[charges+.2,.5],[passes,.9],[passes+.4,.2],[misses-.08,.2],[misses+.04,.85],[above-.05,.8],[above+.2,.3],[locks,1.0],[parts,.8],[draws+.2,.3],[spits-.1,.55],[spits+.04,.8],[widens-.04,.8],[widens+.05,1.15],[bursts-.05,1.1],[bursts+.3,.5],[climbs+.4,.8],[folds,.3],[hits,.6]])},
    wings:{fold:own([[dragon-.6,.95],[dragon-.05,.85],[dragon+.22,.05],[dragon+.9,.0],[stops-.25,.12],[stops,-.05],[charges-.2,0],[charges+.12,.62],[passes-.1,.45],[passes+.2,0],[misses,0],[locks-.3,.1],[locks,-.03],[parts-.05,-.03],[parts+.1,.25],[parts+.4,-.02],[bursts,-.03],[bursts+.25,.3],[climbs,.05],[folds,.1],[blacks-.05,.95],[hits,1.0]]),
      lift:own([[dragon,.1],[stops-.2,.1],[stops+.05,.72],[stops+.6,.42],[cries-.12,.86],[cries+.15,.60],[charges-.2,.4],[charges+.1,.0],[misses-.3,.1],[misses+.1,.45],[above,.6],[locks,.42],[parts,.3],[draws,.40],[spits-.15,.66],[spits+.1,.52],[widens+.12,.76],[widens+.8,.58],[bursts,.66],[bursts+.3,.9],[climbs,.15],[folds,.2],[blacks,0],[hits,0]]),
      droop:own([[dragon,.3],[dragon+.4,.05],[cries-.1,.4],[cries+.16,.02],[hits,.05]]),
      face:own([[dragon,0],[stops-.15,.1],[stops+.1,.55],[cries,.62],[charges-.2,.4],[charges+.2,0],[misses-.3,.1],[misses+.1,.6],[above,.5],[locks,.8],[parts,.5],[draws,.55],[widens+.1,.76],[bursts,.7],[climbs,0],[hits,0]]),
      reach:own([[dragon,0],[stops-.1,.1],[stops+.08,.36],[stops+.6,.12],[cries-.1,-.05],[cries+.16,.28],[charges,0],[misses,.1],[locks,.34],[parts,.2],[draws,.05],[widens+.1,.30],[bursts,.2],[climbs,0],[hits,0]])}})
}
// Where the ball between both beams stands. It goes to and fro.
const push=track([[widens,0],[widens+.5,.8],[widens+1.15,-4.6],[widens+1.9,2.2],[cracks,5.4],[cracks+.55,1.2],[bursts-.35,-1.2],[bursts,0]])
export const clashAt=(T,out)=>out.set(T<widens?0:push(T),15.6+.5*Math.sin(T*5.1),2.2+.4*Math.sin(T*3.7))
// What the needle that misses writes on the mountain.
const slope=(T,out)=>{const u=held((T-misses)/(above-misses-.05));return out.set(mix(48,20,u),mix(15,44,u*u*(3-2*u)),mix(-24,-62,u))}
const aim=new Vector3()
export const beamTarget=T=>(T<parts?slope(T,aim):clashAt(T,aim)).toArray()
export {held,PITCH}
