import {Matrix4,Quaternion,Vector3} from 'three'
import {bakeFlight} from '../../../core/formKit/index.js'
import {fly} from '../flight.js'
import {rounded} from '../timing.js'
import {CHARGE,COMES,REBIRTH,WHEELS,birdAt,dragonAt,speedOf} from './course.js'
import {BITES,KICKS,SLAMS,gripped,heldBird,heldDragon} from './fall.js'
import {BAR,BEAT,DUEL,FIELD,PITCH,SKY,eased,held,mix,phased,swayed} from './score.js'

// What both do on their ways: how they lie in the air, when they beat their
// wings, fold them into a shot, throw them open, breathe and cry. All of it is
// told in windows [from, to, seconds it comes, seconds it goes, how much].
const {bird,dragon,climbA,climbB,faces,cries,parts,slices,first,showers,answers,rushes,hitA,hitB,hitC,rains,pierces,sweeps,swept,flames,breaks,storms,five,locks,crash,duels,gathers2,widens,gears,bursts,reborn,drinks,again,winds,above,last}=DUEL
export {REBIRTH,birdAt,dragonAt}
export const on=(list,T)=>{let most=0;for(const [from,to,comes=.3,goes=.3,much=1] of list)if(T>from-comes&&T<to+goes)most=Math.max(most,much*eased(from-comes,from,T)*(1-eased(to,to+goes,T)));return most}
// Many ask for the same moment in turn: the last answer is kept.
const kept=f=>{let last=NaN,answer;return T=>T===last?answer:(answer=f(T),last=T,answer)}
// Both obey as softly as a body can.
export const soft=(f,wide=.09)=>rounded(f,wide,bird-4,last+3)
const sum=(list,T)=>list.reduce((n,[from,to,much])=>n+much*swayed(from,to,T),0)
// Every blow with its place: second, how hard, how far both are thrown back.
export const FIVES=[five,five+.6,five+1.2,five+1.8,five+2.4],LATERS=[again,again+BAR,again+2*BAR,again+3*BAR]
export const HITS=[[climbA,.6],[climbB,.8],[hitA,1.2],[hitB,1.1],[hitC,1.1],[pierces,1.1],[breaks,1],...FIVES.map(t=>[t,.95]),[locks,1.1],[BITES,.75],[KICKS,1],[SLAMS,1.2],[crash,1.6],...LATERS.map((t,i)=>[t,[.7,1.5,.7,1.65][i]]),[winds,1.2],...Array.from({length:7},(_,k)=>[winds+BAR*(k+1),[.5,.5,1.45,.5,.5,1.6,.5][k]]),[last,2]]
export const middle=(T,out)=>out.copy(birdAt(T,a1)).add(dragonAt(T,b1)).multiplyScalar(.5)
const a1=new Vector3(),b1=new Vector3()
// Wings laid back, a shot of fire and one of lightning.
const DASH=[[climbA-.34,climbA-.02,.26,.20,.7],[climbB-.34,climbB-.02,.26,.20,.7],[parts+.35,parts+.8,.30,.36,.45],[rushes+.25,hitA-.06,.3,.16],[hitB-.6,hitB+.25,.3,.26],[hitC-.5,hitC-.06,.3,.16],[five-.42,five+.02,.25,.16],...[.6,1.2,1.8,2.4].map(x=>[five+x-.09,five+x+.03,.13,.14,.75]),[again-.45,again-.06,.3,.16],...[1,2,3].map(k=>[again+BAR*k-.16,again+BAR*k+.04,.22,.2,.85]),...Array.from({length:8},(_,k)=>[winds+BAR*k-.14,winds+BAR*k+.06,.24,.22,.85]),[above-.3,above+.6,.3,.4],[CHARGE+.30,last,.40,.05]]
const windows=(list,wide?)=>soft(T=>on(list,T),wide)
// Out of the door like a falcon, wings laid back, and thrown open over the lake: they
// stand at their widest at the very moment in which they brake.
const BRAKES=SKY.brakes
export const birdDash=windows([...DASH,[bird-.55,bird+BRAKES-.62,.5,.42,.92],[duels+1.5,duels+2.3,.28,.34,.75],[pierces+.1,pierces+.8,.1,.4,.7],[breaks+.05,breaks+.5,.1,.3,.6],[crash-.8,crash+1.62,.7,.4,.62],[crash+.1,crash+1.5,.2,.4],[reborn-.8,reborn+.35,.4,.5]]),dragonDash=windows([...DASH,[dragon-.55,dragon+BRAKES-.62,.5,.44,.92],[duels+2.35,duels+3.2,.3,.36,.75],[crash-.7,crash+2.42,.7,.45,.66],[crash+.1,crash+2.3,.2,.45],[bursts+1.1,bursts+3,.6,1,.5],[hitC+.05,hitC+.45,.1,.2,.8],[pierces-.5,pierces+.35,.3,.3],[breaks-.4,breaks+.3,.3,.3]])
// Thrown back by a blow it is still turned to the other one.
const KNOCK=[[hitA+.10,hitA+.46,.14,.35],[hitC+.10,hitC+.34,.14,.3,.8],[again+.08,again+.26,.12,.25,.5]]
const GRIP=[[locks-.02,crash,.14,.15]]
// No muscle holds her any more: the air does with her wings what it wants.
const FALLS=[[bursts+.25,bursts+2.4,.35,.4],[BITES+.15,KICKS-.25,.3,.15,.45],[SLAMS+.6,crash+.2,.6,.3,.8]],THROWN=[[bursts+.02,bursts+.55,.06,.6]]
export const falling=windows(FALLS)
const FAR=[[gathers2+1.1,bursts+.1,.7,.12]],WAIT=[[bird+BRAKES-.10,climbA-1.15,.42,.42,.97],[faces+.45,parts-.05,.5,.35]]
// How much each holds itself in the air and faces the other instead of flying.
export const poised=windows([...WAIT,...KNOCK,...GRIP,...FAR,[rains+.5,pierces-1,.6,.5,.75],[flames-.1,breaks-.2,.5,.15,.9],[breaks,breaks+.3,.03,.3,.8],[crash+3.5,duels-.9,.6,.5,.8],[duels+5.3,gathers2+1.4,.35,.3,.95],[reborn+1.9,reborn+4.2,.8,.7,.95],[WHEELS[0].to+.2,CHARGE,.5,.45]])
// Whoever has gone by at full speed flies on: to turn back on the spot would tear it round.
const holds=windows([...WAIT,KNOCK[2],...GRIP,...FAR,[sweeps-.1,swept+.1,.6,.5],[storms+.9,five-1.1,.5,.35],[crash+4.9,duels-.7,.6,.5,.7],[bursts+1.2,drinks-1.4,.8,.8,.9],[drinks-.3,again-1.3,.6,.4],[WHEELS[1].to+.2,CHARGE,.5,.45]])
// Which way they face: at the other one, and with a part of their wings at the lens.
const towards=(from,to,T)=>{from(T,a1);to(T,b1);return Math.atan2(b1.x-a1.x,b1.z-a1.z)}
// Before its door each shows itself to whoever stands before it, and only then to the other.
export const birdFaces=T=>.62*towards(birdAt,dragonAt,T)*eased(climbA,climbB,T),dragonFaces=T=>.62*towards(dragonAt,birdAt,T)*eased(climbA,climbB,T)
// Where its beak points while its body stands, seen from the body. In the grip it
// strikes at what it holds before its breast.
export const looks=T=>{birdAt(T,a1);dragonAt(T,b1);let a=birdFaces(T)+Math.atan2(b1.z-a1.z,b1.x-a1.x);while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return poised(T)*mix(a,Math.PI/2+.42*Math.sin(phased(T)*5.7),gripped(T))}
// Rolls: out of the way of a beam, and out of a blow. [from, to, whole turns].
const turns=list=>T=>sum(list,T)*2*Math.PI
const birdRolls=turns([[bird-.15,bird+BRAKES-.50,1],[hitB-.45,hitB+.55,-1],[duels+1.35,duels+2.5,1],[above-.3,above+1,1],[CHARGE+.2,last,1]])
const dragonRolls=turns([[dragon-.15,dragon+BRAKES-.46,-1],[hitB-.45,hitB+.65,1],[pierces-.55,pierces+.6,1],[duels+2.2,duels+3.4,-1],[above-.3,above+1.1,-1],[CHARGE+.4,last,-1]])
// Out of the way of every other beam it only leans, from one side to the other.
const leans=(list,most)=>soft(T=>list.reduce((n,[t,much])=>n+most*much*Math.exp(-(((T-t)/.34)**2)),0),.05)
const birdLeans=leans([[pierces+.5,.8],[breaks+1.1,-.7],[again+.8,.7],[again+4,-.7],[duels+.2,-1],[duels+3.4,1],[duels+5,-1],[storms+.75,.7],[storms+2.1,-.7]],1.05),dragonLeans=leans([[hitC+.7,-.8],[rains+2.6,.8],[breaks+.6,.7],[again+.8,-.7],[again+2.4,.7],[duels+1.0,1],[duels+4.2,-1],[duels+5.8,.8]],.9)

