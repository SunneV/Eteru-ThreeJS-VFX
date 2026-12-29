import {Matrix4,Quaternion,Vector3} from 'three'
import {bakeFlight} from '../../../core/formKit/index.js'
import {fly} from '../flight.js'
import {birdAt,dragonAt,speedOf,spinAt} from './course.js'
import {BAR,BEAT,DUEL,PITCH,eased,held,mix} from './score.js'

// What both do on their ways: how they lie in the air, when they beat their
// wings, fold them into a shot, throw them open, breathe and cry. All of it is
// told in windows [from, to, seconds it comes, seconds it goes, how much].
const {bird,dragon,faces,cries,rushes,hitA,hitB,hitC,rains,pierces,sweeps,swept,flames,breaks,storms,five,locks,crash,duels,gathers2,widens,gears,bursts,reborn,drinks,again,winds,above,last}=DUEL
export {birdAt,dragonAt}
export const on=(list,T)=>{let most=0;for(const [from,to,comes=.3,goes=.3,much=1] of list)if(T>from-comes&&T<to+goes)most=Math.max(most,much*eased(from-comes,from,T)*(1-eased(to,to+goes,T)));return most}
// Many ask for the same moment in turn: the last answer is kept.
const kept=f=>{let last=NaN,answer;return T=>T===last?answer:(answer=f(T),last=T,answer)}
const sum=(list,T)=>list.reduce((n,[from,to,much])=>n+much*eased(from,to,T),0)
// Every blow with its place: second, how hard, how far both are thrown back.
export const FIVES=[five,five+.6,five+1.2,five+1.8,five+2.4],LATERS=[again,again+BAR,again+2*BAR,again+3*BAR]
export const HITS=[[hitA,1.2],[hitB,1.1],[hitC,1.1],[pierces,1.1],[breaks,1],...FIVES.map(t=>[t,.95]),[locks,1.1],[crash,1.6],...LATERS.map((t,i)=>[t,[.7,1.5,.7,1.65][i]]),[winds,1.2],...Array.from({length:7},(_,k)=>[winds+BAR*(k+1),[.5,.5,1.45,.5,.5,1.6,.5][k]]),[last,2]]
export const middle=(T,out)=>out.copy(birdAt(T,a1)).add(dragonAt(T,b1)).multiplyScalar(.5)
const a1=new Vector3(),b1=new Vector3()
// Wings laid back, a shot of fire and one of lightning.
const DASH=[[rushes+.25,hitA-.02,.3,.05],[hitB-.6,hitB+.25,.3,.2],[hitC-.5,hitC-.02,.3,.05],[five-.42,five+.05,.25,.1],...[.6,1.2,1.8,2.4].map(x=>[five+x-.09,five+x+.03,.13,.14,.75]),[again-.45,again-.02,.3,.05],...[1,2,3].map(k=>[again+BAR*k-.16,again+BAR*k+.04,.22,.2,.85]),...Array.from({length:8},(_,k)=>[winds+BAR*k-.14,winds+BAR*k+.06,.24,.22,.85]),[above-.3,above+.6,.3,.4],[last-1.1,last,.8,.05]]
const windows=list=>kept(T=>on(list,T))
export const birdDash=windows([...DASH,[pierces+.1,pierces+.8,.1,.4,.7],[breaks+.05,breaks+.5,.1,.3,.6]]),dragonDash=windows([...DASH,[hitC+.05,hitC+.45,.1,.2,.8],[pierces-.5,pierces+.35,.3,.3],[breaks-.4,breaks+.3,.3,.3]])
// Thrown back by a blow it is still turned to the other one.
const KNOCK=[[hitA,hitA+.42,.03,.35],[hitC,hitC+.3,.03,.3,.8],[again,again+.2,.03,.25,.5]]
const GRIP=[[locks-.02,crash,.14,.15]]
const FAR=[[gathers2+1.1,bursts+.1,.7,.12]],WAIT=[[faces-.2,rushes-.25,.5,.35]]
// How much each holds itself in the air and faces the other instead of flying.
export const poised=windows([...WAIT,...KNOCK,...GRIP,...FAR,[rains+.5,pierces-1,.6,.5,.75],[flames-.1,breaks-.2,.5,.15,.9],[breaks,breaks+.3,.03,.3,.8],[crash+2.6,duels-1.2,.6,.5,.8],[duels+5.3,gathers2+1.4,.35,.3,.95],[reborn+1.9,reborn+4.2,.8,.7,.95],[above+4.7,above+5.9,.6,.5,.7]])
const holds=windows([...WAIT,...KNOCK,...GRIP,...FAR,[sweeps-.1,swept+.1,.6,.5],[storms+.9,five-1.1,.5,.35],[crash+2.6,duels-1.2,.6,.5,.8],[drinks-.3,again-1.3,.6,.4],[above+4.7,above+5.9,.6,.5,.7]])
// Which way they face: at the other one, and with a part of their wings at the lens.
const towards=(from,to,T)=>{from(T,a1);to(T,b1);return Math.atan2(b1.x-a1.x,b1.z-a1.z)}
const facing=(from,to,s)=>T=>mix(.62*towards(from,to,T),spinAt(T)-s*Math.PI/2,on([[locks,crash,.2,.1]],T))
export const birdFaces=facing(birdAt,dragonAt,-1),dragonFaces=facing(dragonAt,birdAt,1)
// Where its beak points while its body stands, seen from the body.
export const looks=T=>{birdAt(T,a1);dragonAt(T,b1);let a=birdFaces(T)+Math.atan2(b1.z-a1.z,b1.x-a1.x);while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return poised(T)*a}
// Rolls: out of the way of a beam, and out of a blow. [from, to, whole turns].
const turns=list=>T=>sum(list,T)*2*Math.PI
const birdRolls=turns([[bird+2.2,bird+3.0,1],[hitB+.1,hitB+.75,-1],[pierces+.05,pierces+.75,1],[breaks+.5,breaks+1,-1],[breaks+1.7,breaks+2.2,1],...[0,2,4,6].map(k=>[duels+.8*k-.12,duels+.8*k+.42,k%4?1:-1]),[again+.3,again+.9,1],[again+3.5,again+4.1,-1],[above-.2,above+.7,1],[last-1.3,last,2]])
const dragonRolls=turns([[dragon+1.9,dragon+2.8,-1],[hitB+.1,hitB+.75,1],[hitC+.1,hitC+.6,-1],[rains+1.2,rains+1.75,1],[rains+3.1,rains+3.6,-1],[pierces,pierces+.7,1],[breaks,breaks+.7,1],...[1,3,5,7].map(k=>[duels+.8*k-.12,duels+.8*k+.42,k%4===1?1:-1]),[again+.3,again+.9,-1],[again+1.9,again+2.5,1],[above-.2,above+.7,-1],[last-1.3,last,-2]])

