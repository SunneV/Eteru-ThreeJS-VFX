import {Color,Group,Vector3,Vector4} from 'three'
import {cloudDeck} from '../../../core/matter/cloudDeck.js'
import {dustWave} from '../../../core/matter/dustWave.js'
import {valleyHaze} from '../../../core/matter/haze.js'
import {moonrays} from '../../../core/matter/moonrays.js'
import {stormBolts} from '../storm.js'
import {PILLAR,REBIRTH} from './course.js'
import {BITES,KICKS,SLAMS} from './fall.js'
import {HITS,MEETS,SHOTS,birdAt,clashAt,cutsAt,dragonAt,middle,sweptAt} from './flights.js'
import {lastPower} from './ember.js'
import {heartAt} from './heart.js'
import {FLASHES,openOf} from './gates.js'
import {BITING,grindAt} from './grind.js'
import {APART,DOORS,TOUCH,outOf} from './doors.js'
import {BAR,BEAT,DUEL,FEUD,FIELD,PITCH,RINGS,SIGNS,SKY,spoutOf,clears,dark,eased,held,signAt,struck,mix} from './score.js'
import {moon} from './moon.js'
import {tornado} from './tornado.js'
import {COMETS,ballList} from './feathers.js'
import {BOLTS_AT} from './wards.js'
import {LINES} from './water.js'