// Every shot of the fight: whose, from when to when, and `goal`, what it runs over:
// `cuts`: both cut the lake open and their cuts run at each other; `hunts`: over
// the water after the bird; else past the other one and into the lake.
const HALF=.8,GOAL={cuts:(s,T,out)=>cutsAt(s,T,out),hunts:(s,T,out)=>sweptAt(T,out)}
export const SHOTS=[...[0,1].map(s=>({s,from:slices,to:first+.04,goal:'cuts'})),{s:1,from:answers,to:answers+1.3,goal:'hunts'},...Array.from({length:8},(_,k)=>{const value={s:k%2?0:1,from:duels+HALF*k,to:duels+HALF*k+.52};return value as typeof value & {goal?:number[]}})]
export const goalOf=({s,goal=undefined},T,out)=>(GOAL[goal]??pastAt)(s,T,out)
// Where both cuts meet, and how each runs there: slowly at first, then like a crack in ice.
export const MEETS=new Vector3(0,.05,FIELD+7)
export const cutsAt=(s,T,out)=>{const u=held((T-slices)/(first-slices))**1.45;return out.set((s?1:-1)*mix(49,.8,u),.05,MEETS.z+mix(6,0,u)+1.6*Math.sin(u*7+s*2)*(1-u))}
const swing=T=>({x:14*Math.sin((T-widens)*.98)*eased(widens,widens+2,T)*(1-eased(bursts-1.2,bursts-.2,T))+(T>gears?7*Math.sin((T-gears)*1.96):0),y:2.2*Math.sin(phased(T)*1.7)})
export const clashAt=(T,out)=>{middle(T,out);const {x,y}=swing(T);out.x+=x;out.y+=y+1.5;out.z+=1.5*Math.sin(phased(T)*1.3);return out}
export const sweptAt=(T,out)=>{birdAt(T-.42-.18*Math.sin(phased(T)*3.1),out);out.x+=2.2*Math.sin(phased(T)*4.3);out.z+=1.6*Math.cos(phased(T)*3.7);out.y=.05;return out}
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
const G=new Quaternion()
// Moments a side shoots in: needle, single beam or river.
const aimsAt=soft(T=>on([[sweeps-.1,swept,.35,.3],[locks+.55,locks+.8,.25,.25,.7],[BITES-.15,BITES+.65,.2,.25],[SLAMS+.35,SLAMS+.6,.2,.3,.8],[SLAMS+1.2,SLAMS+1.45,.2,.3,.8],...SHOTS.filter(q=>q.s).map(q=>[q.from-.1,q.to,q.goal?.6:.3,.25]),[widens-1,bursts-.05,.8,.2]],T))
export const beamTarget=T=>(gripped(T)>.01?birdAt(T,new Vector3()).add(new Vector3(0,2.4,.6).applyQuaternion(heldBird(T,G))):T<showers?cutsAt(1,T,new Vector3()):T<swept+.6?sweptAt(T,new Vector3()):T<gathers2?pastAt(1,T,new Vector3()):clashAt(T,new Vector3())).toArray()
// Its voice. x: it draws its breath, y: it cries.
const voice=list=>{const draws=list.map(([t,,b=.7])=>[t-.18,t-.10,b-.1,.14]),sings=list.map(([t,long])=>[t+.02,t+long,.12,.35]);const breath=soft(T=>on(draws,T),.05),song=soft(T=>on(sings,T),.05);return kept(T=>[breath(T),song(T)])}
const birdVoice=voice([[bird+BRAKES+.40,.80,.7],[cries+.25,1.05],[first+.35,.5,.5],[showers,1.4,.4],[KICKS-.1,.6,.5],[SLAMS,.5,.5],[flames+.25,breaks-flames-.5],...SHOTS.filter(q=>!q.s).map(q=>[q.from,.5,.4]),[widens,bursts-widens-.1,2.6],[reborn+2.2,1.3],[WHEELS[0].to+.45,.8,.6],[last-2.6,1]]),dragonVoice=voice([[dragon+BRAKES+.55,.85,.7],[cries+1.35,1.15],[first+.35,.5,.5],[KICKS+.35,.6,.6],[SLAMS+1.0,.9,.6],[sweeps,swept-sweeps,.8],[storms+1.1,1.0],...SHOTS.filter(q=>q.s).map(q=>[q.from,.5,.4]),[widens,bursts-widens-.1,2.6],[drinks+.9,1.6,1.1],[WHEELS[1].to+.45,.65,.6],[last-2.6,1]])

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
const plain=list=>list.map(([a,b])=>[a,b]),hold=[locks-.6,crash+1.62],chain=[five-.42,five+2.5]
// In the grip they beat at each other with all they have.
const own=list=>list.map(([t,long,much])=>[locks+t,long,much]),sorted=list=>list.sort((a,b)=>a[0]-b[0])
export const birdStrokes=sorted([...own([[.12,.62,1.25],[.74,.6,1.3],[1.36,.6,1.05],[2.1,.52,1.2],[2.64,.62,1.6],[3.62,.52,1.5],[4.2,.6,1.1]]),...rhythm({from:bird-3.1,to:last-1.3,waits:poised,quick:.90,slow:1.14,dashes:[[bird-2.3,bird+BRAKES-.58],[climbA-.38,climbA-.02],[climbB-.36,climbB-.02],[parts+.25,parts+.5],[rushes+.2,hitA],[hitB-.6,hitB+.2],[hitC-.5,hitC],[pierces-.3,pierces+.7],[breaks-.2,breaks+.2],chain,hold,[bursts-.1,reborn+1.0],[again-.45,again],[above-.3,above+.4]]})])
// Hard ones hold it over the lake.
const brakesBy=[[dragon+BRAKES-.54,1.0,1.5],[dragon+BRAKES+.48,.96,1.1]]
export const dragonStrokes=sorted([...brakesBy,...own([[.05,.84,1.2],[.9,.8,1.25],[1.72,.8,1.1],[2.5,.66,.9],[3.16,.8,1.5],[4.1,.74,1.25]]),...rhythm({from:dragon-3.1,to:last-1.3,waits:holds,quick:1.26,slow:1.52,rush:.86,dashes:[[dragon-2.2,dragon+2.98],[climbA-.38,climbA-.02],[climbB-.36,climbB-.02],[parts+.25,parts+.5],[rushes+.2,hitA],[hitB-.6,hitB+.2],[hitC-.5,hitC+.45],[pierces-.6,pierces+.2],[breaks-.5,breaks+.2],chain,[hold[0],crash+2.4],[bursts-.1,bursts+.8],[again-.45,again],[above-.3,above+.4]]})])

