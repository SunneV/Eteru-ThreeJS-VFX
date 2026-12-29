import {Vector3} from 'three'
import {createDetonation} from '../../../core/matter/detonation.js'
import {createPressure} from '../../../core/matter/pressure.js'
import {beams} from './beams.js'
import {bursts} from './burst.js'
import {columns} from './columns.js'
import {cometList,featherList,missiles} from './feathers.js'
import {maelstrom} from './maelstrom.js'
import {sparks} from './sparks.js'
import {streaks} from './streaks.js'
import {BOLTS_AT,wards} from './wards.js'
import {FLIES,lakeOf,waterList} from './water.js'
import {BIRD_LIVES,DRAGON_LIVES,HITS,SHOTS,birdAt,clashAt,dragonAt,lifeAt,middle,pastAt,sweptAt} from './flights.js'
import {DUEL,PITCH,clears,eased,held,struck} from './score.js'

// Everything both strike each other with: every blow with its burst, its sparks
// and the air it presses out, feathers, needles, the flame, beam after beam and
// the two rivers that wind themselves into a whirl. What hits the lake throws
// it up.
const {bird,dragon,meetsA,sweeps,swept,flames,breaks,crash,widens,gears,bursts:goesOff,reborn,last}=DUEL,NEEDLES=widens-1.6
const X=new Vector3(1,0,0)
// The blows in their order, as the bursts, the sparks and the shells need them.
const blowList=()=>{
  const list=HITS.map(([t,k])=>{
    const at=middle(t,new Vector3()),way=birdAt(t-.01,new Vector3()).sub(birdAt(t-.06,new Vector3()))
    if(way.length()<.4)way.copy(dragonAt(t,new Vector3())).sub(at)
    return {t,k,at,way:way.normalize(),size:9.5*k,lasts:1.5*k,spray:9.5*k,power:1}
  })
  list.push({t:meetsA,k:.8,at:new Vector3(0,2.7,1.2),way:X.clone(),size:5.2,lasts:1.3,spray:6,power:.8},{t:goesOff,k:4,at:clashAt(goesOff,new Vector3()),way:new Vector3(.94,.10,-.32).normalize(),size:30,lasts:1.25,spray:17,power:1.5})
  Object.assign(list.find(b=>b.t===last),{size:24,lasts:1.1,spray:16,power:1.5})
  Object.assign(list.find(b=>b.t===crash),{size:0,spray:15})
  return list.sort((a,b)=>a.t-b.t)
}
export function castClash(group,{roll,uniforms,detail,phoenix,wyrm,mages,struckBy=[]}){
  const blows=blowList(),comets=cometList(roll),feathers=[...comets,...featherList(roll,detail.copies(120,28))],throwIt=[missiles(group,{uniforms,detail,list:feathers.filter(m=>m.big>1.5),round:true}),missiles(group,{uniforms,detail,list:feathers.filter(m=>m.big<=1.5)})]
  // They leave the hand that threw them.
  for(const m of comets)mages.palm(0,0,m.t,m.from)
  const strikes=feathers.filter(m=>m.to.y<.3).map(m=>({t:m.t+m.long,x:m.to.x,z:m.to.z}))
  const goOff=bursts(group,{uniforms,detail,hits:blows.filter(b=>b.size)}),fly=sparks(group,{roll,uniforms,detail,hits:blows.map(b=>({...b,size:b.spray}))}),line=streaks(group,{uniforms,detail}),shield=wards(group,{roll,uniforms,detail,mages})
  const lake=columns(group,{roll,uniforms,detail,list:waterList(roll,{strikes,bolts:struckBy})}),bends=lakeOf({strikes,bolts:struckBy}),shoot=beams(group,{uniforms,detail}),whirl=maelstrom(group,{uniforms,detail})
  // Both fall into the lake: one blow as two halves, what is right of its middle burns blue.
  const blow=createDetonation(group,{uniforms,detail,seed:roll.int(1,16),look:{low:11,high:8,lasts:3.4,cool:.44,char:.70,quiet:2.4,dark:'vec3(.0036,.0036,.0050)',pale:'vec3(.022,.024,.034)',extra:'float half1=smoothstep(-.10,.10,q.x+.16*(top-.5));lit=mix(lit,vec3(min(lit.r,lit.b),lit.g,max(lit.r,lit.b))*vec3(1.1,1.25,1.2),half1);'}})
  const look={pale:'vec3(.13,.13,.15)',tone:'mix(vec3(.55,.66,.85),vec3(1.,.94,.88),.5)',shine:1}
  const pressed=[...blows.map(b=>({t:b.t,at:b.at,size:b.t===goesOff?92:b.t===last?74:b.t===crash?58:24*b.k,power:Math.min(.9,.5+.2*b.k)})),{t:bird,at:new Vector3(-PITCH,5,-5),size:24,power:.9},{t:dragon,at:new Vector3(PITCH,5,-5),size:24,power:.9},{t:widens,at:clashAt(widens,new Vector3()),size:40,power:1.1},{t:gears,at:clashAt(gears,new Vector3()),size:56,power:1.2},{t:reborn+.05,at:birdAt(reborn+.12,new Vector3()),size:48,power:1.1}].sort((a,b)=>a.t-b.t)
  const shells=[0,1].map(k=>{const mine=pressed.filter((_,i)=>i%2===k),play=createPressure(group,{uniforms,detail,look,waves:mine.map(w=>({at:w.t,size:w.size,power:w.power,lasts:w.size>50?1.2:.75}))});return T=>play(T,(i,p)=>p.copy(mine[i].at))})
  const beak=new Vector3(),jaws=new Vector3(),goal=new Vector3(),place=new Vector3(),hand=new Vector3(),root=birdAt(reborn,new Vector3()).setY(-.5),sky=root.clone().setY(80)
  // Where a great blow stands: on the lake, on the lake, on the sea of clouds.
  const stands=[[crash,middle(crash,new Vector3()).setY(.05),27],[goesOff,new Vector3(clashAt(goesOff,place).x,.05,place.z),48],[last,new Vector3(0,88,-60),42]]
  const lives=(all,T)=>{const l=all[lifeAt(all,T)];return T>l.from&&T<l.to?1:0}
  // A needle first, then in one blow its whole width, gone at `to`.
  const bolt=(T,from,to,opens)=>({open:eased(opens-.015,opens+.05,T),power:eased(from-.01,from+.03,T)*(1-eased(to-.10,to,T)),age:Math.max(0,T-opens)})
  return {blows,
    tick(T,force){
      phoenix.beak(T,beak);wyrm.head(T,jaws)
      const list=[],touches=[],shot=(s,from,to,b,wide)=>{if(b.power>.01)list.push({s,from:from.clone(),to:to.clone(),...b,power:b.power*(.92+.08*Math.sin(T*61+s))*force,wide})}
      const reached=(from,to,u)=>goal.copy(from).lerp(to,held(u))
      // Where a shot stands in the lake, from the picture on which it gets there.
      const touch=(at,since,to,s,wide)=>{if(at.y<.6&&T>=since&&T<to)touches.push({x:at.x,z:at.z,high:4.6*wide,wide:1.5*wide,kind:s,since})}
      // The mages, hand against hand over the lake.
      if(T>meetsA-.8&&T<meetsA+.05)for(const s of [0,1]){mages.palm(s,0,T,hand).add(mages.palm(s,1,T,place)).multiplyScalar(.5);shot(s,hand,reached(hand,place.set(0,2.7,1.2),(T-meetsA+.8)/.12),bolt(T,meetsA-.8,meetsA+.04,meetsA-.4),.30)}
      // The needle that runs over the water, thin first and then as thick as a tree.
      BOLTS_AT.forEach(t=>{if(T>t-.05&&T<t+.22){mages.palm(1,0,T,hand);shot(1,hand,reached(hand,place.set(-PITCH+2.4,2.2+.6*Math.sin(t*9),.8*Math.cos(t*7)),(T-t+.05)/.05),bolt(T,t-.05,t+.22,t+.02),.12)}})
      if(T>sweeps&&T<swept)shot(1,jaws,reached(jaws,sweptAt(T,place),(T-sweeps)/.10),bolt(T,sweeps,swept,sweeps+1.6),.85)
      if(T>sweeps&&T<swept)touch(sweptAt(T,place),sweeps+.1,swept,1,1+.8*eased(sweeps+1.6,sweeps+1.7,T))
      for(const {s,from,to} of SHOTS)if(T>from-.02&&T<to){shot(s,s?jaws:beak,reached(s?jaws:beak,pastAt(s,T,place),(T-from)/FLIES),bolt(T,from,to,from+.13),1.15);touch(place,from+FLIES,to,s,1.9)}
      // Two needles feel for each other before the rivers open.
      clashAt(T,place)
      if(T>NEEDLES&&T<widens+.05)for(const s of [0,1])shot(s,s?jaws:beak,reached(s?jaws:beak,place,(T-NEEDLES)/.16),bolt(T,NEEDLES,widens+.05,widens),2)
      shoot(list)
      const wide=eased(widens-.01,widens+.04,T)*(1-eased(goesOff-.02,goesOff+.02,T)),flame=eased(flames+.25,flames+.45,T)*(1-eased(breaks-.42,breaks-.15,T))
      const size=T<NEEDLES+.16||T>goesOff?0:T<widens?1.6+.3*Math.sin(T*23):8+7*eased(widens,gears,T)+7*eased(gears,gears+.7,T)+3*eased(gears+.7,goesOff-.4,T)+5*struck(widens,.14,T)+4*struck(gears,.2,T)-24*eased(goesOff-.20,goesOff-.02,T)
      // Her flame opens like a fan and hunts after it.
      const pillar=eased(reborn-.62,reborn-.5,T)*(1-eased(reborn+1.2,reborn+2.1,T))
      if(pillar>.01)whirl({t:T,at:sky,size:0,cone:.18,a:{mouth:root,width:.35+5*eased(reborn-.03,reborn+.05,T)*(1-.5*eased(reborn+.6,reborn+2,T))+3*struck(reborn,.15,T)*(T>reborn?1:0),power:pillar,end:sky}})
      else if(flame>.01)whirl({t:T,at:dragonAt(T-.10,place).sub(beak).multiplyScalar(1.45).add(beak),size:0,cone:1.8,a:{mouth:beak,width:1.35*flame,power:flame,end:place}})
      else whirl({t:T,at:place,size:Math.max(0,size),flash:T>widens?struck(widens,.12,T)+struck(gears,.12,T)*(T>gears?1:0):0,a:{mouth:beak,width:(1.9+.7*eased(gears,gears+.5,T))*wide,power:wide},b:{mouth:jaws,width:(1.9+.7*eased(gears,gears+.5,T))*wide,power:wide}})
      goOff(T);fly(T);shield(T);lake(T,touches);for(const m of throwIt)m.tick(T)
      line(T,(s,t)=>lives(s?DRAGON_LIVES:BIRD_LIVES,T)*(t>(s?dragon:bird)+.1?1:0))
      const [when,ground,reach]=stands.findLast(s=>T>=s[0])??stands[0];blow(clears(T-when),ground,{reach})
      for(const s of shells)s(T)
      return bends(T,touches)
    },dispose(){for(const m of throwIt)m.dispose()}}
}