// The place the duel stands in: a deck of cloud high over the valley that both
// tear open and fly above, wet air over the lake, the spray every great blow
// drives over it, the tornado that comes down and turns with both powers, and
// all the lightning. One light speaks at a time: the strongest blow. `flash`
// holds its place and its power, `uTint` its colour.
const {take,meetsA,builds,meets,bird,dragon,slices,first,faces,cries,sweeps,swept,flames,breaks,storms,five,crash,widens,gears,bursts,reborn,drinks,again,winds,above,last,fades}=DUEL
const DECK=72,deck={low:[-330,58,-270],high:[330,110,360],floor:DECK,tops:17,second:true,full:.30,grain:.021,quiet:1.6,tone:'glow',dark:'vec3(.0055,.0062,.0095)',pale:'vec3(.054,.074,.122)',far:300}
const haze={tone:'glow',near:'vec3(.009,.011,.016)',away:'vec3(.026,.033,.046)',dense:.0075,shine:.0062,two:true,mid:[0,FIELD*.55],half:195}
const spray={dark:'vec3(.050,.066,.088)',pale:'vec3(.36,.45,.57)',shine:.12,ends:'vec3(.94,1.,1.06)',burn:.25,wet:true,fine:2.3,dense:.62,tall:.62,near:6}
const lasts=(age,quick=7,slow=2.1)=>age<0?0:held(age/.03)*(.72*Math.exp(-age*quick)+.28*Math.exp(-age*slow))
const WARM=new Color(1,.70,.46),EMBER=new Color(1,.44,.15),COLD=new Color(.56,.76,1),MANY=14,TORN=300,TEARS=1.4,HEART=7
// Where the pillar of the machine strikes the clouds: between the doors, behind them.
const ROOF=DOORS[2].at.z-26
export function weather(group,{roll,high,uniforms,detail,wyrm}){
  const lit={...uniforms,glow:uniforms.uTint,body:uniforms.uTint}
  // In the air a light shows its place: what burns and what strikes stay two.
  // Each keeps its colour: a sky that turns from blue to rust between two
  // pictures is no light, it is a mistake.
  const burns=new Vector4(0,6,0,0),strikes=new Vector4(0,60,0,0),burning=WARM.clone(),striking=COLD.clone()
  // Fire on a cloud is a deep orange: what is pale turns brown when it is dim.
  const tone1=EMBER.clone(),tone2=new Color(.40,.63,1),lamp=new Color(1,1,1),HOT=new Color(0xffa45c),ICE=new Color(0x9dc4ff)
  valleyHaze(group,{uniforms:{...lit,uFlash:{value:burns},glow:{value:burning},body:{value:burning},uOther:{value:strikes},uOtherTint:{value:striking}},look:haze})
  const {hole,seen}=cloudDeck(group,{uniforms:{...lit,uFlash:{value:burns},glow:{value:tone1},body:{value:tone1},uOther:{value:strikes},uOtherTint:{value:tone2}},detail,look:deck}),field=new Group(),near=new Vector4(),wave=dustWave(field,{roll,uniforms:{...lit,uFlash:{value:near}},detail,take,blows:[[meetsA,.3,8],[meets,.30,3],[SKY.spouts,.42,16],[bird+SKY.brakes-.04,.80,20],[first,.95,24],[bursts,1.1,28]],look:spray}),twister=tornado(group,{roll,uniforms,detail,at:PILLAR}),flyers=[new Vector4(),new Vector4()]
  // The spray stands where the last blow fell: at the mages, and then out on the lake.
  field.name='Spray';group.add(field)
  const sprays=T=>T<bird?0:T<bursts-1?FIELD+6:FIELD-12
  const rays=moonrays(group,{uniforms,detail,look:{mid:haze.mid,half:haze.half}}),ray=new Vector3()
  const ends=stormBolts(group,{roll,uniforms:{...uniforms,deep:uniforms.deep2,body:uniforms.body2,glow:uniforms.glow2},detail,many:MANY,girth:1.7}),list=[],struckAt=[]
  // An end that hangs on nothing is chosen once: a bolt flickers, it does not wander.
  const fixed=f=>{if(f.length)return f;const p=f();return ()=>p}
  const add=(t,at,power,bolts=[],warm=0,dice1=roll)=>list.push({t,at,power,warm,bolts:bolts.map(([a,b])=>({a:fixed(a),b:fixed(b),id:dice1.range(0,90)}))})
  const right=PITCH,up=(x,z)=>new Vector3(x,DECK+4,z),spot=(x,z,far)=>{const a=roll.range(0,6.2832);return new Vector3(x+Math.cos(a)*far,.05,z+Math.sin(a)*far)}
  const tip=(w,j)=>T=>wyrm.joint(w,j,T,new Vector3()),at=(f,t,dx=0,dy=0,dz=0)=>f(t,new Vector3()).add(new Vector3(dx,dy,dz))
  // Far away it glimmers in the deck all the time.
  for(let t=0;t<last-1;t+=roll.range(.9,1.9))add(t,new Vector3(roll.range(-150,150),roll.range(74,88),-roll.range(60,200)),roll.range(1.6,3))
  // The mages: strikes out of the sky and out of the claw on the ward, comets, lines.
  for(const t of BOLTS_AT)add(t,new Vector3(-right+3,3,0),2.6,[[()=>up(-right+roll.range(-4,10),-roll.range(10,24)),()=>new Vector3(-right+2.4,roll.range(1.8,3.8),roll.range(-1,1))],[()=>new Vector3(-right+2.6,roll.range(1.8,3.8),roll.range(-1,1)),()=>spot(-right+4,0,roll.range(1,3))]])
  for(const t of COMETS)add(t,new Vector3(right-3,3,0),3,[],1)
  for(const t of LINES){add(t+.35,new Vector3(4,3,1),1.9,[],0);add(t+.8,new Vector3(0,3.4,1.2),3.4,[],.5)}
  add(meetsA,new Vector3(0,3.4,1.2),6,Array.from({length:4},()=>[()=>new Vector3(0,2.7,1.2),()=>spot(3,1,roll.range(3,7))]),.5)
  // Every sign of the storm is written by a strike of its own.
  const place=uniforms.spiral??0
  for(let i=0;i<SIGNS;i++){const a=i*2.39996+place,far=2.55+.5*i,p=new Vector3(right+Math.cos(a)*far,.1,Math.sin(a)*far),{lit:on,locks:l}=signAt(i,1);add(on,p.clone().setY(2.5),1.5,[[()=>up(p.x+roll.range(-3,3),p.z-18),()=>p]]);add(l,new Vector3(right,3,-1),.8)}
  for(let i=0;i<SIGNS;i++){const {lit:on,locks:l}=signAt(i,0);add(on,new Vector3(-right,2,0),.7,[],1);add(l,new Vector3(-right,3,-1),.8,[],1)}
  // Each great ring stands: a strike runs into it.
  for(let k=1;k<4;k++){const t=builds+BEAT*2*(k-1)+1.35,r=RINGS[k].radius;add(t,new Vector3(right,r+1,-4),2.4,[[()=>up(right+roll.range(-8,8),-34),()=>new Vector3(right,r+1,k===3?-4.2:0)]]);add(t-.4,new Vector3(-right,r*.6,2),1.3+.4*k,[],1)}
  // Where the wheels touch every tooth that bites strikes a light.
  for(const t of BITING)add(t,new Vector3(0,1.6,-2.6),2.6*grindAt(t),[],.5)
  // In the gorge behind the right door it strikes from wall to wall, first in that on the lake.
  for(const [t,x,y,z] of FLASHES)if(t<bird-3.4||t>SKY.opens[1]&&t<dragon){const k=t<bird?1:3;add(t,outOf(k,[0,3,-16]),0,[[()=>outOf(k,[x,y+1.8,z+4.2]),()=>outOf(k,[-x*.5+roll.range(-4,4),2.8-y*.4,z-4.8])]])}
  // The pillar strikes the deck, and what runs down from there welds the stones together.
  const rim=(k,a,far=RINGS[3].radius)=>outOf(k,[Math.cos(a)*far,Math.sin(a)*far,.6]),roof=()=>new Vector3(high.range(-8,8),DECK-2,ROOF+high.range(-6,6))
  add(SKY.spouts,TOUCH.clone().setY(4),6,[],.5,high);add(SKY.spouts+.2,new Vector3(0,60,ROOF+8),8,[],.5,high)
  for(let i=0;i<9;i++){const s=i%2,a=(s?Math.PI:0)+(i%4<2?1:-1)*.36*(i+.6);add(SKY.spouts+.62+i*.115,rim(2+s,a),2.6,[[roof,()=>rim(2+s,a)]],1-s,high)}
  add(SKY.opens[0]+.05,outOf(2,[0,0,3]),6,[],1,high)
  add(bird-.01,outOf(2,[0,0,3]),9,[],1);add(bird+SKY.brakes-.10,at(birdAt,bird+SKY.brakes,0,-2,5),5.4,[],1,high)
  for(let i=0;i<4;i++)add(dragon-2-BEAT*2+i*BEAT,outOf(3,[0,0,4]),3.4,[[()=>up(APART+roll.range(-12,12),DOORS[3].at.z-roll.range(4,16)),()=>rim(3,roll.range(-9,9)*.35,roll.range(8,13))]])
  // While it shows itself for the first time the deck behind it is lit.
  for(let t=dragon+1.1,i=0;t<faces-.2;t+=.62,i++)add(t,at(dragonAt,t+.1,i%2?-7:7,9,-20),3.4,[],0)
  add(dragon-.01,outOf(3,[0,0,3]),9,[0,1].flatMap(w=>[7,9].map(j=>[tip(w,j),()=>outOf(3,[(w?1:-1)*roll.range(6,12),roll.range(1,12)-6,.5])])))
  // Its wings are thrown open: what they carry goes down into the lake.
  const p0=at(dragonAt,dragon+SKY.brakes)
  add(dragon+SKY.brakes-.10,p0.clone().add(new Vector3(0,2,6)),6.5,[0,1].flatMap(w=>[7,9].map(j=>[tip(w,j),()=>{const a=high.range(0,6.2832),far=high.range(5,16);return new Vector3(p0.x+(w?1:-1)*9+Math.cos(a)*far,.05,p0.z+Math.sin(a)*far)}])),0,high)
  add(cries,at(birdAt,cries,0,4,6),2.8,[],1)
  for(let i=0;i<6;i++){const w=i%2,t=cries+1.35+i*.2,p=at(dragonAt,t);add(t,p.clone().setY(56),3.4-.2*i,[[()=>up(p.x+(w?1:-1)*roll.range(4,18),p.z-16),tip(w,7+i%2)],[tip(w,8),()=>spot(p.x,p.z,roll.range(8,18))]])}
  // Both cuts through the lake, and where they meet.
  for(let t=slices+.1,i=0;t<first-.05;t+=.14,i++)add(t,at((T,q)=>cutsAt(i%2,T,q),t,0,3),3.0,[],i%2?0:1)
  add(first,MEETS.clone().setY(7),17,Array.from({length:6},(_,i)=>[()=>MEETS.clone().setY(9),()=>{const a=i*1.05+high.range(-.4,.4),far=high.range(16,34);return new Vector3(MEETS.x+Math.cos(a)*far,.05,MEETS.z+Math.sin(a)*far)}]),.5,high)
  for(const m of ballList())add(m.t+m.long,m.to.clone().setY(4),4.6,[],1)
  // Far behind them two go on with their own war.
  for(const {t,s} of FEUD)add(t,new Vector3(s?-right+3:right-3,3.4,1),2.3,s?[[()=>new Vector3(right-1,4,.8),()=>new Vector3(-right+2.9,high.range(2,4),high.range(-1,1))]]:[],s?0:1,high)
  // Every blow: what its wings hold jumps out of them.
  for(const [t,k] of HITS)add(t,middle(t,new Vector3()),6.4*k,k<.7?[]:[0,1].map(w=>[tip(w,7+w),()=>middle(t,new Vector3()).add(new Vector3(roll.range(-16,16),-roll.range(6,20),roll.range(-12,12)))]),.5)
  // In the fall current runs from its wings through her, and the storm strikes
  // down past both into the lake that comes nearer.
  for(let t=BITES+.02,i=0;t<KICKS-.05;t+=.2,i++){const w=i%2;add(t,at(birdAt,t),i%3?1.6:3.4,[[tip(w,7+i%3),()=>at(birdAt,t,roll.range(-2,2),roll.range(-2,3),roll.range(-2,2))]])}
  for(let t=SLAMS+.45,i=0;t<crash-.1;t+=BEAT/2,i++){const p=at(middle,t),a=roll.range(0,6.2832),far=roll.range(9,24),q=spot(p.x,p.z,far);add(t,p.clone().setY(p.y+14),i%3?1.8:4.4,[[()=>up(p.x+roll.range(-9,9),p.z-roll.range(4,14)),i%2?tip(i%4>1?1:0,8):()=>q],...(i%2?[[tip(i%4>1?0:1,9),()=>q]]:[])]);struckAt.push({t:t+.03,x:q.x,z:q.z})}
  for(let t=sweeps+.2;t<swept;t+=.5)add(t,at(sweptAt,t,0,3),2.6)
  for(let t=flames+.4;t<breaks-.3;t+=.35)add(t,at(birdAt,t,0,2,0).lerp(at(dragonAt,t),.4),3.2,[],1)
  // The storm comes down out of the clouds after her: a volley on every half beat.
  for(let t=storms-.35,i=0;t<five-.25;t+=BEAT/2,i++){
    const p=at(birdAt,t+.02),near=i%4===3?0:roll.range(4,9),a=roll.range(0,6.2832),x=p.x+Math.cos(a)*near,z=p.z+Math.sin(a)*near,down=new Vector3(x+roll.range(-3,3),.05,z+roll.range(-3,3)),q=spot(p.x*.5,p.z,roll.range(14,46)),through=new Vector3(x,p.y+(near?0:1),z)
    add(t,p.clone().add(new Vector3(0,9,-6)),i%4===3?6.5:1.5,[[()=>up(x+roll.range(-9,9),z-roll.range(4,16)),()=>through],[()=>through,()=>down],[()=>up(q.x+roll.range(-9,9),q.z-9),()=>q]])
    struckAt.push({t,x:down.x,z:down.z},{t:t+.03,x:q.x,z:q.z})
  }
  for(const {s,from} of SHOTS)add(from+.13,at(s?dragonAt:birdAt,from+.13),4.6,[],s?0:1)
  add(widens,at(clashAt,widens),10,[],.5);add(gears,at(clashAt,gears),12,[],.5)
  for(let t=widens+BEAT;t<bursts-.1;t+=t<gears?BEAT*2:BEAT){const p=at(clashAt,t),q=spot(p.x,p.z,roll.range(6,30));add(t,p,2.2,[[()=>p,()=>q],[()=>up(p.x+roll.range(-26,26),p.z-roll.range(5,30)),()=>p.clone().add(new Vector3(roll.range(-6,6),7,0))]],.5);if(t>gears)struckAt.push({t,x:q.x,z:q.z})}
  add(bursts,at(clashAt,bursts),18,Array.from({length:6},(_,i)=>[()=>at(clashAt,bursts),()=>spot(0,FIELD-12,18+i*7)]),.5)
  add(reborn-.08,at(birdAt,reborn+.1),9,[],1);add(reborn+1.2,at(birdAt,reborn+1.2,0,6,-6),4,[],1)
  // It drinks the storm: strike after strike goes into its wings, and every
  // fourth lights the sky. If all did, the picture would only flicker.
  for(let t=drinks-.2,i=0;t<again-.5;t+=BEAT/2,i++){const p=at(dragonAt,t),w=i%2;add(t,p.clone().add(new Vector3(0,10,-10)),i%4===1?2.4+.38*i:.9,[[()=>up(p.x+(w?1:-1)*roll.range(3,20),p.z-roll.range(2,18)),tip(w,7+i%3)],...(i%2?[[()=>up(p.x+roll.range(-14,14),p.z-12),tip(1-w,8)]]:[])])}
  // Inside the pillar.
  for(let t=winds+.8;t<above;t+=BAR/2)add(t,new Vector3(PILLAR[0],28+40*(t-winds)/(above-winds),PILLAR[1]),3.4,[[()=>new Vector3(PILLAR[0]+roll.range(-9,9),66,PILLAR[1]+8),()=>new Vector3(PILLAR[0]+roll.range(-9,9),roll.range(10,40),PILLAR[1]+10)]],roll.next()<.4?1:0)
  for(let t=above+.4;t<last-.2;t+=roll.range(.28,.6))add(t,new Vector3(roll.range(-90,90),84,-50+roll.range(-50,50)),roll.range(2.4,4.4),[],roll.next()<.4?1:0)
  list.sort((a,b)=>a.t-b.t)
  const shine=moon(group,{uniforms}),flash=uniforms.uFlash.value,tint=uniforms.uTint.value,b=new Vector3(),d=new Vector3(),stay=[]
  // Where the light of one kind stands: with the strongest, and it slides over to
  // the next instead of hanging between both in the empty air.
  const hot:Partial<Record<'x'|'y'|'z'|'sum'|'top',number>>={},cool:Partial<Record<'x'|'y'|'z'|'sum'|'top',number>>={},clear=(g,y)=>{g.x=g.z=0;g.y=y*1e-6;g.sum=1e-6;g.top=1e-4}
  const put=(g,p,w)=>{if(w<=0)return;const q=w**4;g.x+=q*p.x;g.y+=q*p.y;g.z+=q*p.z;g.sum+=q;g.top=Math.max(g.top,w)}
  const show=(g,out)=>out.set(g.x/g.sum,g.y/g.sum,g.z/g.sum,g.top)
  return {struckAt,tick(T){
    // What burns all the time: the bird, the whirl, the mouths.
    let hues=.12,all=.3
    clear(hot,6);clear(cool,60)
    // What is half fire and half storm shines in both. The colour of the one lamp
    // follows slowly, over a fifth of a second.
    const lay=(p,w,hue,slow=w)=>{put(hot,p,w*Math.min(1,hue*1.24));put(cool,p,w*Math.min(1,(1-hue)*1.24));if(slow>0){hues+=slow*hue;all+=slow}}
    const alive=eased(bird,bird+.2,T)*eased(-7,0,birdAt(T,b).y)
    if(T<last)lay(b,alive*1.6,1)
    // What shines out of the doors.
    for(const s of [0,1]){const w=openOf(s,T)*(T<faces?1:.5);if(w>0)lay(d.set(s?PITCH:-PITCH,5,-2),(s?1.7:2.1)*w,1-s)}
    for(const s of [0,1]){const w=openOf(2+s,T);if(w>0)lay(outOf(2+s,[0,3,6],d),(s?3.4:3.6)*w,1-s)}
    if(T>SKY.spouts&&T<SKY.spent)lay(d.set(0,56,ROOF+12),5.5*spoutOf(T),.5)
    if(T>widens-1.5&&T<bursts)lay(clashAt(T,d),1+5*eased(widens-.02,widens+.05,T)+2*eased(gears,gears+.1,T)+1.2*Math.sin(T*51)*eased(widens,widens+.1,T),.5)
    if(T>=bursts)lay(clashAt(bursts,d),9*struck(bursts,.6,T),.5);if(T>=last)lay(middle(last,d),30*struck(last,.5,T),.5)
    if(T>=crash)lay(d.set(0,8,FIELD),8*struck(crash,.5,T),.5);if(T>fades-.7)lay(d.set(0,1.5,2.4),.15*lastPower(T),1)
    // The lake glows where she will come out of it.
    if(T>reborn-1.1&&T<reborn)lay(d.set(REBIRTH[0],2.2,REBIRTH[1]),3.4*eased(reborn-1.1,reborn,T)**2,1)
    stay.length=0
    const out=dark(T)
    for(const e of list){
      const age=T-e.t
      if(age<-.001)break
      if(age>1.2)continue
      const left=e.power*(1-.97*out)
      lay(e.at,left*lasts(age),e.warm,left*eased(0,.2,age)*Math.exp(-age*2.2)*(1-age/1.2))
      if(age<.45&&out<.5)for(const q of e.bolts)stay.push([age,q])
    }
    const warm=.5+(hues/all-.5)*.72
    // The last blow runs outward: its fire along one half of the torn deck, the
    // storm along the other.
    if(T>=last){const far=TORN*.44*(1-Math.exp(-(T-last)*TEARS)),w=96*struck(last,.85,T);put(hot,d.set(-14-far,88,-46),w);put(cool,d.set(14+far,88,-46),w)}
    show(hot,burns)
    // Both kinds together are the one light on all that is no air.
    hot.x+=cool.x;hot.y+=cool.y;hot.z+=cool.z;hot.sum+=cool.sum;hot.top=Math.max(hot.top,cool.top)
    show(hot,flash)
    // The heart of the storm lights the cloud alone: on the lake it would be a lamp.
    put(cool,d,HEART*heartAt(T,d));show(cool,strikes)
    tint.copy(COLD).lerp(WARM,warm);lamp.copy(ICE).lerp(HOT,warm)
    stay.sort((p,q)=>p[0]-q[0])
    for(let i=0;i<MANY;i++){
      const from=ends.uFrom.value[i],to=ends.uTo.value[i],q=stay[i]
      if(!q){from.set(0,0,0,-1);to.set(0,0,0,0);continue}
      const p=q[1].a(T),r=q[1].b(T)
      from.set(p.x,p.y,p.z,q[0]);to.set(r.x,r.y,r.z,q[1].id)
    }
    // What goes off under the deck tears it open, and both fly through it.
    const opens=(t,far,quick)=>far*(1-Math.exp(-Math.max(0,T-t)*quick))
    if(T>=last)hole.splice(0,4,0,92,-60,opens(last,TORN,TEARS));else if(T>=above-.2)hole.splice(0,4,0,84,FIELD-38,opens(above-.2,34,3)*(1-eased(above+2,last-1.6,T)))
    else hole.splice(0,4,0,78,FIELD-14,T<bursts?0:opens(bursts+.1,58,1.6)*(1-eased(winds-4,winds,T)))
    seen.splice(0,4,(birdAt(T,b).x+dragonAt(T,d).x)/2,(b.y+d.y)/2,(b.z+d.z)/2,T>bird&&T<last?.8:0)
    // In the pillar the lens is so near that cloud before her would lie on her body
    // and not on her wings: there it opens as far as she is.
    {const up1=eased(winds+.4,winds+1,T)*(1-eased(above+.2,above+.8,T));if(up1>0){seen[0]=mix(seen[0],b.x,up1);seen[1]=mix(seen[1],b.y,up1);seen[2]=mix(seen[2],b.z,up1);seen[3]=mix(seen[3],1.05,up1)}}
    shine(T>above-.3,T>last+1)
    // Under the deck the moon is only seen by its rays. When the sky is torn open
    // they come from where it stands, and little by little.
    if(T>last+.9)rays(.62*eased(last+1.1,last+2.8,T),ray.set(.01,.156,-1));else rays(T>above-.2?0:.78*(1-.5*dark(T)),ray.set(.10,.78,-.70))
    const second=T>bursts+2.4
    flyers[0].set(b.x,b.y,b.z,T>bird&&T<last?11:0);flyers[1].set(d.x,d.y,d.z,T>dragon&&T<last?11:0)
    twister({down:second?eased(winds-3.2,winds-.4,T):eased(storms-.6,storms+2.4,T),burns:.8+.2*eased(widens,gears,T),torn:second?eased(above+.8,above+1.8,T):eased(bursts+.05,bursts+1.5,T),near:flyers})
    field.position.z=sprays(T);near.set(flash.x,flash.y,flash.z-field.position.z,flash.w)
    wave(T>bursts?bursts+clears(T-bursts):T>crash?Math.min(bursts-.01,crash+clears(T-crash)):T>first?Math.min(crash-.01,first+clears(T-first)):T)
    return {flash,warm,one:flash,hue:lamp}
  }}
}

