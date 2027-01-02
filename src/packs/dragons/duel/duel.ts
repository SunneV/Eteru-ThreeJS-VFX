import {Color,Group,Vector3,Vector4} from 'three'
import {accentOf,dice} from '../../../core/formKit/index.js'
import {castClash} from './clash.js'
import {duelBird,duelDragon} from './creatures.js'
import {HITS,MEETS,clashAt,dragonAt,middle} from './flights.js'
import {lastLight} from './ember.js'
import {castGates,openOf} from './gates.js'
import {grinding} from './grind.js'
import {whirlUniforms} from './hidden.js'
import {lances} from './lance.js'
import {nova} from './nova.js'
import {duelists} from './mages.js'
import {castRings,powerOf} from './rings.js'
import {DOORS} from './doors.js'
import {DUEL,PITCH,SKY,dark,eased,held,planOf,spoutOf,stillAt,storyAt,struck} from './score.js'
import {shotAt} from './shots.js'
import {glowsOf} from './water.js'
import {REBIRTH} from './course.js'
import {weather} from './weather.js'

const {take,meetsA,bird,dragon,first,cries,sweeps,flames,five,crash,widens,gears,bursts,reborn,above,last,fades,one}=DUEL
// The storm has colours of its own beside those of the fire.
const STORM=['#0a3a9c','#2f9dff','#dcf4ff'],place=new Vector3()
const GREAT=[[first,1.0],[crash,1.1],[bursts,1.2],[last,1.8]],blows=[...HITS.filter(([t])=>!GREAT.some(g=>g[0]===t)).map(([t,k])=>[t,.42*k]),[meetsA,.35],[bird,.6],[SKY.spouts,.28],[bird+SKY.brakes,.50],[widens,.7],[gears,.7],[reborn,.6],...GREAT]
// The heavy ones of the last exchange draw the light in before they land.
const HEAVY=HITS.filter(([t,k])=>t>reborn&&t<last&&k>1.4).map(h=>h[0])
// What the picture does: it holds its breath before a blow and is blinded by it.
function pictureOf(T){
  const lull=(from,to,much)=>much*eased(from,to,T)*(1-eased(to,to+.06,T)),blind=(from,much)=>{const b=T-from;return b<0||b>1.4?1:1+much*(.8*Math.exp(-((b/.045)**2))-.34*eased(.05,.2,b)*(1-eased(.3,1.1,b)))}
  const now=blows.filter(([t])=>T>=t&&T<t+1.4),boom=now.reduce((n,[t,k])=>Math.max(n,Math.min(1,k*1.4)*struck(t,.24,T)),0)
  return {exposureBoost:now.reduce((n,[t,k])=>n*blind(t,k),1),bloomSpike:now.reduce((n,[t,k])=>n+.34*k*Math.exp(-(((T-t-.02)/.09)**2)),0),
    // The light goes out of the picture while a great blow is drawn in.
    hush:Math.max(.80*dark(T),lull(first-.8,first-.03,.52),lull(sweeps-.7,sweeps-.02,.45),lull(flames-.5,flames+.3,.4),lull(five-.7,five-.1,.4),lull(crash-.9,crash-.06,.55),lull(widens-1.5,widens-.03,.62),lull(gears-.5,gears-.03,.45),lull(bursts-.5,bursts-.02,.72),.80*eased(bursts+1.6,bursts+2.6,T)*(1-eased(reborn-.12,reborn,T)),lull(last-1.2,last-.02,.60),...HEAVY.map(t=>lull(t-.42,t-.03,.42)),.55*eased(last+1.9,one+.3,T)),
    blur:.9*boom,contact:middle(T,place).toArray()}
}
// The beat in which the world stands still is drawn with a brush: white on black,
// black on white, and white once more, before the light tears the paper.
const inked=u=>u<0?{}:{impactInk:1,inkFlip:u>=.25&&u<.55?1:0,blur:.9,hush:0,exposureBoost:1,bloomSpike:0,whiteout:eased(.93,1,u)}
// It is black: where no blow lights it, the sky behind it does, as an edge.
const rim=new Vector4(),far1=new Vector3()
const rimmed=(T,lamp)=>{
  dragonAt(T,far1);const near=lamp.w/(1+far1.distanceToSquared(place.set(lamp.x,lamp.y,lamp.z))/420),own=held(1-near/1.1)
  return rim.set(lamp.x+(far1.x-7-lamp.x)*own,lamp.y+(far1.y+15-lamp.y)*own,lamp.z+(far1.z-15-lamp.z)*own,lamp.w+(3.4-lamp.w)*own)
}
export function renderDuel(root,recipe){
  const plan=planOf(recipe.seed??recipe.id),group=new Group(),a=accentOf(root,recipe,plan,{spots:[[0,0,0]]}),{detail}=a,{roll}=plan
  group.name='Duel of the summons';root.add(group)
  const [deep2,body2,glow2]=(recipe.stormColors??STORM).map(c=>({value:new Color(c)}))
  const mouths=DOORS.map(d=>new Vector4(...d.at.toArray(),0)),flash=new Vector4(0,8,0,0),life={value:0}
  const uniforms={...a.uniforms,life,deep2,body2,glow2,uT:{value:0},uMouth:{value:mouths},uFlash:{value:flash},uTint:{value:new Color(1,1,1)}}
  Object.assign(uniforms,whirlUniforms(uniforms.uT))
  const cold={...uniforms,deep:deep2,body:body2,glow:glow2}
  const rings=castRings(group,{roll,plan,uniforms,detail}),mages=duelists(group,{uniforms,detail,signs:rings.signs}),gates=castGates(group,{roll,plan,uniforms,detail}),grinds=grinding(group,{roll,plan,uniforms,detail,open:gates.open})
  const phoenix=duelBird(group,{plan,uniforms,detail}),wyrm=duelDragon(group,{plan,uniforms:cold,detail}),air=weather(group,{roll,uniforms:{...uniforms,spiral:plan.spiral},detail,wyrm,high:dice(plan.seed,37)}),clash=castClash(group,{roll,uniforms,detail,stones:dice(plan.seed,41),phoenix,wyrm,mages,struckBy:air.struckAt})
  lastLight(group,{roll,uniforms,detail})
  const rush=lances(group,{roll,uniforms,detail}),goes=nova(group,{roll,uniforms,detail})
  const pace=take/(recipe.duration||take),force=recipe.hitPower??1,shocks=[...clash.blows.filter(b=>b.k>=.8).map(b=>[b.t,b.at,Math.min(80,16+15*b.k)]),[bird+SKY.brakes,MEETS.clone().setY(7),46],[widens,clashAt(widens,new Vector3()),30],[gears,clashAt(gears,new Vector3()),44],[reborn,new Vector3(REBIRTH[0],8,REBIRTH[1]),34]].sort((p,q)=>p[0]-q[0])
  const tick=(t,...wind)=>{
    a.tick(t,...wind)
    const film=held(t*pace/take)*take,T=storyAt(film),still=stillAt(film)
    uniforms.uT.value=T;life.value=T/take
    const power=powerOf(T)*(1-eased(bursts+.3,bursts+.9,T))
    mouths[0].w=(power*.8+5.5*openOf(0,T)*(T<cries?1:.6)*(1+.8*struck(bird,.4,T)))*force;mouths[1].w=(power*.8+4.2*openOf(1,T)*(T<cries?1:.6)*(1+struck(dragon,.4,T)))*force
    const spout=spoutOf(T);mouths[2].w=(power+6*spout+15*openOf(2,T)*(1+struck(bird,.4,T)))*force;mouths[3].w=(power+6*spout+12*openOf(3,T)*(1+struck(dragon,.4,T)))*force
    const {flash:lamp,one,hue}=air.tick(T)
    if(T<bursts+4.4)rings.tick(T,rings.pose)
    mages.tick(T);gates(T);grinds(T);rush(T);goes(T);phoenix.tick(T);wyrm.tick(T,rimmed(T,lamp))
    root.userData.water={...clash.tick(T,force),under:eased(above-.3,above+.5,T)*(1-eased(last+1,last+1.3,T)),below:glowsOf(T),lamp:[lamp.x,lamp.y,lamp.z,lamp.w,...uniforms.uTint.value.toArray()]}
    // One lamp of the stage stands where the strongest light is.
    root.userData.light={position:[one.x,one.y,one.z],intensity:(6-5*Math.max(dark(T),eased(last+1.8,fades+1.2,T))+Math.min(16,one.w)*34)*force,distance:260,color:hue.getHex(),air:false}
    // Each blow bends the picture a little, and only once its ring stands clear
    // of those who strike: a narrow or a strong one would be a ball of glass.
    const shock=shocks.findLast(s=>T>s[0]&&T<s[0]+.9),age=shock?T-shock[0]:0,ring=shock?shock[2]*(1-Math.exp(-age*3.2)):0
    root.userData.picture={...pictureOf(T),...inked(still),ripple:shock&&{even:true,at:shock[1].toArray(),radius:ring,power:.060*held((ring-4)/9)*(1-age/.9)**1.6}}
  }
  tick.dispose=()=>{a.tick.dispose();for(const part of [rings,mages,phoenix,wyrm,clash])part.dispose()}
  return tick
}
export function frameDuel(s,p){return shotAt(p*take,s)}