// On her way she lies in the air like something heavy that is carried: breast up,
// the more the slower she is, and flat only in a shot. So her wings show their
// feathers to whoever sees her come. In radians.
const quick=T=>(speedOf(birdAt,T-.16)+speedOf(birdAt,T)+speedOf(birdAt,T+.16))/3
// In the depth of her door she still shows her wings, then she falls head first.
export const birdRears=soft(T=>Math.max(.9*on([[bird-COMES,bird-1.0,.1,.6]],T),.72*(1-poised(T))*(1-birdDash(T))*(1-eased(46,92,quick(T)))*(1-falling(T))),.12)
const Y=new Vector3(0,1,0),X=new Vector3(1,0,0),RATE=120
// Runs a bell of `wide` seconds over a row of vectors.
function belled(list,wide){
  const half=Math.ceil(wide*3*RATE),bell=Array.from({length:half*2+1},(_,i)=>Math.exp(-.5*((i-half)/RATE/wide)**2)),n=list.length
  return list.map((_,i)=>{const out=new Vector3();for(let j=-half;j<=half;j+=2)out.addScaledVector(list[Math.max(0,Math.min(n-1,i+j))],bell[j+half]);return out})
}
// How the bird lies in the air: head first along its way, its back where the air
// pushes, but hardly ever down: nothing with such wings flies on its back; poised it stands upright with its breast to the other.
// Every way it points is weighed over the time before and after: it leans into
// a bend before the bend begins and nothing of it comes in a jerk.
// In the depth of her door she is carried and leans into nothing.
const woken=T=>.12+.88*eased(bird+.1,bird+.9,T)
function birdTurns(from,to,eyeAt,bare=false){
  const n=Math.ceil((to-from)*RATE)+1,at=i=>from+i/RATE,ahead=[],pushed=[],seen=[],v=new Vector3(),p=new Vector3(),x=new Vector3(),z=new Vector3(),back=new Vector3(0,1,0),m=new Matrix4(),q=new Quaternion(),up=new Quaternion(),more=new Quaternion(),turn=[]
  for(let i=0;i<n;i++){birdAt(at(i)+.025,v).sub(birdAt(at(i)-.025,p)).multiplyScalar(20);ahead.push(v.clone().addScaledVector(Y,.6).multiplyScalar(1/(8+v.length())))}
  const ways=belled(ahead,.10).map(a=>a.normalize())
  for(let i=0;i<n;i++){
    // In a tight bend it leans by fifty degrees and no more: wings that stand on
    // their edge are ropes from every side.
    const h=.09;birdAt(at(i),p);pushed.push(birdAt(at(i)+h,new Vector3()).add(birdAt(at(i)-h,v)).addScaledVector(p,-2).multiplyScalar(1/h/h).clampLength(0,42*woken(at(i))).addScaledVector(Y,34))
  }
  const pulls=belled(pushed,.13)
  // Seen along her wings she would be a rope of feathers: she banks a little
  // more, to the side to which she leans already, until they lie open. A lens
  // that jumps from place to place must not move her: she turns to it slowly.
  if(eyeAt){
    for(let i=0;i<n;i++){
      const a=ways[i],lens=new Vector3().fromArray(eyeAt(at(i))).sub(birdAt(at(i),p)).normalize()
      back.copy(pulls[i]).addScaledVector(a,-pulls[i].dot(a)).normalize()
      const rears=birdRears(at(i)),open=Math.cos(rears)*back.dot(lens)-Math.sin(rears)*a.dot(lens)
      seen.push(lens.addScaledVector(a,-lens.dot(a)).multiplyScalar((open<0?-1:1)*30*Math.max(0,1-Math.abs(open)*1.25)*(1-.7*birdDash(at(i)))*woken(at(i))))
    }
    belled(seen,.30).forEach((s,i)=>pulls[i].add(s))
  }
  back.set(0,1,0)
  for(let i=0;i<n;i++){
    const T=at(i),still=poised(T),a=ways[i],lift=pulls[i].addScaledVector(a,-pulls[i].dot(a)),pull=Math.min(1,lift.length()/14)
    if(pull>.001)back.lerp(lift.normalize(),.16*pull)
    back.addScaledVector(a,-back.dot(a)).normalize()
    z.copy(back).negate();x.crossVectors(a,z)
    q.setFromRotationMatrix(m.makeBasis(x,a,z));if(bare){turn.push(q.clone());continue}
    q.multiply(more.setFromAxisAngle(Y,birdRolls(T)+birdLeans(T))).multiply(more.setFromAxisAngle(X,-birdRears(T)))
    up.setFromAxisAngle(Y,birdFaces(T)).multiply(more.setFromAxisAngle(X,braces(T)+.05*Math.sin(phased(T)*2.1)))
    q.slerp(up,still);const grip=gripped(T);if(grip>0)q.slerp(heldBird(T,up),grip)
    turn.push(q.clone())
  }
  // What is left of a corner goes the same way, forwards and backwards twice.
  const follow=1-Math.exp(-1/(RATE*.05)),r=new Quaternion()
  for(let k=0;k<2;k++){
    r.copy(turn[0]);for(let i=0;i<n;i++)turn[i].copy(r.slerp(turn[i],follow))
    r.copy(turn[n-1]);for(let i=n-1;i>=0;i--)turn[i].copy(r.slerp(turn[i],follow))
  }
  return (T,out)=>{const k=Math.max(0,Math.min(n-1.001,(T-from)*RATE)),i=Math.floor(k);return out.copy(turn[i]).slerp(turn[i+1],k-i)}
}
// It leans back against what drives it back and into what it pushes.
const braces=soft(T=>.26*on([[widens+.4,bursts-.1,.4,.1]],T)-.46*on(KNOCK,T)-.30*on([[gears,gears+.3,.05,1.6],[widens,widens+.2,.05,1.2]],T))
// Where her back points on her way, without her rolls: a lens that wants to see
// her wings open has to know it and must not guess.
let lies
const L=new Quaternion()
export function birdBack(T,out){lies??=birdTurns(bird-COMES,last+.8,null,true);lies(T,L);return out.set(0,0,-1).applyQuaternion(L)}
// A flight is written in three maps, each with a clock of its own. One goes over
// into the next where nobody can see it: under the water, inside the cloud. The
// next one begins a while before, so its wings have long found their swing.
export const BIRD_LIVES=[[bird-COMES,crash+1,20],[crash-1.6,bursts+3.1,30],[bursts+1.2,last+.13,30]].map(([from,to,at])=>({from,to,at}))
export const DRAGON_LIVES=[[dragon-COMES,crash+1.7],[crash-1,reborn+.6],[bursts+.8,last+.14]].map(([from,to])=>({from,to}))
const SWAPS=new Map([[BIRD_LIVES,[crash+.8,bursts+2.6]],[DRAGON_LIVES,[crash+1.4,reborn]]])
export const lifeAt=(lives,T)=>SWAPS.get(lives).filter(t=>T>=t).length
// How big: after her second birth she is greater.
export const birdGrown=T=>1+.34*eased(reborn,reborn+1.4,T),dragonGrown=T=>1.24+.30*eased(drinks,again-.4,T)
export const BIRD_HZ=60,BIRD_COLUMNS=Math.ceil(Math.max(...BIRD_LIVES.map(l=>l.to-l.from))*BIRD_HZ)+2
export const birdFlies=T=>(1-poised(T))*eased(bird-.2,bird+.1,T)
// How far her wings are wrapped round her: in a shot a little, out of the fire like a bud.
export const birdWraps=soft(T=>Math.max(.45*birdDash(T),.86*eased(bursts+1.9,reborn-.5,T)*(1-eased(reborn+.30,reborn+1.05,T))),.06)
// Her head goes on looking where she flies.
export const birdAims=T=>birdFlies(T)*(1-birdRears(T)*2/Math.PI)
// What her fire does: how it strains, the light of a sun behind her, her cry.
export const birdDoes=T=>{const [draws,sings]=birdVoice(T);return {draws,cries:sings,strain:Math.max(birdDash(T)*.8,.8*on([[widens,bursts,.1,.2]],T)),sun:Math.max(.8*on([[widens,bursts,3,.3]],T),.55*eased(reborn,reborn+.5,T))}}
// What she spits at: the end of her flame, of her beam, of her river.
export const flameAt=(T,out)=>dragonAt(T-.44+.30*eased(breaks-.9,breaks-.4,T),out)
const spits=soft(T=>on([[flames+.15,breaks-.3,.4,.3],...SHOTS.filter(q=>!q.s).map(q=>[q.from-.12,q.to,q.goal?.55:.32,.3]),[widens-1.2,bursts-.05,.5,.2]],T),.06)
const B1=new Quaternion(),S1=new Vector3(),S2=new Vector3()
// The way there in her own space, and how much her neck obeys: [x, y, z, much].
export function spitsAt(T,turn,size){
  const much=spits(T);if(much<.002)return [0,1,0,0]
  birdAt(T,S2).add(S1.set(0,1.9*size*birdGrown(T),0).applyQuaternion(turn));(T<showers?(t,out)=>cutsAt(0,t,out):T<breaks+.6?flameAt:T<gathers2+.8?(t,out)=>pastAt(0,t,out):clashAt)(T,S1).sub(S2).applyQuaternion(turn.clone().invert()).normalize()
  return [S1.x,S1.y,S1.z,much]
}
export function bakeBird({from,to,at},{pairs,reach,size,eyeAt}){
  const turn=birdTurns(from-.3,to+.4,eyeAt),story=t=>t-at+from,level=T=>birdFlies(T)*(1-.75*birdDash(T)),grip=windows(GRIP),knock=windows([...KNOCK,...THROWN,[KICKS,KICKS+.35,.06,.35]]),opens=windows([[reborn+.75,reborn+4.2,.45,.8],[crash+1.85,crash+3,.3,.8,.8],[WHEELS[0].to,WHEELS[0].to+.5,.3,.6,.9],[bird-2.4,bird-1.0,.6,.45,.8],[bird+BRAKES-.16,bird+2.5,.40,.45,1]],.07)
  function wish(k,t,[lift,spread,scale,beat]){
    const T=story(t),own=.5*(lift-[1.08,.12,-.5][k]),pose=[.80-.42*k+own,spread*1.08,scale*1.08,beat*.85,0,-1.6],[draws]=birdVoice(T)
    const to=(goal,u)=>{if(u>0)for(let i=0;i<6;i++)pose[i]=mix(pose[i],goal[i],Math.min(1,u))}
    to([.34-.17*k,spread*1.08,scale*1.22,beat*.95,0,-1.6],level(T))
    // Thrown up for the breath before its cry and before the flame.
    to([1.05-.42*k+own,spread*1.12,scale*1.14,beat,0,-1.6],Math.max(draws,opens(T)))
    // Thrown open against what drives it back.
    to([.92-.36*k,spread*1.16,scale*1.12,beat*.3,0,-1.6],knock(T))
    to([-.5-.2*k,.93,scale*1.0,0,.4,-1.62],birdDash(T))
    // In the grip: wide, dragged round.
    to([.62-.36*k,spread*1.12,scale*1.08,beat,0,-1.6],grip(T))
    // Limp in the fall: the air behind her takes them up.
    to([1.0-.36*k,spread*.98,scale,0,.15,-1.6],falling(T))
    return pose
  }
  const near=[climbA,climbB,hitA,hitB,hitC,pierces,breaks,...FIVES,...LATERS,winds]
  return {turn,...bakeFlight({maps:{from:at,hz:BIRD_HZ,columns:BIRD_COLUMNS},place:(t,out)=>birdAt(story(t),out),turn:(t,out)=>turn(story(t),out),size:t=>size*birdGrown(story(t)),pairs,reach,
    strokes:birdStrokes.filter(([a,b])=>a+b*2>from&&a<to).map(([a,b,c])=>[a-from+at,b,c]),
    acting:t=>{const T=story(t),{strain,draws,cries:sings}=birdDoes(T);return [[birdAims(T),strain,draws,sings],[birdWraps(T),0,birdGrown(T),looks(T)],spitsAt(T,turn(T,B1),size)]},
    acts:{wish,level:t=>level(story(t)),limp:t=>Math.max(.75*birdDash(story(t)),falling(story(t))),soar:()=>0,bends:{low:-.92,high:1.18},brace:t=>{const T=story(t);return near.reduce((n,h)=>n+Math.exp(-(((T-h-.12)/.22)**2)),0)},free:at+(at>25?.05:.25),near:t=>near.some(h=>Math.abs(story(t)-h)<.5),struck:at+to-from+5}})}
}
export function bakeDragon({from,to}){
  const at=(f,wide=.09)=>{const s=soft(f,wide);return t=>s(t+from)},exact=f=>t=>f(t+from),never=900,within=t=>t>from&&t<to?t-from:never,roars=[cries+1.35,storms+1.1,drinks+.9].find(t=>t>from&&t<to)
  const marks={take:to-from,falls:never,opens:never,brakes:never,lands:never,slams:never,leaps:never,looks:never,roars:within(roars??never),quiet:roars?roars-from+1.2:never,crouches:never,widens:within(widens),spent:within(bursts)}
  const say=T=>dragonVoice(T),burst=windows([[widens,bursts,.05,.1],[sweeps,swept,.05,.1],...SHOTS.filter(q=>q.s).map(q=>[q.from,q.to,.05,.1])]),grip=windows(GRIP),knock=windows([...KNOCK,...THROWN,[BITES-.1,KICKS-.15,.3,.15,.7],[KICKS+.05,KICKS+.3,.06,.3,.8],[SLAMS+.02,SLAMS+.4,.05,.35],[crash+2.5,crash+3,.2,.7,.8],[WHEELS[1].to-.05,WHEELS[1].to+.4,.3,.5,.9],[dragon-2.4,dragon-1.0,.6,.45,.6],[dragon+BRAKES-.14,dragon+2.5,.42,.45,1]]),hit=T=>HITS.reduce((n,[t])=>T>=t&&T<t+.8?Math.max(n,Math.exp(-(T-t)*6)):n,0)
  return fly({side:1,wide:1,scale:1},{marks,calm:[4.6,3.4],banks:[17,11.5],strokes:dragonStrokes.filter(([a,b])=>a+b*2>from&&a<to).map(([a,b,c])=>[a-from,b,c]),
    acted:at(holds),aims:exact(aimsAt),target:t=>beamTarget(t+from),
    comes:(t,out)=>dragonAt(t+from,out),goes:(t,out)=>dragonAt(t+from,out),grounded:()=>0,roll:exact(T=>dragonRolls(T)+dragonLeans(T)),wag:at(T=>.7+.5*holds(T)-.4*dragonDash(T)),
    stand:{y:()=>0,z:()=>0,yaw:exact(dragonFaces),held:(t,out)=>{const much=gripped(t+from);if(much>0)heldDragon(t+from,out);return much},
      pitch:at(T=>{const [draws,sings]=say(T);return .84+.32*draws-.06*sings-.10*burst(T)+.42*knock(T)+.55*grip(T)+.05*Math.sin(phased(T)*1.35)}),
      roll:at(T=>.05*Math.sin(phased(T)*.9)+.12*grip(T)*Math.sin(phased(T)*1.7))},
    neck:{lift:at(T=>{const [draws,sings]=say(T),h=holds(T);return h*(.5+.8*draws-.12*sings-.14*burst(T))+(1-h)*.04}),
      curl:at(T=>{const [draws,sings]=say(T),h=holds(T);return h*(.5+1.0*draws-.15*sings-.35*burst(T))+.5*grip(T)}),
      yaw:at(T=>.12*Math.sin(phased(T)*.8)*holds(T)+.25*grip(T)*Math.sin(phased(T)*1.3)),
      jaw:at(T=>{const [,sings]=say(T);return Math.min(1.15,Math.max(.26,1.12*sings,1.12*burst(T),(.62+.45*Math.sin(phased(T)*7.1))*grip(T),.9*hit(T),.55*dragonDash(T)))},.035)},
    wings:{fold:at(T=>mix(-.02,.68+.26*eased(CHARGE+.6,CHARGE+1.15,T)*(T<last+.2?1:0),dragonDash(T))*(1-.9*knock(T))+.10*(1-holds(T))+.85*(1-eased(dragon-COMES+.1,dragon-COMES+.7,T))),
      lift:at(T=>{const [draws,sings]=say(T),h=holds(T);return (1-dragonDash(T))*(h*(.42+.42*draws+.16*sings+.12*burst(T))+(1-h)*.10)+.34*knock(T)}),
      droop:at(T=>.05+.33*say(T)[0]),
      face:at(T=>Math.max(.6*holds(T),.75*knock(T),.8*grip(T))*(1-dragonDash(T))),
      reach:at(T=>.10*holds(T)+.30*knock(T)+.22*grip(T)+.16*say(T)[1])}})
}
export {held,BEAT}
