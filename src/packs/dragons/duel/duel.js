import {Color,Group,Vector3,Vector4} from 'three'
import {accentOf} from '../../../core/formKit/index.js'
import {castClash} from './clash.js'
import {duelBird,duelDragon} from './creatures.js'
import {clashAt} from './flights.js'
import {lastLight} from './ember.js'
import {castGates,openOf} from './gates.js'
import {duelists} from './mages.js'
import {castRings,powerOf} from './rings.js'
import {DUEL,PITCH,dark,eased,held,planOf,storyAt,struck} from './score.js'
import {shotAt} from './shots.js'
import {weather} from './weather.js'

const {take,hushes,bird,dragon,stops,cries,passes,locks,parts,spits,widens,bursts,folds,blacks,hits,fades}=DUEL
// The storm has colours of its own beside those of the fire.
const STORM=['#0a3a9c','#2f9dff','#dcf4ff'],middle=new Vector3()
// What the picture does: it holds its breath before a blow and is blinded by it.
function pictureOf(T){
  const lull=(from,to,much)=>much*eased(from,to,T)*(1-eased(to,to+.06,T)),blind=(from,much)=>{const b=T-from;return b<0?1:1+much*(.8*Math.exp(-((b/.045)**2))-.34*eased(.05,.2,b)*(1-eased(.3,1.1,b)))}
  const boom=Math.max(...[bird,dragon,stops,passes,locks,parts,widens,bursts,hits].map(t=>struck(t,.26,T)))
  return {exposureBoost:blind(bird,.5)*blind(dragon,.5)*blind(widens,.6)*blind(bursts,1)*blind(hits,1.1),bloomSpike:.4*Math.exp(-(((T-bursts-.02)/.09)**2))+.45*Math.exp(-(((T-hits-.02)/.09)**2))+.2*Math.exp(-(((T-widens)/.08)**2)),
    hush:Math.max(.88*dark(T),lull(stops-.5,stops-.06,.35),lull(spits-.5,widens-.04,.55),lull(bursts-.3,bursts-.03,.6),lull(folds+.3,blacks+.62,.92),.55*eased(hits+.9,fades+.5,T)),blur:.9*boom,contact:clashAt(T,middle).toArray()}
}
export function renderDuel(root,recipe){
  const plan=planOf(recipe.seed??recipe.id),group=new Group(),a=accentOf(root,recipe,plan,{spots:[[0,0,0]]}),{detail}=a,{roll}=plan
  group.name='Duel of the summons';root.add(group)
  const [deep2,body2,glow2]=(recipe.stormColors??STORM).map(c=>({value:new Color(c)}))
  const mouths=[new Vector4(-PITCH,1.2,-4.2,0),new Vector4(PITCH,1.2,-4.2,0)],flash=new Vector4(0,8,0,0),life={value:0}
  const uniforms={...a.uniforms,life,deep2,body2,glow2,uT:{value:0},uMouth:{value:mouths},uFlash:{value:flash}}
  const cold={...uniforms,deep:deep2,body:body2,glow:glow2}
  const rings=castRings(group,{roll,plan,uniforms,detail}),mages=duelists(group,{uniforms,detail,signs:rings.signs}),gates=castGates(group,{roll,uniforms,detail})
  const phoenix=duelBird(group,{plan,uniforms,detail}),wyrm=duelDragon(group,{plan,uniforms:cold,detail}),clash=castClash(group,{roll,uniforms,detail,phoenix,wyrm}),air=weather(group,{roll,uniforms:{...uniforms,spiral:plan.spiral},detail,wyrm})
  lastLight(group,{roll,uniforms,detail})
  const pace=take/(recipe.duration||take),force=recipe.hitPower??1,shocks=[[stops,()=>[0,20,2],34],[widens,()=>clashAt(widens,middle).toArray(),26],[bursts,()=>[0,12,2],52],[hits,()=>[0,15,0],56]]
  const tick=(t,...wind)=>{
    a.tick(t,...wind)
    const T=storyAt(held(t*pace/take)*take)
    uniforms.uT.value=T;life.value=T/take
    const power=powerOf(T)
    mouths[0].w=(power*.8+4.5*openOf(0,T)*(T<cries?1:.6))*force;mouths[1].w=(power*.8+2.8*openOf(1,T)*(1+struck(dragon,.4,T)))*force
    const lamp=air(T)
    rings.tick(T,rings.pose);mages.tick(T);gates(T);phoenix.tick(T);wyrm.tick(T,lamp);clash.tick(T,force)
    // One lamp of the stage stands where the strongest light is.
    root.userData.light={position:[lamp.x,lamp.y,lamp.z],intensity:(6-5*Math.max(dark(T),eased(hits+1,fades+.3,T))+lamp.w*34)*force,distance:240,color:lamp.x<-4?0xffa45c:lamp.x>4?0x9dc4ff:0xf0dcd8}
    const shock=shocks.findLast(s=>T>s[0]&&T<s[0]+.9)
    root.userData.picture={...pictureOf(T),ripple:shock&&{at:shock[1](),radius:shock[2]*(1-Math.exp(-(T-shock[0])*3.2)),power:1.1*(1-(T-shock[0])/.9)}}
  }
  tick.dispose=()=>{a.tick.dispose();for(const part of [rings,phoenix,wyrm])part.dispose()}
  return tick
}
export function frameDuel(s,p){return shotAt(p*take,s)}
