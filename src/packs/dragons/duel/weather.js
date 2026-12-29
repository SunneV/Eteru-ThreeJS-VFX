import {Vector3} from 'three'
import {cloudDeck} from '../../../core/matter/cloudDeck.js'
import {dustWave} from '../../../core/matter/dustWave.js'
import {valleyHaze} from '../../../core/matter/haze.js'
import {BOLTS,stormBolts} from '../storm.js'
import {birdAt,clashAt,dragonAt,DRAGON_FROM} from './flights.js'
import {lastPower} from './ember.js'
import {BEAT,DUEL,PITCH,RINGS,SIGNS,clears,dark,eased,held,signAt,struck} from './score.js'

// The place the duel stands in: a deck of cloud that both light from below and
// tear open, wet air over the lake, the wall of spray that every great blow
// drives over it, and all the lightning. One light speaks at a time: the
// strongest blow. `flash` holds its place and its power.
const {take,builds,meets,hushes,bird,dragon,stops,cries,passes,misses,above,falls,locks,parts,draws,spits,widens,bursts,climbs,folds,blacks,hits,fades}=DUEL
const deck={low:[-112,25,-122],high:[112,68,28],floor:36,tone:'mix(vec3(1.,.72,.50),vec3(.56,.76,1.),smoothstep(-9.,9.,uFlash.x))',dark:'vec3(.0055,.0062,.0095)',pale:'vec3(.046,.054,.080)',far:150}
const haze={tone:'mix(vec3(1.,.70,.46),vec3(.56,.74,1.),smoothstep(-9.,9.,uFlash.x))',near:'vec3(.009,.011,.016)',away:'vec3(.026,.033,.046)',dense:.0085,shine:.0105}
const spray={tone:'mix(vec3(1.,.74,.52),vec3(.60,.80,1.),smoothstep(-9.,9.,uFlash.x))',dark:'vec3(.0180,.0230,.0310)',pale:'vec3(.110,.136,.170)',shine:.085,ends:'vec3(.94,1.,1.06)',burn:1.4,wet:true,fine:1.5,dense:1.1,tall:.9}
const lasts=(age,quick=7,slow=2.1)=>age<0?0:held(age/.03)*(.72*Math.exp(-age*quick)+.28*Math.exp(-age*slow))
export function weather(group,{roll,uniforms,detail,wyrm}){
  valleyHaze(group,{uniforms,look:haze})
  const {hole,seen}=cloudDeck(group,{uniforms,detail,look:deck}),wave=dustWave(group,{roll,uniforms,detail,take,blows:[[meets,.35,9],[bird,.8,15],[dragon,.7,14],[passes,.55,17],[parts,.8,15],[bursts,1.15,24],[hits,1.3,25]],look:spray})
  const ends=stormBolts(group,{roll,uniforms:{...uniforms,deep:uniforms.deep2,body:uniforms.body2,glow:uniforms.glow2},detail}),list=[]
  // An end that hangs on nothing is chosen once: a bolt flickers, it does not wander.
  const fixed=f=>{if(f.length)return f;const p=f();return ()=>p}
  const add=(t,at,power,bolts=[],warm=0)=>list.push({t,at,power,warm,bolts:bolts.map(([a,b])=>({a:fixed(a),b:fixed(b),id:roll.range(0,90)}))})
  const right=PITCH,up=(x,z)=>new Vector3(x,48,z),spot=(w,far)=>{const a=roll.range(0,6.2832);return new Vector3(right*w+Math.cos(a)*far,.05,Math.sin(a)*far)}
  const tip=(w,j)=>T=>wyrm.flight.joint(w,j,T-DRAGON_FROM,new Vector3())
  // Every sign of the storm is written by a strike of its own.
  const place=uniforms.spiral??0
  for(let i=0;i<SIGNS;i++){const a=i*2.39996+place,far=2.55+.5*i,p=new Vector3(right+Math.cos(a)*far,.1,Math.sin(a)*far),{lit,locks:l}=signAt(i,1);add(lit,p.clone().setY(2.5),2.1,[[()=>up(p.x+roll.range(-2,2),p.z-14),()=>p]]);add(l,new Vector3(right,3,-1),.8,[],0)}
  for(let i=0;i<SIGNS;i++){const {lit,locks:l}=signAt(i,0);add(lit,new Vector3(-right,2,0),.7,[],1);add(l,new Vector3(-right,3,-1),.8,[],1)}
  // Each great ring stands: a strike runs into it.
  for(let k=1;k<4;k++){const t=builds+BEAT*2*(k-1)+1.35,r=RINGS[k].radius;add(t,new Vector3(right,r+1,-4),2.4,[[()=>up(right+roll.range(-8,8),-30),()=>new Vector3(right,r+1,k===3?-4.2:0)]]);add(t-.4,new Vector3(-right,r*.6,2),1.3+.4*k,[],1)}
  // Where the wheels touch they strike sparks at each other, on every half beat.
  for(let t=meets;t<hushes-.05;t+=BEAT/2)add(t,new Vector3(0,1.6,-3),1.2+1.6*eased(meets,hushes,t),[[()=>new Vector3(roll.range(1,5),roll.range(3,9),-4),()=>new Vector3(0,.8,-4.2)]],.5)
  add(bird-.01,new Vector3(-right,5,-1),6,[],1)
  for(let i=0;i<4;i++)add(bird+.15+i*BEAT,new Vector3(right,6,-10),2,[[()=>up(right+roll.range(-14,14),-26),()=>new Vector3(right+roll.range(-9,9),roll.range(8,13),-4.4)]])
  add(dragon-.01,new Vector3(right,6,-2),6.5,[0,1].flatMap(w=>[7,9].map(j=>[tip(w,j),()=>new Vector3(right+(w?1:-1)*roll.range(6,12),roll.range(1,12),-4.4)])))
  add(stops,new Vector3(0,20,2),5,[0,1].map(w=>[tip(w,7),()=>spot(1,roll.range(4,10))]),.5)
  for(let i=0;i<4;i++){const w=i%2;add(cries+.05+i*.24,new Vector3(right+4,30,-10),3-.2*i,[[()=>up(right+(w?1:-1)*roll.range(4,16),-16),tip(w,7+i%2)],[tip(w,8),()=>spot(1,roll.range(6,14))]])}
  add(cries,new Vector3(-right,24,4),2.6,[],1)
  add(passes,new Vector3(0,5,0),7,[0,1].flatMap(w=>[7,8].map(j=>[tip(w,j),()=>new Vector3(roll.range(-9,9),.05,roll.range(-4,9))])),.5)
  for(const t of [misses,misses+.35])add(t,new Vector3(24,28,-44),2.6)
  add(above,new Vector3(0,37,-5),3.2,[],1);add(locks,new Vector3(0,20,-3),4.2,[0,1].map(w=>[tip(w,9),()=>new Vector3(roll.range(-8,8),40,-14)]),.5)
  add(parts,new Vector3(0,5,0),4.6,[0,1].map(w=>[tip(w,7),()=>new Vector3(roll.range(-6,12),.05,roll.range(-6,8))]),.5)
  for(let i=0;i<4;i++){const w=i%2;add(draws+.15+i*BEAT,new Vector3(right+3,32,-10),2.2+.3*i,[[()=>up(right+(w?1:-1)*roll.range(4,14),-18),tip(w,7+i%3)]])}
  add(widens,new Vector3(0,16,3),9,[],.5)
  for(let t=widens+BEAT;t<bursts-.1;t+=BEAT)add(t,new Vector3(0,16,3),1.6,[[()=>clashAt(t,new Vector3()).add(new Vector3(1.5,-1,0)),()=>new Vector3(roll.range(1,13),.05,roll.range(-7,9))]],.5)
  add(bursts,new Vector3(0,12,3),12,[],.5)
  for(let t=climbs;t<folds;t+=BEAT){const w=Math.round(t*5)%2;add(t,dragonAt(t+.1,new Vector3()).setZ(-16),2.4,[[tip(w,7),()=>dragonAt(t,new Vector3()).add(new Vector3(roll.range(-8,8),-roll.range(8,14),-6))]])}
  add(hits,new Vector3(0,16,3),14,[],.5)
  list.sort((a,b)=>a.t-b.t)
  // They fall towards each other in the light of the storm.
  for(const t of [falls+.04,falls+.40])add(t,new Vector3(3,26,9),3.6,[0,1].map(w=>[()=>up(right*(w?.9:-.2)+roll.range(-4,4),-18),tip(w,7+w)]),.3)
  const flash=uniforms.uFlash.value,b=new Vector3(),d=new Vector3()
  return T=>{
    // What burns all the time: the bird, the ball, the mouths.
    let x=0,y=6,z=0,power=.0001
    const lay=(p,w)=>{if(w<=0)return;x=(x*power+p.x*w)/(power+w);y=(y*power+p.y*w)/(power+w);z=(z*power+p.z*w)/(power+w);power=Math.max(power,w)}
    const alive=eased(bird,bird+.2,T)*(1-eased(blacks-.1,blacks+.1,T)*(T<hits?.85:1))
    if(T<hits)lay(birdAt(T,b),alive*1.5)
    if(T>spits&&T<bursts)lay(clashAt(T,d),1+5*eased(widens-.02,widens+.05,T)+1.2*Math.sin(T*51)*eased(widens,widens+.1,T))
    if(T>=bursts)lay(d.set(0,10,2),7*struck(bursts,.5,T));if(T>=hits){lay(d.set(0,10,2),9*struck(hits,.6,T));lay(d.set(0,2.6,2.6),.15*lastPower(T))}
    const live=[]
    let best=null,most=0
    const out=dark(T)
    for(const e of list){
      const age=T-e.t
      if(age<-.001||age>1.2)continue
      const p=e.power*lasts(age)*(1-.97*out)
      if(p>most){most=p;best=e}
      if(age<.45&&out<.5)e.bolts.forEach(q=>live.push([age,q]))
    }
    if(best&&most>power*.6)lay(best.at,most)
    flash.set(x,y,z,power)
    live.sort((p,q)=>p[0]-q[0])
    for(let i=0;i<BOLTS;i++){
      const from=ends.uFrom.value[i],to=ends.uTo.value[i],q=live[i]
      if(!q){from.set(0,0,0,-1);to.set(0,0,0,0);continue}
      const p=q[1].a(T),r=q[1].b(T)
      from.set(p.x,p.y,p.z,q[0]);to.set(r.x,r.y,r.z,q[1].id)
    }
    // Both shoot through the deck when they climb and leave a hole in it.
    const high=T-climbs-.7,torn=high>0?26*(1-Math.exp(-high*2))*(1-.4*eased(fades,take,T)):0,shock=T>bursts?16*(1-Math.exp(-(T-bursts)*2.4))*(T<climbs+.7?1:0):0
    hole.splice(0,4,0,44,-4,Math.max(torn,shock))
    seen.splice(0,4,(birdAt(T,b).x+dragonAt(T,d).x)/2,(b.y+d.y)/2,(b.z+d.z)/2,T>bird&&T<hits?.8:0)
    wave(T>hits?hits+clears(T-hits):T>bursts?Math.min(hits-.01,bursts+clears(T-bursts)):T)
    return flash
  }
}
