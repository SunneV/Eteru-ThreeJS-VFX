import {girth} from './vortex.js'
import {Vector3} from 'three'
import {DUEL,eased,held,mix} from './score.js'

// Where the two are, second by second of the story, in metres of the lake. The
// fire keeps the left, the storm the right half. A mark is [second, [x, y, z],
// speed it comes in with, speed it leaves with]; without speeds it is passed in
// a round bow. Nothing ever stands still in the air: what slows down does it on
// a bend and falls from there into the next thing. Only a blow breaks a way.
const {bird,dragon,faces,rushes,hitA,hitB,hitC,pierces,flames,breaks,storms,five,locks,crash,duels,parts,widens,gears,bursts,reborn,drinks,last,again,winds,above,gathers2}=DUEL
const list=(from,to,step,at)=>{const n=Math.round((to-from)/step);return Array.from({length:n+1},(_,i)=>{const T=from+(to-from)*i/n;return [T,at(T)]})}
// Blow after blow on a zigzag over the whole sky: both ways cross at every one.
export const FIVE=[[0,32,0],[25,49,-20],[-21,57,-30],[7,21,-8],[-15,37,8],[0,52,-6]]
export const LATER=[[0,40,0],[35,24,-28],[-31,53,-30],[-3,9,6],[0,27,-40]]
const braid=(places,times,s,wide)=>places.flatMap(([x,y,z],i)=>{
  const own=[times[i],[x+s*2.2,y+.3*s,z]],next=places[i+1]
  if(!next)return [own]
  const d=new Vector3(next[0]-x,next[1]-y,next[2]-z),side=new Vector3(-d.y,d.x,.55*d.length()).normalize().multiplyScalar(s*wide*(i%2?-1:1))
  return [own,[mix(times[i],times[i+1],.5),[x+d.x*.46+side.x,y+d.y*.46+side.y,z+d.z*.46+side.z]]]
})
// Claw in claw: thrown up once more, then down, faster and faster.
export const spinAt=T=>{const t=held((T-locks)/(crash-locks))*(crash-locks);return .35+.8*t+.36*t*t}
const dropAt=T=>{const t=T-locks;return 52+13*t-3.24*t*t}
const claws=s=>T=>{const a=spinAt(T),r=4.3+.7*held((T-locks)/2)+.5*Math.sin(T*5.1)+5.2*Math.exp(-(((T-locks-.52)/.34)**2));return [s*r*Math.cos(a),dropAt(T),-6+3*held((T-locks)/6.4)-s*r*Math.sin(a)]}
// Round each other while they shoot: past each beam with a roll.
const roundAt=T=>-.12+.028*(T-widens)+6.0832*(eased(duels-1.2,gathers2+1.6,T)-1)
// Whoever strains or waits treads the air: a slow wheel, never a stop.
const treads=(T,s,quick,wide)=>[wide*Math.sin(T*quick+s*1.3),wide*1.15*Math.cos(T*quick+s*1.3)]
const orbit=s=>T=>{const a=roundAt(T),[y,z]=treads(T,s,1.35,4.6),w=eased(gathers2-.5,gathers2+1.5,T),r=mix(40,78,eased(gathers2-1.5,gathers2+2.4,T))-3*Math.sin((T-duels)*3.93);return [s*r*Math.cos(a)*1.0,35+s*6*Math.sin((T-duels)*3.93+.6)*(1-eased(gathers2-.8,gathers2+.6,T))+w*y,-12-s*r*.52*Math.sin(a)+w*z]}
// Drawn in by the whirl between them, driven back by the second gear.
const strain=s=>T=>{const a=roundAt(T),[y,z]=treads(T,s,1.35,4.6),r=78-15*eased(widens,gears-1,T)+9*eased(gears-.1,gears+2.5,T)+1.4*Math.sin(T*1.45+s);return [s*r*Math.cos(a),35+y+3*eased(gears,gears+3,T)*s,-12-s*r*.52*Math.sin(a)+z]}
const waits=s=>T=>{const [y,z]=treads(T,s,1.5,5);return [s*(54+2.4*Math.sin((T-faces)*1.1)),31+y,2+z*1.2]}
// Up round the tornado, against each other: they meet on every bar, in front of
// it and behind it.
export const PILLAR=[0,-68],WIND=Math.PI/1.6
// Outside of it by the length of a wing, also where it opens under the clouds.
const climb=s=>T=>{const t=T-winds,a=Math.PI/2+s*WIND*t,y=27+44*held(t/12.8)**1.25,near=28-4*held(t/12.8),wide=girth(y)+9.5,r=.5*(near+wide+Math.sqrt((near-wide)**2+9))+1.2*s;return [PILLAR[0]+r*Math.cos(a),y+s*.8,PILLAR[1]+r*Math.sin(a)]}
const five5=[five,five+.6,five+1.2,five+1.8,five+2.4,locks],later=[again,again+1.6,again+3.2,again+4.8,winds]
const fire=[[bird-.6,[-14.7,4.2,-29]],[bird-.2,[-14.7,4.5,-21]],[bird,[-14.5,5.2,-12]],[bird+.25,[-13.6,7,-1]],[bird+.6,[-9,12,10]],[bird+1.05,[2,20,17]],[bird+1.7,[18,29,8]],[bird+2.5,[19,36,-16]],[bird+3.4,[-4,38,-36]],[bird+4.4,[-34,33,-34]],[bird+5.4,[-52,26,-10]],[bird+6.4,[-44,23,17]],
  [bird+7.4,[-20,27,28]],[bird+8.4,[2,35,16]],[bird+9.4,[-2,41,-12]],[bird+10.4,[-26,38,-28]],[bird+11.5,[-50,31,-18]],...list(faces,faces+4.4,.4,waits(-1)),[rushes+.1,[-55,33.4,0],[34,-1,1]],[hitA,[-2.7,30,0],[128,-6,0],[-66,26,-34]],
  [hitA+.75,[-30,42,-20]],[hitA+1.5,[-46,40,-40]],[hitA+2.2,[-46,22,-46]],[hitB-.45,[-31,9,-33],[62,-16,34]],[hitB,[-2,5.6,-12],[80,5,40]],[hitB+.5,[31,16,7]],[hitB+1.1,[50,36,4]],[hitB+1.8,[46,56,-16]],[hitC-.6,[28,62,-24],[-52,-4,14]],[hitC,[1.6,45,-6],[-54,-62,34],[-34,48,26]],
  // Above it, round it, feathers all the time.
  [hitC+.8,[-14,60,12]],[hitC+1.8,[-33,60,14]],[hitC+2.8,[-47,55,-4]],[hitC+3.8,[-42,51,-26]],[hitC+4.8,[-24,49,-38]],[pierces-.5,[-11,46,-34]],[pierces,[-7,42.5,-25],[14,-6,22],[-52,-34,26]],
  // Away, close over the water.
  [pierces+.7,[-38,18,-14]],[pierces+1.4,[-58,13.5,-30]],[pierces+2.2,[-48,13.2,-56]],[pierces+3,[-20,13.4,-66]],[pierces+3.8,[13,13.2,-62]],[pierces+4.6,[42,14,-44]],[pierces+5.4,[53,19,-16]],[flames,[40,33,5]],[flames+1,[25,38,16]],[flames+1.9,[10,36,21]],[flames+2.7,[1,33,14]],[breaks,[-1,30.6,3],[-6,-6,-16],[-60,14,-26]],
  [breaks+.6,[-29,37,-14]],[breaks+1.1,[-47,28,-4]],[breaks+1.6,[-60,33,8]],[breaks+2.15,[-66,24,-5]],[breaks+2.7,[-58,31,-8]],[five-.45,[-39,33,-1],[62,-1,1]],...braid(FIVE,five5,-1,15).slice(0,-1),
  ...list(locks,crash,.1,claws(-1)),[crash+.35,[-14,3.4,-1]],[crash+.9,[-34,13,6]],[crash+1.7,[-51,25,4]],[crash+2.8,[-59,34,-8]],[crash+3.9,[-52,39,-19]],[duels-1.3,[-42,38,-17]],...list(duels,widens-.4,.4,orbit(-1)),...list(widens,bursts,.4,strain(-1)),[bursts+.35,[-86,27,-10]],[bursts+.9,[-96,6,-4]],[bursts+1.4,[-98,-14,-2]],
  // Out of the lake, a pillar of fire.
  [reborn-.9,[-9,-30,-14]],[reborn-.3,[-9,-14,-14],[0,46,0]],[reborn,[-9,3,-14],[0,72,0]],[reborn+.7,[-8,42,-14]],[reborn+1.5,[-4,60,-11]],[reborn+2.5,[6,63,2]],[reborn+3.4,[1,57,18]],[reborn+4.4,[-24,53,20]],[reborn+5.3,[-46,48,8]],[again-.5,[-38,44,1],[52,-4,0]],...braid(LATER,later,-1,24).slice(0,-1),
  ...list(winds,above-.4,.2,climb(-1)),[above,[-9,77,-30]],[above+.7,[-15,108,-27]],[above+1.7,[-38,128,-20]],[above+2.9,[-74,127,-24]],[above+4.1,[-99,121,-42]],[above+5.1,[-101,117,-57]],[above+6.2,[-88,115,-62]],[last-1.4,[-63,114,-61],[34,-.5,.5]],[last,[-2.4,112,-60],[96,-2,0]],[last+.5,[38,110,-60]]]
