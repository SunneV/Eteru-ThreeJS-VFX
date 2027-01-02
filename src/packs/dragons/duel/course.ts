import {girth} from './vortex.js'
import {Vector3} from 'three'
import {DUEL,FIELD,eased,fieldAt,held,mix,phased,swayed} from './score.js'
import {DOORS,outOf} from './doors.js'
import {claws} from './fall.js'
import {tunnelAt} from './tunnel.js'

// Where the two are, second by second of the story, in metres of the lake. The
// fire keeps the left, the storm the right half. A mark is [second, [x, y, z],
// speed it comes in with, speed it leaves with]; without speeds it is passed in
// a round bow. Nothing ever stands still in the air: what slows down does it on
// a bend and falls from there into the next thing. They strike in passing and
// fly on: no blow turns a way round on the spot. What is told here is seen from the
// middle of the fight, see `FIELD`.
const {bird,dragon,climbA,climbB,faces,parts,slices,first,showers,answers,rushes,hitA,hitB,hitC,pierces,flames,breaks,five,locks,crash,duels,widens,gears,bursts,reborn,drinks,last,again,winds,above,gathers2}=DUEL
// Apart over the clouds each comes round in one wide bow: out on the near side,
// back on the far one. There it throws its wings open and hangs, and from there it
// rushes. It never stands: whoever has no speed has no direction either, and spins.
// [from, to, how far out, middle and half of the bow in depth].
export const CHARGE=last-2.7
export const WHEELS=[{from:above+2.55,to:above+4.2,x:178,z:-36,r:20},{from:above+3.4,to:above+5.25,x:192,z:-38,r:20.5}]
const OPEN=.5,CREEPS=3.2
const wheel=(s,{from,to,x,z,r})=>T=>{const u=(T-from)/(to-from),a=Math.PI*(1.24*u-.24*u*u);return [s*(x+r*Math.sin(a)),126.5+5*Math.sin(a)-8*u*u,z+r*Math.cos(a)]}
const stands=({to,x})=>x-5.4-CREEPS*(CHARGE-to-OPEN)
const hangs=(s,own)=>T=>[s*(stands(own)+CREEPS*(CHARGE-T)),118.4+.9*Math.sin((T-CHARGE)*2.2)+1.1*eased(own.to+1.1,own.to+.3,T),own.z-own.r-.5*Math.sin((T-CHARGE)*1.9)]
// The last rush, straight at the other, slow at first and then faster all the way.
const charge=(s,own)=>T=>{const u=(T-CHARGE)/(last-CHARGE),w=eased(.12,.62,u),slow=CREEPS*(last-CHARGE);return [s*(stands(own)-slow*u-(stands(own)-2.5-slow)*(.24*u**1.6+.76*u**3.6)),118.4-6.4*u*u+w*1.8*Math.sin(u*8)*(1-u),mix(own.z-own.r,-60,u*u*(3-2*u))+s*w*3*Math.sin(u*6.28)*(1-u)]}
const list=(from,to,step,at)=>{const n=Math.round((to-from)/step);return Array.from({length:n+1},(_,i)=>{const T=from+(to-from)*i/n;return [T,at(T)]})}
// Blow after blow on one great bow through the sky: both wind themselves round
// it like two strands and cross at every one.
export const FIVE=[[0,32,0],[24,41,-12],[21,56,-32],[-10,60,-38],[-27,47,-17],[-2,51,-5]]
export const LATER=[[0,40,0],[35,24,-28],[-31,53,-30],[-3,9,6],[0,27,-40]]
const braid=(places,times,s,wide)=>places.flatMap(([x,y,z],i)=>{
  const own=[times[i],[x+s*2.2,y+.3*s,z]],next=places[i+1]
  if(!next)return [own]
  const d=new Vector3(next[0]-x,next[1]-y,next[2]-z),side=new Vector3(-d.y,d.x,.55*d.length()).normalize().multiplyScalar(s*wide*(i%2?-1:1))
  return [own,[mix(times[i],times[i+1],.5),[x+d.x*.46+side.x,y+d.y*.46+side.y,z+d.z*.46+side.z]]]
})
// Round each other while they shoot: past each beam with a roll.
const roundAt=T=>-.12+.028*(T-widens)+6.0832*(eased(duels-1.2,gathers2+1.6,T)-1)
// Whoever strains or waits treads the air: a slow wheel, never a stop.
const treads=(T,s,quick,wide)=>[wide*Math.sin(phased(T)*quick+s*1.3),wide*1.15*Math.cos(phased(T)*quick+s*1.3)]
const orbit=s=>T=>{const a=roundAt(T),[y,z]=treads(T,s,1.35,4.6),w=eased(gathers2-.5,gathers2+1.5,T),r=mix(40,78,eased(gathers2-1.5,gathers2+2.4,T))-3*Math.sin((T-duels)*3.93);return [s*r*Math.cos(a)*1.0,35+s*6*Math.sin((T-duels)*3.93+.6)*(1-eased(gathers2-.8,gathers2+.6,T))+w*y,-12-s*r*.52*Math.sin(a)+w*z]}
// Drawn in by the whirl between them, driven back by the second gear, and drawn
// in once more, helpless, before all of it goes off.
const strain=s=>T=>{const a=roundAt(T),[y,z]=treads(T,s,1.35,4.6),r=78-15*eased(widens,gears-1,T)+9*eased(gears-.1,gears+2.5,T)-22*eased(bursts-3.4,bursts+.2,T)+1.4*Math.sin(phased(T)*1.45+s);return [s*r*Math.cos(a),35+y+3*eased(gears,gears+3,T)*s,-12-s*r*.52*Math.sin(a)+z]}
const waits=s=>T=>{const [y,z]=treads(T,s,1.5,5);return [s*(37+2.4*Math.sin((T-faces)*1.1)),31+y,2+z*1.2]}
// Up round the tornado, against each other: they meet on every bar, in front of
// it and behind it.
export const PILLAR=[0,FIELD-68],WIND=Math.PI/1.6
// Outside of it by the length of a wing, also where it opens under the clouds.
const climb=s=>T=>{const t=T-winds,a=Math.PI/2+s*WIND*t,y=27+44*held(t/12.8)**1.25,near=28-4*held(t/12.8),wide=girth(y)+9.5,r=.5*(near+wide+Math.sqrt((near-wide)**2+9))+1.2*s;return [PILLAR[0]+r*Math.cos(a),y+s*.8,PILLAR[1]-FIELD+r*Math.sin(a)]}
// Where she falls into the lake, burns under it and comes out of it again: one place.
export const REBIRTH=[-50,FIELD-6]
const five5=[five,five+.6,five+1.2,five+1.8,five+2.4,locks],later=[again,again+1.6,again+3.2,again+4.8,winds]
// Out of the depth behind its door in the sky, along the middle of its way, as fast
// as they come out of it: `t` seconds before that. They are first seen before the light at its end.
export const COMES=3.2
const depths=(s,quick,more)=>t=>{const z=-1.5-quick*t-more*t*t,[a,b]=tunnelAt(s,z);const p=outOf(2+s,[a,b+.4*Math.sin(t*3.1)*held(t),z]);p.z-=FIELD;return p.toArray()}
// Out of the door like a stone: the way it hangs, then down, faster and faster, and
// round over the water, where all of that speed is gone within a wing's length. One
// curve from the door to the place where it hangs, told by how fast it is.
const HANGS=[19.5,9.4,9],FALLS=2.05
const dive=s=>{
  const side=s?1:-1,{at,way}=DOORS[2+s],from=[at.x,at.y,at.z-FIELD],to=[side*HANGS[0],HANGS[1]+(s?.6:0),HANGS[2]-(s?1:0)],bend=[from.map((v,i)=>v+way.getComponent(i)*35),to.map((v,i)=>v+[side*2.2,-4.2,-19][i])],N=240,at1=u=>{const w=1-u;return from.map((v,i)=>v*w*w*w+3*bend[0][i]*u*w*w+3*bend[1][i]*u*u*w+to[i]*u*u*u)}
  const far=[0];for(let i=1;i<=N;i++)far.push(far[i-1]+Math.hypot(...at1(i/N).map((v,k)=>v-at1((i-1)/N)[k])))
  const quick=t=>mix(39,60,eased(-.3,1.35,t))*(1-.965*swayed(1.17,1.98,t)),gone=[0];for(let i=1;i<=N;i++)gone.push(gone[i-1]+quick((i-.5)/N*FALLS))
  return t=>{const want=gone[Math.round(t/FALLS*N)]/gone[N]*far[N];let i=1;while(i<N&&far[i]<want)i++;return at1((i-1+(want-far[i-1])/(far[i]-far[i-1]))/N)}
}
const falls=(s,born)=>{const at=dive(s);return [...list(.1,FALLS,.13,at).map(([t,p])=>[born+t,p]),[born+2.5,at(FALLS).map((v,i)=>v+[0,.9,-.4][i])],[born+2.95,at(FALLS).map((v,i)=>v+[(s?1:-1)*1.0,3.0,-2.6][i])]]}
const fire=[...list(-COMES,-.2,.2,T=>depths(0,24,3)(-T)).map(([t,p])=>[bird+t,p]),[bird,depths(0,24,3)(0)],...falls(0,bird),
  // One stroke and up, round the other, and a blow on each time they meet.
  [climbA-.72,[-26,22,2]],[climbA-.36,[-18,31,.5]],[climbA,[-1.6,38,-3],[52,16,-16]],[climbA+.52,[22,48,-14]],[climbA+1.06,[21,55,-31]],[climbB,[1.5,56,-31],[-52,0,12]],[climbB+.55,[-24,52,-20]],[climbB+1.05,[-38,43,-6]],
  ...list(faces+.55,parts-.35,.4,waits(-1)),
  // They part and come in low, each from its end of the lake; what they breathe cuts it open.
  [parts+.35,[-54,31,-4]],[parts+.95,[-74,19,-6]],[parts+1.5,[-76,12.5,6]],[slices,[-65,12,11]],[first,[-39,16.5,7]],[first+.45,[-37,24,0]],
  // Thrown back by what they raised, over the dragon, balls of fire out of both wings.
  [first+1.1,[-39,35,2]],[first+1.8,[-26,43,10]],[first+2.5,[-9,42,2]],[first+3.1,[-9,35,-16]],[first+3.7,[-25,23,-30]],[first+4.35,[-47,14,-26]],[first+4.95,[-66,17,-10]],[first+5.35,[-66,27,-1]],
  [rushes+.1,[-55,33.4,0],[34,-1,1]],[hitA,[-2.7,30,0],[104,-4,-10]],[hitA+.42,[33,31,-9]],[hitA+.95,[49,39,-31]],[hitA+1.5,[22,48,-54]],[hitA+2.1,[-19,36,-61]],[hitA+2.65,[-37,14,-43]],[hitB,[-2,5.6,-12],[80,5,40]],[hitB+.5,[31,16,7]],[hitB+1.1,[50,36,4]],[hitB+1.8,[46,56,-16]],[hitC-.6,[28,62,-24]],[hitC,[1.6,45,-6],[-56,-40,28]],[hitC+.5,[-22,36,10]],
  // Above it, round it, feathers all the time.
  [hitC+1.05,[-36,48,18]],[hitC+1.9,[-39,59,13]],[hitC+2.8,[-47,55,-4]],[hitC+3.8,[-42,51,-26]],[hitC+4.8,[-24,49,-38]],[pierces-.5,[-11,46,-34]],[pierces,[-8,42.5,-25]],
  // Away, close over the water.
  [pierces+.7,[-38,18,-14]],[pierces+1.4,[-58,13.5,-30]],[pierces+2.2,[-48,13.2,-56]],[pierces+3,[-20,13.4,-66]],[pierces+3.8,[13,13.2,-62]],[pierces+4.6,[42,14,-44]],[pierces+5.4,[53,19,-16]],[flames,[40,33,5]],[flames+1,[25,38,16]],[flames+1.9,[10,36,21]],[flames+2.7,[1,33,14]],[breaks,[-3,30.6,2]],
  [breaks+.6,[-29,37,-14]],[breaks+1.1,[-47,28,-4]],[breaks+1.6,[-60,33,8]],[breaks+2.15,[-66,24,-5]],[breaks+2.7,[-58,31,-8]],[five-.45,[-39,33,-1],[62,-1,1]],...braid(FIVE,five5,-1,13).slice(0,-1),
  ...list(locks,crash,.08,claws(-1)),
  // Under the water both let go of each other, and each breaks out on its own side.
  [crash+.25,[-6,-8,1]],[crash+.65,[-16,-16,-1]],[crash+1.05,[-26,-15,-4]],[crash+1.4,[-33,-4,-6]],[crash+1.65,[-37,11,-7]],[crash+2.15,[-44,31,-8]],[crash+2.8,[-54,40,-9]],[crash+3.4,[-58,42,-16]],[crash+4,[-54,41,-24]],[crash+4.7,[-46,39,-26]],[crash+5.3,[-41,36.5,-21]],...list(duels,widens-.4,.4,orbit(-1)),...list(widens,bursts,.4,strain(-1)),
  // Thrown back, no wing beats any more: she falls, burning, where all can see it.
  [bursts+.3,[-61,42,2]],[bursts+.75,[-67,43,1]],[bursts+1.2,[-65,30,-1]],[bursts+1.6,[-60,11,-3]],[bursts+1.85,[-56,-3,-4]],[bursts+2.3,[-52,-17,-5]],[bursts+2.75,[REBIRTH[0],-19,REBIRTH[1]-FIELD]],
  // Out of the same place, a pillar of fire.
  [reborn,[REBIRTH[0],0,REBIRTH[1]-FIELD],[0,62,0]],[reborn+.75,[-49.5,40,-6]],[reborn+1.55,[-47,56,-4]],[reborn+2.6,[-41,61,3]],[reborn+3.6,[-38,57,11]],[reborn+4.6,[-44,52,12]],[reborn+5.35,[-48,48,6]],[again-.5,[-38,44,1],[52,-4,0]],...braid(LATER,later,-1,24).slice(0,-1),
  ...list(winds,above-.4,.2,climb(-1)),[above,[-9,77,-30]],[above+.7,[-21,108,-27]],[above+1.25,[-60,121.5,-24]],[above+1.85,[-112,128,-20]],...list(WHEELS[0].from,WHEELS[0].to,.155,wheel(-1,WHEELS[0])),...list(WHEELS[0].to+OPEN,CHARGE-.3,.3,hangs(-1,WHEELS[0])),...list(CHARGE,last-.3,.35,charge(-1,WHEELS[0])),[last,[-2.4,112,-60],[86,-3,0]],[last+.5,[38,110,-60]]]