// The needle runs over the water after the bird; what misses goes on behind it.
const HALF=.8
export const SHOTS=Array.from({length:8},(_,k)=>({s:k%2?0:1,from:duels+HALF*k,to:duels+HALF*k+.52}))
const swing=T=>({x:14*Math.sin((T-widens)*.98)*eased(widens,widens+2,T)*(1-eased(bursts-1.2,bursts-.2,T))+(T>gears?7*Math.sin((T-gears)*1.96):0),y:2.2*Math.sin(T*1.7)})
export const clashAt=(T,out)=>{middle(T,out);const {x,y}=swing(T);out.x+=x;out.y+=y+1.5;out.z+=1.5*Math.sin(T*1.3);return out}
export const sweptAt=(T,out)=>{birdAt(T-.42-.18*Math.sin(T*3.1),out);out.x+=2.2*Math.sin(T*4.3);out.z+=1.6*Math.cos(T*3.7);out.y=.05;return out}
const c1=new Vector3(),d1=new Vector3()
// Past the other one and into the lake: a hand's breadth for creatures of this
// size, and under it, because beside it there is a wing.
const UNDER=16
export function pastAt(s,T,out){
  const from=(s?dragonAt:birdAt)(T,c1);(s?birdAt:dragonAt)(T-.20,d1).sub(from);d1.y-=UNDER
  const far=d1.length();d1.divideScalar(far);const long=d1.y<-.02?Math.min(far*3.2,(from.y-.1)/-d1.y):far*3.2
  out.copy(from).addScaledVector(d1,long)
  // It lands in the lake and not on one of those who stand there.
  for(const m of [-PITCH,PITCH]){
    const x=out.x-m,z=out.z-3,r=Math.hypot(x,z)+1e-3,push=Math.max(0,15-r)*(1-held((out.y-2)/6))
    out.x+=x/r*push;out.z+=z/r*push
  }
  return out
}
// Moments a side shoots in: needle, single beam or river.
const shooting=(s,T,wide=0)=>SHOTS.some(q=>q.s===s&&T>q.from-wide&&T<q.to)
const aimsAt=T=>on([[sweeps-.1,swept,.35,.3],...SHOTS.filter(q=>q.s).map(q=>[q.from-.1,q.to,.3,.2]),[widens-1,bursts-.05,.8,.2]],T)
export const beamTarget=T=>(T<swept+.6?sweptAt(T,new Vector3()):T<gathers2?pastAt(1,T,new Vector3()):clashAt(T,new Vector3())).toArray()
// Its voice. x: it draws its breath, y: it cries.
const voice=list=>{const draws=list.map(([t,,b=.7])=>[t-.18,t-.10,b-.1,.14]),sings=list.map(([t,long])=>[t+.02,t+long,.12,.35]);return kept(T=>[on(draws,T),on(sings,T)])}
const birdVoice=voice([[cries,1.1],[flames+.25,breaks-flames-.5],...SHOTS.filter(q=>!q.s).map(q=>[q.from,.5,.4]),[widens,bursts-widens-.1,2.6],[reborn+2.2,1.3],[last-2.6,1]]),dragonVoice=voice([[cries+BAR,1.2],[sweeps,swept-sweeps,.8],[storms+1.1,1.0],...SHOTS.filter(q=>q.s).map(q=>[q.from,.5,.4]),[widens,bursts-widens-.1,2.6],[drinks+.9,1.6,1.1],[last-2.6,1]])