const storm=[[dragon-.8,[14.7,4.4,-31]],[dragon-.25,[14.7,4.7,-20.5]],[dragon,[14.5,5.6,-11]],[dragon+.25,[13.4,8,-1]],[dragon+.6,[9.5,14,10]],[dragon+1.05,[6,24,16]],[dragon+1.7,[13,37,9]],[dragon+2.5,[31,45,-9]],[dragon+3.5,[52,42,-28]],[dragon+4.6,[65,34,-22]],[dragon+5.5,[63,29,-6]],...list(faces,faces+4.4,.4,waits(1)),
  [rushes+.1,[55,33.6,0],[-34,-1,-1]],[hitA,[2.8,30.6,0],[-128,-6,0],[62,30,30]],
  [hitA+.75,[31,46,15]],[hitA+1.5,[50,43,3]],[hitA+2.2,[49,26,-17]],[hitB-.45,[33,13,-22],[-64,-14,6]],[hitB,[1.6,7,-17],[-84,5,3]],[hitB+.5,[-36,15,-12]],[hitB+1.1,[-56,31,1]],[hitB+1.8,[-46,44,13]],[hitC-.6,[-26,42,6],[48,-2,-16]],[hitC,[-1,41.5,-5],[60,8,-20],[34,-64,-22]],
  // Through the rain of feathers, from side to side, and up through her.
  [hitC+.6,[18,15,-19]],[hitC+1.15,[37,8,-14]],[hitC+1.75,[47,17,6]],[hitC+2.35,[33,25,22]],[hitC+2.95,[16,15,21]],[hitC+3.55,[25,9,-1]],[hitC+4.15,[13,20,-17]],[hitC+4.75,[12,13,-40]],[pierces-.8,[0,15,-53]],[pierces-.35,[-6,25,-44],[-6,38,42]],[pierces,[-6.5,40,-25.5],[2,46,56]],
  [pierces+.6,[2,63,-1]],[pierces+1.4,[17,66,8]],[pierces+2.3,[29,56,2]],[pierces+3.4,[23,48,6]],[pierces+4.5,[10,45,14]],[pierces+5.6,[-9,43,12]],[flames+.3,[-25,37,3]],[flames+1,[-39,27,6]],[flames+1.7,[-41,25,23]],[flames+2.4,[-28,29,29]],[breaks-.35,[-14,31,19],[40,4,-36]],[breaks,[-1.6,31,3.6],[52,14,-46]],
  [breaks+.65,[24,47,-20]],[breaks+1.4,[48,58,-29]],[breaks+2.1,[62,55,-15]],[breaks+2.75,[58,43,-3]],[five-.45,[40,35,0],[-62,-3,0]],...braid(FIVE,five5,1,15).slice(0,-1),
  ...list(locks,crash,.1,claws(1)),[crash+.35,[14,3.6,-1]],[crash+.9,[33,15,-6]],[crash+1.7,[50,28,-5]],[crash+2.8,[60,37,4]],[crash+3.9,[54,40,7]],[duels-1.3,[42,38,-7]],...list(duels,widens-.4,.4,orbit(1)),...list(widens,bursts,.4,strain(1)),[bursts+.35,[88,44,-16]],[bursts+.9,[98,60,-24]],[bursts+1.6,[92,74,-36]],
  // Under the clouds, where every bolt of the storm goes into it.
  [reborn+.2,[66,74,-50]],[reborn+1.4,[48,64,-44]],[drinks-.6,[44,55,-26]],[drinks+.6,[52,53,-8]],[drinks+1.8,[58,52,4]],[again-1.2,[56,48,5]],[again-.5,[39,44,1],[-54,-4,0]],...braid(LATER,later,1,24).slice(0,-1),
  ...list(winds,above-.4,.2,climb(1)),[above,[9,78,-30]],[above+.7,[15,110,-29]],[above+1.7,[40,129,-26]],[above+2.9,[76,127,-30]],[above+4.1,[100,121,-47]],[above+5.1,[102,117,-60]],[above+6.2,[89,115,-62]],[last-1.4,[63,114,-61],[-34,-.5,.3]],[last,[2.6,112.6,-60],[-96,-2,0]],[last+.5,[-38,110,-60]]]