const storm=[...list(-COMES,-.2,.2,T=>depths(1,24,3)(-T)).map(([t,p])=>[dragon+t,p]),[dragon,depths(1,24,3)(0)],...falls(1,dragon),
  [climbA-.72,[26.5,21,-1]],[climbA-.36,[18.5,31,-3]],[climbA,[1.6,39,-3],[-52,16,14]],[climbA+.52,[-23,48,7]],[climbA+1.06,[-22,56,-9]],[climbB,[-1.5,57,-27],[52,0,-16]],[climbB+.55,[25,54,-31]],[climbB+1.05,[39,44,-15]],
  ...list(faces+.55,parts-.35,.4,waits(1)),[parts+.35,[55,31,-1]],[parts+.95,[76,20,-2]],[parts+1.5,[78,14,9]],[slices,[67,13.5,12]],[first,[40,18.5,8]],[first+.45,[39,24.5,-1]],
  // Close over the water, from side to side, what is thrown at it goes off behind it.
  [first+1,[34,17,-19]],[first+1.55,[16,9.6,-27]],[first+2.15,[-10,8.6,-23]],[first+2.75,[-32,10.5,-8]],[first+3.35,[-41,19,14]],[first+3.95,[-26,31,29]],[first+4.6,[16,38,27]],[first+5,[36,37,18]],[first+5.35,[46,35.4,4]],
  [rushes+.1,[44,34,-4],[-30,-1,-10]],[hitA,[2.8,30.6,0],[-104,4,10]],[hitA+.42,[-33,35,9]],[hitA+.95,[-48,45,28]],[hitA+1.5,[-19,51,46]],[hitA+2.1,[25,41,37]],[hitA+2.65,[41,20,6]],[hitB,[1.6,7,-17],[-84,5,3]],[hitB+.5,[-36,15,-12]],[hitB+1.1,[-56,31,1]],[hitB+1.8,[-46,44,13]],[hitC-.6,[-26,42,6]],[hitC,[-1,41.5,-5],[60,4,-18]],
  // Through the rain of feathers, from side to side, and up through her.
  [hitC+.45,[23,39,-12]],[hitC+.9,[40,26,-14]],[hitC+1.35,[48,16,-5]],[hitC+1.8,[46,15,9]],[hitC+2.35,[33,25,22]],[hitC+2.95,[16,15,21]],[hitC+3.55,[25,9,-1]],[hitC+4.15,[13,20,-17]],[hitC+4.75,[12,13,-40]],[pierces-.8,[0,15,-53]],[pierces-.35,[-6,25,-44]],[pierces,[-6.5,40,-25.5],[4,52,50]],
  [pierces+.6,[2,63,-1]],[pierces+1.4,[17,66,8]],[pierces+2.3,[29,56,2]],[pierces+3.4,[23,48,6]],[pierces+4.5,[10,45,14]],[pierces+5.6,[-9,43,12]],[flames+.3,[-25,37,3]],[flames+1,[-39,27,6]],[flames+1.7,[-41,25,23]],[flames+2.4,[-28,29,29]],[breaks-.35,[-15,31,17]],[breaks,[-1.6,31,3.6],[44,10,-40]],
  [breaks+.65,[24,47,-20]],[breaks+1.4,[48,58,-29]],[breaks+2.1,[62,55,-15]],[breaks+2.75,[58,43,-3]],[five-.45,[40,35,0],[-62,-3,0]],...braid(FIVE,five5,1,13).slice(0,-1),
  ...list(locks,crash,.08,claws(1)),
  [crash+.25,[6,-8,-9]],[crash+.7,[15,-19,-10]],[crash+1.3,[27,-23,-10]],[crash+1.85,[36,-17,-9]],[crash+2.2,[40,-4,-8]],[crash+2.45,[43,11,-6]],[crash+2.95,[49,31,-1]],[crash+3.4,[55,43,7]],[crash+3.95,[54,49,18]],[crash+4.5,[45,48,24]],[crash+5.1,[37,43,17]],[crash+5.75,[38,39,3]],...list(duels,widens-.4,.4,orbit(1)),...list(widens,bursts,.4,strain(1)),
  // Thrown up into the clouds: there it hangs until it has drunk the storm, and
  // out of the same cloud it comes back.
  [bursts+.3,[61,43,-26]],[bursts+.8,[72,55,-32]],[bursts+1.5,[78,69,-38]],[bursts+2.4,[78,80,-42]],[reborn+.6,[72,86,-44]],[reborn+1.8,[62,83,-40]],[drinks-.5,[55,72,-32]],[drinks+.3,[51,60,-19]],[drinks+1.1,[53,53,-7]],[again-1.2,[56,48,5]],[again-.5,[39,44,1],[-54,-4,0]],...braid(LATER,later,1,24).slice(0,-1),
  ...list(winds,above-.4,.2,climb(1)),[above,[9,78,-30]],[above+.7,[20,110,-29]],[above+1.7,[82,129,-25]],[above+2.6,[141,129.5,-20]],...list(WHEELS[1].from,WHEELS[1].to,.185,wheel(1,WHEELS[1])),...list(WHEELS[1].to+OPEN,CHARGE-.3,.3,hangs(1,WHEELS[1])),...list(CHARGE,last-.3,.35,charge(1,WHEELS[1])),[last,[2.6,112.6,-60],[-86,-3,0]],[last+.5,[-38,110,-60]]]