// Wing beats: slow ones on the spot, quick ones on the way, one with all it has
// into every rush and one out of every blow. [start, seconds, strength].
function rhythm({from,to,waits,dashes,quick,slow,rush=.70}){
  const list=[]
  let T=from
  while(T<to){
    const next=dashes.find(([a,b])=>b>T)
    if(next&&T>next[0]-.95){
      if(T<next[0]-.35)list.push([Math.max(T,next[0]-rush-.02),rush,1.45])
      T=next[1]+.05
      if(T<to){list.push([T,rush+.16,1.5]);T+=rush+.14}
      continue
    }
    const w=waits(T+.3),long=mix(quick,slow,w)
    list.push([T,long,mix(1.12,.86,w)]);T+=long*.985
  }
  return list
}
const plain=list=>list.map(([a,b])=>[a,b]),hold=[locks-.6,crash+.25],chain=[five-.42,five+2.5]
export const birdStrokes=rhythm({from:bird+.1,to:last-1.3,waits:poised,quick:.90,slow:1.14,dashes:[[rushes+.2,hitA],[hitB-.6,hitB+.2],[hitC-.5,hitC],[pierces-.3,pierces+.7],[breaks-.2,breaks+.2],chain,hold,[bursts-.1,reborn+.6],[again-.45,again],[above-.3,above+.4]]})
export const dragonStrokes=rhythm({from:dragon+.1,to:last-1.3,waits:holds,quick:1.26,slow:1.52,rush:.86,dashes:[[rushes+.2,hitA],[hitB-.6,hitB+.2],[hitC-.5,hitC+.45],[pierces-.6,pierces+.2],[breaks-.5,breaks+.2],chain,hold,[bursts-.1,bursts+.8],[again-.45,again],[above-.3,above+.4]]})