const course=marks=>{
  const n=marks.length,t=marks.map(m=>m[0]),p=marks.map(m=>m[1]),into=[],away=[],torn=[]
  for(let i=1;i<n;i++)if(t[i]<=t[i-1])throw Error(`marks of a flight out of order at ${t[i]}`)
  marks.forEach(([,,a,b],i)=>{
    const h=Math.max(0,i-1),j=Math.min(n-1,i+1),d0=t[i]-t[h]||1,d1=t[j]-t[i]||1
    const v=a??p[i].map((x,k)=>i===0?(p[j][k]-x)/d1:i===n-1?(x-p[h][k])/d0:((x-p[h][k])/d0*d1+(p[j][k]-x)/d1*d0)/(d0+d1))
    into.push(v);away.push(b??v);if(b)torn.push(t[i])
  })
  const at=(T,out)=>{
    const x=Math.min(t[n-1],Math.max(t[0],T))
    let i=0,j=n-1
    while(j-i>1){const m=(i+j)>>1;if(t[m]<=x)i=m;else j=m}
    const h=t[i+1]-t[i],u=(x-t[i])/h,a=u*u*(3-2*u),b=u*(1-u)*(1-u)*h,c=u*u*(u-1)*h
    return out.set(...[0,1,2].map(k=>p[i][k]*(1-a)+p[i+1][k]*a+away[i][k]*b+into[i+1][k]*c))
  }
  // A body has mass: a blow turns it round within a tenth of a second.
  const q=new Vector3()
  return (T,out)=>{
    if(!torn.some(x=>Math.abs(x-T)<.12))return at(T,out)
    let x=0,y=0,z=0
    for(const [d,w] of [[-.05,.12],[-.025,.23],[0,.30],[.025,.23],[.05,.12]]){at(T+d,q);x+=q.x*w;y+=q.y*w;z+=q.z*w}
    return out.set(x,y,z)
  }
}
const birdWay=course(fire),dragonWay=course(storm)
// Where their ways cross they do not go through each other: one goes over the
// other, near enough for its claws. Each way is bent aside by half of what is
// missing, for as long as they are close. [about when, metres between both].
const CLOSE=[[hitB,11],[hitC,11.5],[pierces,12],[breaks,11.5],...[0,.6,1.2,1.8,2.4].map(x=>[five+x,11.2]),[locks-.1,10.5],...[0,1.6,3.2,4.8].map(x=>[again+x,12]),...Array.from({length:8},(_,k)=>[winds+1.6*k,12.5]),[last,11]]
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