const FINE=120,WEIGHT=.095
const course=told=>{
  const marks=told.map(([t,[x,y,z],...speeds])=>[t,[x,y,z+fieldAt(t)],...speeds])
  const n=marks.length,t=marks.map(m=>m[0]),p=marks.map(m=>m[1]),into=[],away=[]
  for(let i=1;i<n;i++)if(t[i]<=t[i-1])throw Error(`marks of a flight out of order at ${t[i]}`)
  marks.forEach(([,,a,b],i)=>{
    const h=Math.max(0,i-1),j=Math.min(n-1,i+1),d0=t[i]-t[h]||1,d1=t[j]-t[i]||1
    const v=a??p[i].map((x,k)=>i===0?(p[j][k]-x)/d1:i===n-1?(x-p[h][k])/d0:((x-p[h][k])/d0*d1+(p[j][k]-x)/d1*d0)/(d0+d1))
    into.push(v);away.push(b??v)
  })
  const at=(T,out)=>{
    const x=Math.min(t[n-1],Math.max(t[0],T))
    let i=0,j=n-1
    while(j-i>1){const m=(i+j)>>1;if(t[m]<=x)i=m;else j=m}
    const h=t[i+1]-t[i],u=(x-t[i])/h,a=u*u*(3-2*u),b=u*(1-u)*(1-u)*h,c=u*u*(u-1)*h
    return out.set(...[0,1,2].map(k=>p[i][k]*(1-a)+p[i+1][k]*a+away[i][k]*b+into[i+1][k]*c))
  }
  // A body has mass: whatever pushes it, its speed changes softly. The way through
  // the marks is weighed with a bell of a tenth of a second, so it has no corner
  // anywhere, neither in its speed nor in what presses it.
  const from=t[0],n1=Math.ceil((t[n-1]-from)*FINE)+1,raw=new Float64Array(n1*3),way=new Float64Array(n1*3),q=new Vector3(),half=Math.ceil(WEIGHT*3.2*FINE),bell=Array.from({length:half*2+1},(_,i)=>Math.exp(-.5*((i-half)/FINE/WEIGHT)**2)),whole=bell.reduce((x,y)=>x+y)
  for(let i=0;i<n1;i++)at(from+i/FINE,q).toArray(raw,i*3)
  // Past both ends it goes on as it came.
  const past=(i,k)=>i<0?2*raw[k]-raw[Math.min(n1-1,-i)*3+k]:i>=n1?2*raw[(n1-1)*3+k]-raw[Math.max(0,2*n1-2-i)*3+k]:raw[i*3+k]
  for(let i=0;i<n1;i++)for(let k=0;k<3;k++){let sum=0;for(let j=-half;j<=half;j++)sum+=bell[j+half]*past(i+j,k);way[i*3+k]=sum/whole}
  return (T,out)=>{
    const x=Math.min(n1-1.0001,Math.max(0,(T-from)*FINE)),i=Math.floor(x),u=x-i,h=Math.max(0,i-1),j=i+1,l=Math.min(n1-1,i+2)
    return out.set(...[0,1,2].map(k=>{const p0=way[h*3+k],p1=way[i*3+k],p2=way[j*3+k],p3=way[l*3+k];return p1+.5*u*(p2-p0+u*(2*p0-5*p1+4*p2-p3+u*(3*(p1-p2)+p3-p0)))}))
  }
}
const birdWay=course(fire),dragonWay=course(storm)
// Where their ways cross they do not go through each other: one goes over the
// other, near enough for its claws. Each way is bent aside by half of what is
// missing, for as long as they are close. [about when, metres between both].
const CLOSE=[[climbA,11.5],[climbB,11.5],[hitA,11],[hitB,11],[hitC,11.5],[pierces,12],[breaks,11.5],...[0,.6,1.2,1.8,2.4].map(x=>[five+x,11.2]),[locks-.1,10.5],...[0,1.6,3.2,4.8].map(x=>[again+x,12]),...Array.from({length:8},(_,k)=>[winds+1.6*k,12.5]),[last,8]]
const passes=CLOSE.map(([about,room],i)=>{
  const p=new Vector3(),q=new Vector3(),rel=(T,out)=>birdWay(T,out).sub(dragonWay(T,q))
  let t=about,best=1e9
  for(let T=about-.25;T<=about+.25;T+=.01){const d=rel(T,p).lengthSq();if(d<best){best=d;t=T}}
  const way=rel(t+.06,new Vector3()).sub(rel(t-.06,p)).normalize(),r=rel(t,new Vector3()),aside=new Vector3(0,1,0).addScaledVector(way,-way.y)
  // Who climbs or falls passes to its side.
  if(aside.length()<.35)aside.set(1,0,.4).addScaledVector(way,-way.x-.4*way.z)
  aside.normalize();if(aside.dot(r)<0||Math.abs(aside.dot(r))<2.4&&i%2)aside.negate()
  const along=r.dot(aside),missing=room*room-r.lengthSq()+along*along
  return {t,aside,far:missing>0?Math.max(0,Math.sqrt(missing)-along)/2:0}
})
const apart=(way,s)=>(T,out)=>{
  way(T,out)
  for(const {t,aside,far} of passes){const d=(T-t)/.34;if(d>-3&&d<3)out.addScaledVector(aside,s*far*Math.exp(-d*d))}
  return out
}
export const birdAt=apart(birdWay,1),dragonAt=apart(dragonWay,-1)
const a=new Vector3(),b=new Vector3()
export const speedOf=(at,T)=>at(T+.03,a).sub(at(T-.03,b)).length()/.06