// On her way she lies in the air like something heavy that is carried: breast up,
// the more the slower she is, and flat only in a shot. So her wings show their
// feathers to whoever sees her come. In radians.
const quick=T=>(speedOf(birdAt,T-.16)+speedOf(birdAt,T)+speedOf(birdAt,T+.16))/3
export const birdRears=kept(T=>.72*(1-poised(T))*(1-birdDash(T))*(1-eased(46,92,quick(T))))
const Y=new Vector3(0,1,0),X=new Vector3(1,0,0),RATE=120
// How the bird lies in the air: head first along its way, its back where the air
// pushes, but hardly ever down: nothing with such wings flies on its back; poised it stands upright with its breast to the other.
function birdTurns(from,to,eyeAt,bare=false){
  const n=Math.ceil((to-from)*RATE)+1,place=[],turn=[],v=new Vector3(),lift=new Vector3(),lens=new Vector3(),ahead=new Vector3(0,.3,1).normalize(),back=new Vector3(0,1,0),x=new Vector3(),z=new Vector3(),m=new Matrix4(),q=new Quaternion(),up=new Quaternion(),more=new Quaternion()
  for(let i=0;i<n;i++)place.push(birdAt(from+i/RATE,new Vector3()))
  const flat=i=>Math.max(0,Math.min(n-1,i)),speed=i=>v.copy(place[flat(i+3)]).sub(place[flat(i-3)]).multiplyScalar(RATE/6)
  for(let i=0;i<n;i++){
    const T=from+i/RATE,still=poised(T),rears=birdRears(T)
    // In a tight bend it leans by fifty degrees and no more: wings that stand on
    // their edge are ropes from every side.
    lift.copy(place[flat(i+8)]).add(place[flat(i-8)]).addScaledVector(place[flat(i)],-2).multiplyScalar((RATE/8)**2).clampLength(0,42).addScaledVector(Y,34)
    const fast=speed(i).length()
    if(fast>2)ahead.lerp(v.normalize(),i?.14:1).normalize()
    // Seen along her wings she would be a rope of feathers: she banks a little
    // more, to the side to which she leans already, until they lie open. She
    // begins before the picture changes to the lens she turns to.
    if(eyeAt){
      lens.fromArray(eyeAt(T+.16)).sub(place[i]).normalize()
      const open=Math.cos(rears)*back.dot(lens)-Math.sin(rears)*ahead.dot(lens);lens.addScaledVector(ahead,-lens.dot(ahead));lift.addScaledVector(lens,(open<0?-1:1)*30*Math.max(0,1-Math.abs(open)*1.25)*(1-.7*birdDash(T)))
    }
    lift.addScaledVector(ahead,-lift.dot(ahead))
    const pull=Math.min(1,lift.length()/14)
    if(pull>.001)back.lerp(lift.normalize(),.09*pull)
    back.addScaledVector(ahead,-back.dot(ahead)).normalize()
    z.copy(back).negate();x.crossVectors(ahead,z)
    q.setFromRotationMatrix(m.makeBasis(x,ahead,z));if(bare){turn.push(q.clone());continue}
    q.multiply(more.setFromAxisAngle(Y,birdRolls(T))).multiply(more.setFromAxisAngle(X,-rears))
    // It leans back against what drives it back and into what it pushes.
    const brake=-.46*on(KNOCK,T)-.30*on([[gears,gears+.3,.05,1.6],[widens,widens+.2,.05,1.2]],T),push=.26*on([[widens+.4,bursts-.1,.4,.1]],T)
    up.setFromAxisAngle(Y,birdFaces(T)).multiply(more.setFromAxisAngle(X,brake+push+.05*Math.sin(T*2.1)))
    turn.push(q.clone().slerp(up,still))
  }
  const soft=1-Math.exp(-1/(RATE*.06)),r=new Quaternion()
  r.copy(turn[0]);for(let i=0;i<n;i++)turn[i].copy(r.slerp(turn[i],soft))
  r.copy(turn[n-1]);for(let i=n-1;i>=0;i--)turn[i].copy(r.slerp(turn[i],soft))
  return (T,out)=>{const k=Math.max(0,Math.min(n-1.001,(T-from)*RATE)),i=Math.floor(k);return out.copy(turn[i]).slerp(turn[i+1],k-i)}
}
// Where her back points on her way, without her rolls: a lens that wants to see
// her wings open has to know it and must not guess.
let lies
const L=new Quaternion()
export function birdBack(T,out){lies??=birdTurns(bird-.6,last+.8,null,true);lies(T,L);return out.set(0,0,-1).applyQuaternion(L)}
// Every one of them lives three times: until both fall into the lake, until all
// goes off, and once more, greater. Each life has a clock and maps of its own.
export const BIRD_LIVES=[[bird-.6,crash+.7,20],[crash+.05,bursts+1.5,30],[reborn-1.1,last+.5,30]].map(([from,to,at])=>({from,to,at}))
export const DRAGON_LIVES=[[dragon-.8,crash+.7],[crash+.05,bursts+1.7],[reborn-.4,last+.5]].map(([from,to])=>({from,to}))
export const lifeAt=(lives,T)=>{const i=lives.findLastIndex((l,k)=>k===0||T>=(k===1?crash+.3:l.from));return i}
// How big: after her second birth she is greater.
export const birdGrown=T=>1+.34*eased(reborn,reborn+1.4,T),dragonGrown=T=>1.24+.30*eased(drinks,again-.4,T)
export const BIRD_HZ=60,BIRD_COLUMNS=Math.ceil(Math.max(...BIRD_LIVES.map(l=>l.to-l.from))*BIRD_HZ)+2
export const birdFlies=T=>(1-poised(T))*eased(bird-.2,bird+.1,T)
// Her head goes on looking where she flies.
export const birdAims=T=>birdFlies(T)*(1-birdRears(T)*2/Math.PI)
// What her fire does: how it strains, the light of a sun behind her, her cry.
export const birdDoes=T=>{const [draws,sings]=birdVoice(T);return {draws,cries:sings,strain:Math.max(birdDash(T)*.8,.8*on([[widens,bursts,.1,.2]],T)),sun:Math.max(.8*on([[widens,bursts,3,.3]],T),.55*eased(reborn,reborn+.5,T))}}
export function bakeBird({from,to,at},{pairs,reach,size,eyeAt}){
  const turn=birdTurns(from-.3,to+.4,eyeAt),story=t=>t-at+from,level=T=>birdFlies(T)*(1-.75*birdDash(T)),grip=windows(GRIP),knock=windows(KNOCK)
  function wish(k,t,[lift,spread,scale,beat]){
    const T=story(t),own=.5*(lift-[1.08,.12,-.5][k]),pose=[.80-.42*k+own,spread*1.08,scale*1.08,beat*.85,0,-1.6],[draws]=birdVoice(T)
    const to=(goal,u)=>{if(u>0)for(let i=0;i<6;i++)pose[i]=mix(pose[i],goal[i],Math.min(1,u))}
    to([.34-.17*k,spread*1.08,scale*1.22,beat*.95,0,-1.6],level(T))
    // Thrown up for the breath before its cry and before the flame.
    to([1.05-.42*k+own,spread*1.12,scale*1.14,beat,0,-1.6],Math.max(draws,on([[reborn+1.6,reborn+4.2,.7,.8]],T)))
    // Thrown open against what drives it back.
    to([.92-.36*k,spread*1.16,scale*1.12,beat*.3,0,-1.6],knock(T))
    to([-.5-.2*k,.93,scale*1.0,0,.4,-1.62],birdDash(T))
    // In the grip: wide, dragged round.
    to([.62-.36*k,spread*1.12,scale*1.08,beat*.2,0,-1.6],grip(T))
    return pose
  }
  const near=[hitA,hitB,hitC,pierces,breaks,...FIVES,...LATERS,winds]
  return {turn,...bakeFlight({maps:{from:at,hz:BIRD_HZ,columns:BIRD_COLUMNS},place:(t,out)=>birdAt(story(t),out),turn:(t,out)=>turn(story(t),out),size:t=>size*birdGrown(story(t)),pairs,reach,
    strokes:birdStrokes.filter(([a,b])=>a+b*2>from&&a<to).map(([a,b,c])=>[a-from+at,b,c]),
    acting:t=>{const T=story(t),{strain,draws,cries:sings}=birdDoes(T);return [[birdAims(T),strain,draws,sings],[.45*birdDash(T),0,birdGrown(T),looks(T)]]},
    acts:{wish,level:t=>level(story(t)),limp:t=>.75*birdDash(story(t)),soar:()=>0,brace:t=>{const T=story(t);return near.reduce((n,h)=>n+Math.exp(-(((T-h-.12)/.17)**2)),0)},free:at+(at>25?.05:.25),near:t=>near.some(h=>Math.abs(story(t)-h)<.5),struck:at+to-from+5}})}
}
export function bakeDragon({from,to}){
  const at=f=>t=>f(t+from),never=900,within=t=>t>from&&t<to?t-from:never,roars=[cries+BAR,storms+1.1,drinks+.9].find(t=>t>from&&t<to)
  const marks={take:to-from,falls:never,opens:never,brakes:never,lands:never,slams:never,leaps:never,looks:never,roars:within(roars??never),quiet:roars?roars-from+1.2:never,crouches:never,widens:within(widens),spent:within(bursts)}
  const say=T=>dragonVoice(T),burst=windows([[widens,bursts,.05,.1],[sweeps,swept,.05,.1],...SHOTS.filter(q=>q.s).map(q=>[q.from,q.to,.05,.1])]),grip=windows(GRIP),knock=windows(KNOCK),hit=T=>HITS.reduce((n,[t])=>T>=t&&T<t+.8?Math.max(n,Math.exp(-(T-t)*6)):n,0)
  return fly({side:1,wide:1,scale:1},{marks,strokes:dragonStrokes.filter(([a,b])=>a+b*2>from&&a<to).map(([a,b,c])=>[a-from,b,c]),
    acted:at(holds),aims:at(aimsAt),target:t=>beamTarget(t+from),
    comes:(t,out)=>dragonAt(t+from,out),goes:(t,out)=>dragonAt(t+from,out),grounded:()=>0,roll:at(dragonRolls),wag:at(T=>.7+.5*holds(T)-.4*dragonDash(T)),
    stand:{y:()=>0,z:()=>0,yaw:at(dragonFaces),
      pitch:at(T=>{const [draws,sings]=say(T);return .84+.32*draws-.06*sings-.10*burst(T)+.42*knock(T)+.55*grip(T)+.05*Math.sin(T*1.35)}),
      roll:at(T=>.05*Math.sin(T*.9)+.12*grip(T)*Math.sin(T*1.7))},
    neck:{lift:at(T=>{const [draws,sings]=say(T),h=holds(T);return h*(.5+.8*draws-.12*sings-.14*burst(T))+(1-h)*.04}),
      curl:at(T=>{const [draws,sings]=say(T),h=holds(T);return h*(.5+1.0*draws-.15*sings-.35*burst(T))+.5*grip(T)}),
      yaw:at(T=>.12*Math.sin(T*.8)*holds(T)+.25*grip(T)*Math.sin(T*1.3)),
      jaw:at(T=>{const [,sings]=say(T);return Math.min(1.15,Math.max(.26,1.12*sings,1.12*burst(T),(.72+.3*Math.sin(T*4.1))*grip(T),.9*hit(T),.55*dragonDash(T)))})},
    wings:{fold:at(T=>mix(-.02,.68,dragonDash(T))*(1-.9*knock(T))+.10*(1-holds(T))+.85*(1-eased(dragon-.05,dragon+.22,T))),
      lift:at(T=>{const [draws,sings]=say(T),h=holds(T);return (1-dragonDash(T))*(h*(.42+.42*draws+.16*sings+.12*burst(T))+(1-h)*.10)+.34*knock(T)}),
      droop:at(T=>.05+.33*say(T)[0]),
      face:at(T=>Math.max(.6*holds(T),.75*knock(T),.8*grip(T))*(1-dragonDash(T))),
      reach:at(T=>.10*holds(T)+.30*knock(T)+.22*grip(T)+.16*say(T)[1])}})
}
export {held,BEAT}
