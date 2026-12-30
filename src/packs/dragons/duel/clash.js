import {Vector3} from 'three'
import {createDetonation} from '../../../core/matter/detonation.js'
import {createPressure} from '../../../core/matter/pressure.js'
import {beams} from './beams.js'
import {bursts} from './burst.js'
import {columns} from './columns.js'
import {ballList,cometList,featherList,feudList,missiles} from './feathers.js'
import {maelstrom} from './maelstrom.js'
import {plunge} from './plunge.js'
import {sparks} from './sparks.js'
import {splashes} from './splash.js'
import {streaks} from './streaks.js'
import {BOLTS_AT,wards} from './wards.js'
import {FLIES,LEAVES,SINKS,crowns,lakeOf,waterList} from './water.js'
import {BIRD_LIVES,DRAGON_LIVES,HITS,MEETS,SHOTS,birdAt,clashAt,dragonAt,flameAt,goalOf,lifeAt,middle,sweptAt} from './flights.js'
import {DOORS,TOUCH,outOf} from './doors.js'
import {DUEL,FEUD,SKY,clears,eased,held,spoutOf,struck,metAt} from './score.js'

// Everything both strike each other with: every blow with its burst, its sparks
// and the air it presses out, feathers, needles, the flame, beam after beam and
// the two rivers that wind themselves into a whirl. What hits the lake throws
// it up.
const {bird,dragon,first,meetsA,sweeps,swept,flames,breaks,crash,widens,gears,bursts:goesOff,reborn,last}=DUEL,NEEDLES=widens-1.0
const X=new Vector3(1,0,0)
// Which side burns how, inside the cloud. The storm is white where it is hottest
// and blue only where it cools, and its own lightning runs through the folds.
const SPLIT=`
  float wound=atan(q.z+.02,q.x)*2.+length(q.xz)*5.-t*1.6,ways=uSort<.5?.30*sin(wound)+.22*(big-.5)+.10*(crumb-.5):uSort<1.5?l-.34-.30*wide1+.42*(fold-.5)+.16*(small-.5):q.x+.16*(top-.5),half1=smoothstep(-.10,.10,ways);
  vec3 cold=vec3(min(lit.r,lit.b),lit.g*.92,max(lit.r,lit.b));
  cold=mix(cold*vec3(1.05,1.15,.78),vec3(.86,.95,1.)*dot(cold,vec3(.34,.33,.33))*1.35,smoothstep(.35,2.2,cold.b));
  vec4 j1=grit(q*2.3+uBlow.z+floor(t*11.)*.37),j2=grit(q*7.1+(j1.yzw-.5)*.9);
  float thread=smoothstep(.013,.002,abs(.72*j1.x+.28*j2.x-.5))*smoothstep(.50,.16,abs(j2.y-.5)*2.+.35*fold)*smoothstep(.52,.62,j1.w);
  cold+=vec3(.62,.80,1.15)*thread*2.6*(1.-late)*exp(-t*2.8)*smoothstep(.04,.14,t);
  lit=mix(lit,cold,half1);
  // It is as wide as the valley: folds in its folds, black between them.
  if(uSort>1.5){
    vec4 f1=grit(q*9.7+uBlow.z-vec3(0.,t*.6,0.)),f2=grit(q*23.+(f1.yzw-.5)*1.3),f3=grit(q*52.+(f2.yzw-.5)*1.1);
    float heap1=min(1.,abs(2.*f1.x-1.)*1.8),heap2=min(1.,abs(2.*f2.x-1.)*1.8),fine1=.46*heap1+.34*heap2+.20*f3.x;
    lit*=mix(1.,.10+1.75*smoothstep(.10,.80,fine1),smoothstep(.03,.30,t)*.92);
    lit+=mix(vec3(1.5,.46,.075),vec3(.30,.72,1.7),half1)*smoothstep(.11,.0,abs(f2.y-.5)+.35*heap1)*exp(-t*1.1)*smoothstep(.05,.3,t)*1.2;
  }
  // Over the clouds its smoke is no rock: the fire in it shines through all of it.
  if(uSort>1.5)lit+=mix(vec3(.34,.105,.022),vec3(.022,.095,.31),half1)*(.30+.70*(1.-fold))*(.55+.45*(1.-small))*smoothstep(.10,.55,t)*exp(-t*.75);
`
// The blows in their order, as the bursts, the sparks and the shells need them.
const blowList=()=>{
  const list=HITS.map(([t,k])=>{
    const at=middle(t,new Vector3()),way=birdAt(t-.01,new Vector3()).sub(birdAt(t-.06,new Vector3()))
    if(way.length()<.4)way.copy(dragonAt(t,new Vector3())).sub(at)
    return {t,k,at,way:way.normalize(),size:9.5*k,lasts:.42+.24*k,spray:9.5*k,power:1}
  })
  list.push({t:meetsA,k:.8,at:new Vector3(0,2.7,1.2),way:X.clone(),size:5.2,lasts:.75,spray:6,power:.8},{t:first,k:3.1,at:MEETS.clone().setY(3),way:X.clone(),size:0,lasts:1,spray:24,power:1.2},{t:goesOff,k:4,at:clashAt(goesOff,new Vector3()),way:new Vector3(.94,.10,-.32).normalize(),size:30,lasts:1.25,spray:17,power:1.5})
  Object.assign(list.find(b=>b.t===last),{size:44,lasts:1.5,spray:44,power:1.6})
  Object.assign(list.find(b=>b.t===crash),{size:0,spray:15})
  return list.sort((a,b)=>a.t-b.t)
}
export function castClash(group,{roll,stones,uniforms,detail,phoenix,wyrm,mages,struckBy=[]}){
  const blows=blowList(),comets=[...cometList(roll),...feudList()],balls=ballList(),feathers=[...comets,...featherList(roll,detail.copies(120,28)),...balls],throwIt=[missiles(group,{uniforms,detail,list:feathers.filter(m=>m.big>1.5),round:true}),missiles(group,{uniforms,detail,list:feathers.filter(m=>m.big<=1.5)})]
  // A few of her feathers do not miss: where one ends on its wing, it goes off.
  let free=0
  for(const m of [...feathers].filter(m=>m.big<=1.5&&m.to.y>.3).sort((a,b)=>a.t+a.long-b.t-b.long)){
    const t=m.t+m.long;if(t<free)continue
    free=t+.36;blows.push({t,k:.35,at:m.to,way:m.to.clone().sub(m.over).normalize(),size:3.6,lasts:.42,spray:5,power:.7})
  }
  // Every ball of fire goes off where it strikes, on the lake or beside it.
  for(const m of balls)blows.push({t:m.t+m.long,k:.55,at:m.to.clone().setY(Math.max(1.2,m.to.y)),way:new Vector3(0,1,0),size:7.5,lasts:.62,spray:9,power:1})
  blows.sort((a,b)=>a.t-b.t)
  // They leave the hand that threw them.
  for(const m of comets)mages.palm(0,0,m.t,m.from)
  const strikes=feathers.filter(m=>m.to.y<.3).map(m=>({t:m.t+m.long,x:m.to.x,z:m.to.z}))
  const goOff=bursts(group,{uniforms,detail,hits:blows.filter(b=>b.size)}),fly=sparks(group,{roll,uniforms,detail,hits:blows.map(b=>({...b,size:b.spray}))}),line=streaks(group,{uniforms,detail}),shield=wards(group,{roll,uniforms,detail,mages})
  const lake=columns(group,{roll,uniforms,detail,list:waterList(roll,{strikes,bolts:struckBy,stones})}),bends=lakeOf({strikes,bolts:struckBy}),shoot=beams(group,{uniforms,detail}),tail=plunge(group,{roll,uniforms,detail}),crown=splashes(group,{roll,uniforms,detail,list:crowns()}),whirl=maelstrom(group,{uniforms,detail})
  // Both fall into the lake: one blow as two halves, what is right of its middle burns blue.
  // The three great ones are not the same picture: in the lake both powers are
  // wound into each other, out of the whirl the storm is thrown as a shell round
  // the fire, over the clouds each comes from its own side.
  const sort={value:0},blow=createDetonation(group,{uniforms:{...uniforms,uSort:sort},detail,seed:roll.int(1,16),look:{low:11,high:8,lasts:2.0,cool:.40,char:.80,quiet:5.5,head:'uniform float uSort;',
    form:'uSort<.5?vec3(.90,1.75,.85):uSort<1.5?vec3(.62,.70,1.9):vec3(1.32,.80,.55)',dark:'vec3(.0052,.0050,.0066)',pale:'vec3(.036,.034,.042)',extra:SPLIT}})
  const look={pale:'vec3(.13,.13,.15)',tone:'mix(vec3(.55,.66,.85),vec3(1.,.94,.88),.5)',shine:1}
  const pressed=[...blows.map(b=>({t:b.t,at:b.at,size:b.t===goesOff?92:b.t===last?250:b.t===crash?58:b.t===first?70:24*b.k,power:b.t===last?.35:Math.min(.9,.5+.2*b.k)})),{t:bird+.04,at:outOf(2,[0,0,1]),size:40,power:.24},{t:dragon+.04,at:outOf(3,[0,0,1]),size:40,power:.24},...[birdAt,dragonAt].map((at,s)=>({t:(s?dragon:bird)+SKY.brakes,at:at((s?dragon:bird)+SKY.brakes,new Vector3()),size:46,power:.42})),{t:widens,at:clashAt(widens,new Vector3()),size:40,power:1.1},{t:gears,at:clashAt(gears,new Vector3()),size:56,power:1.2},{t:reborn+.05,at:birdAt(reborn+.12,new Vector3()),size:48,power:1.1}].sort((a,b)=>a.t-b.t)
  const shells=[0,1].map(k=>{const mine=pressed.filter((_,i)=>i%2===k),play=createPressure(group,{uniforms,detail,look,waves:mine.map(w=>({at:w.t,size:w.size,power:w.power,lasts:w.size>200?1.8:w.size>50?1.2:.75}))});return T=>play(T,(i,p)=>p.copy(mine[i].at))})
  const beak=new Vector3(),jaws=new Vector3(),goal=new Vector3(),place=new Vector3(),hand=new Vector3(),root=birdAt(reborn,new Vector3()).setY(-.5),sky=root.clone().setY(80)
  // Where a great blow stands: on the lake, on the lake, on the sea of clouds.
  const stands=[[first,MEETS.clone(),23,0],[crash,middle(crash,new Vector3()).setY(.05),10.5,0],[goesOff,new Vector3(clashAt(goesOff,place).x,.05,place.z),48,1],[last,new Vector3(0,92,-60),124,2]]
  // What the wheels on the lake grind off each other goes up at the clouds: a thread
  // first and then a tower, fire and storm wound round each other.
  const foot=[-1,1].map(s=>TOUCH.clone().add(new Vector3(.7*s,.5,.5))),tops=[new Vector3(),new Vector3()],roof=new Vector3(0,92,DOORS[2].at.z-26)
  const pillarOf=T=>{
    const much=spoutOf(T),thick=(.4+1.5*eased(SKY.spouts+.14,SKY.spouts+.26,T)+.7*struck(SKY.spouts+.2,.3,T))*much,gets=held((T-SKY.spouts)/.12)
    tops.forEach((v,s)=>v.set(Math.cos(T*7.5+s*Math.PI)*3.4,0,Math.sin(T*7.5+s*Math.PI)*3.4).add(roof).sub(foot[s]).multiplyScalar(gets).add(foot[s]))
    return {t:T,at:roof,size:0,cone:.20,flash:.14*struck(SKY.spouts+.18,.16,T),a:{mouth:foot[0],width:thick,power:1,end:tops[0]},b:{mouth:foot[1],width:thick,power:1,end:tops[1]}}
  }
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
      BOLTS_AT.forEach((t,i)=>{if(T>t-.05&&T<t+.22){mages.palm(1,0,T,hand);metAt(0,i,goal);mages.stand(0,T,place);place.x+=.35;place.y+=1.28;place.addScaledVector(goal,2.62);shot(1,hand,reached(hand,place,(T-t+.05)/.05),bolt(T,t-.05,t+.22,t+.02),.12)}})
      for(const {t,s} of FEUD)if(s&&T>t-.10&&T<t+.26){mages.palm(1,0,T,hand);mages.stand(0,T,place);place.x+=2.9;place.y+=1.4;shot(1,hand,reached(hand,place,(T-t+.10)/.10),bolt(T,t-.10,t+.26,t),.26)}
      if(T>sweeps&&T<swept)shot(1,jaws,reached(jaws,sweptAt(T,place),(T-sweeps)/.10),bolt(T,sweeps,swept,sweeps+1.6),.85)
      if(T>sweeps&&T<swept)touch(sweptAt(T,place),sweeps+.1,swept,1,1+.8*eased(sweeps+1.6,sweeps+1.7,T))
      for(const q of SHOTS){const {s,from,to,goal:over}=q,opens=from+(over==='cuts'?.62:over?.42:.13);if(T>from-.02&&T<to){shot(s,s?jaws:beak,reached(s?jaws:beak,goalOf(q,T,place),(T-from)/FLIES),bolt(T,from,to,opens),over==='cuts'?1.3:1.15);touch(place,from+FLIES,to,s,over?1+.9*eased(opens,opens+.1,T):1.9)}}
      // Two needles feel for each other before the rivers open.
      clashAt(T,place)
      if(T>NEEDLES&&T<widens+.05)for(const s of [0,1])shot(s,s?jaws:beak,reached(s?jaws:beak,place,(T-NEEDLES)/.16),bolt(T,NEEDLES,widens+.05,widens),2)
      shoot(list)
      const wide=eased(widens-.01,widens+.04,T)*(1-eased(goesOff-.02,goesOff+.02,T)),flame=eased(flames+.25,flames+.45,T)*(1-eased(breaks-.42,breaks-.15,T))
      const size=T<NEEDLES+.16||T>goesOff?0:T<widens?1.6+.3*Math.sin(T*23):8+7*eased(widens,gears,T)+7*eased(gears,gears+.7,T)+3*eased(gears+.7,goesOff-.4,T)+5*struck(widens,.14,T)+4*struck(gears,.2,T)-24*eased(goesOff-.20,goesOff-.02,T)
      // Her flame opens like a fan and hunts after it.
      const pillar=eased(reborn-.62,reborn-.5,T)*(1-eased(reborn+.28,reborn+.95,T))
      if(T<bird)whirl(pillarOf(T));
      else if(pillar>.01)whirl({t:T,at:sky,size:0,cone:.18,a:{mouth:root,width:.35+5*eased(reborn-.03,reborn+.05,T)*(1-.5*eased(reborn+.6,reborn+2,T))+3*struck(reborn,.15,T)*(T>reborn?1:0),power:pillar,end:sky}})
      else if(flame>.01)whirl({t:T,at:flameAt(T,place).sub(beak).multiplyScalar(1.45).add(beak),size:0,cone:1.8,a:{mouth:beak,width:1.35*flame,power:flame,end:place}})
      else whirl({t:T,at:place,size:Math.max(0,size),flash:T>widens?struck(widens,.12,T)+struck(gears,.12,T)*(T>gears?1:0):0,a:{mouth:beak,width:(1.9+.7*eased(gears,gears+.5,T))*wide,power:wide},b:{mouth:jaws,width:(1.9+.7*eased(gears,gears+.5,T))*wide,power:wide}})
      goOff(T);fly(T);shield(T);lake(T,touches);tail(T);crown(T);for(const m of throwIt)m.tick(T)
      line(T,(s,t)=>lives(s?DRAGON_LIVES:BIRD_LIVES,T)*(t>(s?dragon:bird)+.02&&(t<crash||t>LEAVES[s]&&(s||t<SINKS||t>reborn+.55))?1:0))
      const [when,ground,reach,own]=stands.findLast(s=>T>=s[0])??stands[0];sort.value=own;blow(when===last?.78*(T-when)+2.2*Math.max(0,T-when-1.6)**1.5:clears(T-when)*(when===crash?1.9:when===first?1.7:1.45),ground,{reach})
      for(const s of shells)s(T)
      return bends(T,touches)
    },dispose(){for(const m of throwIt)m.dispose()}}
}
