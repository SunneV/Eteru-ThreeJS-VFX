import {Group,Vector3} from 'three'
import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {accentOf,dice} from '../../core/formKit/index.js'
import {travelGain} from '../../engine/impactMotion.js'
import {dragonAura} from './aura.js'
import {dragonBody} from './body.js'
import {frameOf} from './camera.js'
import {stormShock} from './shock.js'
import {HZ,fly} from './flight.js'
import {breathOf,dragonBreath,roarOf} from './breath.js'
import {dragonGround} from './ground.js'
import {lightUniforms} from './light.js'
import {onslaught} from './onslaught.js'
import {SCALE,plan} from './plan.js'
import {pulse,pulsesOf} from './pulse.js'
import {stormRain} from './rain.js'
import {flashes,stormBolts} from './storm.js'
import {cloudDeck} from '../../core/matter/cloudDeck.js'
import {valleyHaze} from '../../core/matter/haze.js'
import {STORM,TARGET,eased,held,strokes} from './timing.js'
import {strokeSum} from '../../core/formKit/birdWings.js'
import {dragonTrail} from './trail.js'
import {dragonWings} from './wings.js'
import {frameDuel,renderDuel} from './duel/duel.js'

const {take,forms,leaves,opens,brakes,lands,slams,charges,roars,spits,widens,spent,quiet,leaps,gone}=STORM
const HEART=[.40,.62,1.],HIPS=new Vector3(0,0,-1.3),THROAT=new Vector3(0,-.15,4.6)
// A flight is worked out once and shared by the picture and the camera.
const flights=new Map(),beats=pulsesOf(strokes,STORM.forms+1.4,take)
const flightOf=({side,wide})=>{const key=side*wide;return flights.get(key)??flights.set(key,fly({side,wide,scale:SCALE})).get(key)}
// The place holds its breath before the blow and before the breath.
function pictureOf(T,contact){
  const slam=T<slams?0:Math.exp(-(T-slams)*3.2),breath=breathOf(T),burst=Math.max(T<widens?0:Math.exp(-(T-widens)*2.6),T<spent?0:Math.exp(-(T-spent)*2.8)),lull=(from,to,much)=>much*eased(from,to,T)*(1-eased(to,to+.07,T))
  // Every flash blinds for a moment, then the eye has closed and opens slowly.
  const blind=(from,much)=>{const b=T-from;return b<0?1:1+much*(.8*Math.exp(-((b/.045)**2))-.36*eased(.05,.2,b)*(1-eased(.3,1.1,b)))}
  return {exposureBoost:blind(spits+.06,.6)*blind(widens,.7)*blind(spent,1)*blind(slams,.8),bloomSpike:.34*Math.exp(-(((T-spits-.08)/.07)**2))+.45*Math.exp(-(((T-spent)/.08)**2))+.3*Math.exp(-(((T-slams)/.07)**2)),hush:Math.max(lull(opens-.55,opens+.1,.42),lull(lands-.6,slams-.08,.5),lull(charges+.6,spits,.45),lull(spits+.16,widens-.02,.62),lull(roars-.8,roars-.08,.55)),shaft:.30*slam+.34*burst+.10*breath,contact,blur:.4*slam*Math.exp(-(T-slams)*4)+(T<widens?0:.45*Math.exp(-(T-widens)*5.6))+(T<spent?0:.5*Math.exp(-(T-spent)*5))}
}
const sizeOf=s=>SCALE*(s.spellReach??1)*(s.girth??1)

function render(root,recipe){
  const own=plan(recipe.seed??recipe.id),flight=flightOf(own),a=accentOf(root,recipe,own,{spots:[[0,0,0]]}),group=new Group(),{detail}=a
  group.name='Storm dragon';group.scale.setScalar(sizeOf(recipe))
  root.add(group)
  const uniforms:Record<string,import('three').IUniform>={...a.uniforms,...lightUniforms(),uPose:{value:flight.map},uSkin:{value:flight.skin},uFrame:{value:0},uSpark:{value:0}},roll=dice(own.seed*7+3)
  dragonBody(group,{uniforms,detail})
  dragonWings(group,{roll,uniforms,detail})
  dragonAura(group,{roll:dice(own.seed*3+5),uniforms,detail})
  dragonTrail(group,{roll:dice(own.seed*5+11),uniforms,detail})
  const ground=dragonGround(group,{roll,uniforms,detail,recipe})
  dragonBreath(group,{roll,uniforms,detail,flight})
  const mouth=new Vector3(0,-.20,3.95),blow=onslaught(group,{uniforms,detail,mouth:(T,out)=>flight.point('head',mouth,T,out)})
  stormRain(group,{roll,uniforms,detail,flight,vector:()=>new Vector3()})
  valleyHaze(group,{uniforms})
  const shock=stormShock(group,{uniforms,detail,flight})
  const heart=uniforms.uHeart.value;uniforms.uOther={value:[0,0,0,0]};uniforms.uOtherTint={value:HEART}
  const {hole,seen}=cloudDeck(group,{uniforms,detail,look:{crisp:17,second:true,far2:75}}),ends=stormBolts(group,{roll,uniforms,detail}),strike=flashes({roll,side:own.side,flight})
  const p=new Vector3(),head=new Vector3(),left=new Vector3(),right=new Vector3(),out=flight.place(leaves+.2,new Vector3()),back=flight.place(gone,new Vector3()),pace=take/(recipe.duration||take),force=recipe.hitPower??1
  const tick=(t,...wind)=>{
    a.tick(t,...wind)
    const T=held(t*pace/take)*take
    uniforms.uT.value=T;uniforms.uFrame.value=Math.min(flight.count-1.001,T*HZ)
    strike(T,uniforms.uFlash.value,ends)
    uniforms.uFlash.value[3]*=4.2*force
    // The heart of the storm stands behind it while it flies and over the ridge
    // when it is down. It swells and sinks slowly and breathes with every stroke.
    flight.place(T,p)
    const down=eased(opens+.2,brakes,T)*(1-eased(leaps+.2,leaps+1.4,T)),swell=(.80+.20*Math.sin(T*1.7+1)+.12*Math.sin(T*4.1))*eased(.6,2.4,T)*(1-eased(gone+.4,take,T))
    ;[own.side*5*(1-down)+p.x*(1-down)-own.side*9*down,(p.y+7)*(1-down)+37*down,(p.z-24)*(1-down)-50*down].forEach((v,i)=>{heart[i]=v;uniforms.uOther.value[i]=v})
    heart[3]=swell*(1-.35*down);uniforms.uOther.value[3]=swell*(9.5+3*down)
    // Where its breath burns the ground stands the strongest light of all.
    const breath=(breathOf(T)*eased(spits+.058,spits+.072,T)*(.86+.14*Math.sin(T*61)*Math.sin(T*23))+(T<spent+.03?0:2.3*Math.exp(-(T-spent-.03)*2.1)))*force
    if(breath*8.5>uniforms.uFlash.value[3])uniforms.uFlash.value.splice(0,4,TARGET[0],5+34*eased(spent,spent+.12,T),TARGET[2],breath*8.5)
    // Its seams glow in flight. They go out, it fills from the tail, burns while
    // it breathes and roars and dims slowly.
    const on=(from,to)=>eased(from,to,T)
    uniforms.uCharge.value=T<charges-.02?1:on(charges,spits-.15)
    const beat=Math.max(0,strokeSum(strokes,T)[2])*(T>4?1:.6)
    uniforms.uBurn.value=Math.max(.34*on(forms,2.2)*(1-on(brakes-.2,charges-.05)),(.25+.75*on(charges,charges+.4))*on(charges-.1,charges+.2)*(1-.78*on(spent-.1,spent+1))*(1+.7*on(spits-.05,widens)*(1-on(spent-.2,spent))),1.25*on(roars-.8,roars+.05)*(1-.8*on(quiet-.2,quiet+1.1)),.26*on(quiet+.5,leaps))
    uniforms.uSpark.value=Math.min(1,.14+beat*.8+uniforms.uFlash.value[3]*.07+.8*on(charges+.5,spits)*(1-on(spent,spent+.6))+.85*on(roars-.5,roars)*(1-on(quiet-.2,quiet+.5))+.9*Math.exp(-(((T-slams-.05)/.22)**2)))
    pulse(beats,T,uniforms)
    // The roll is quicker than the arcs can follow: they tear off.
    uniforms.uBare.value=(1-.94*on(spent+.30,spent+.75)*(1-on(slams-.05,slams+.03)))*(1-.8*on(4.12,4.28)*(1-on(4.52,4.68)))
    const open=T-leaves,shut=T-gone
    hole.splice(0,4,...(shut>-.4?back:out).toArray(),shut>-.4?11*eased(-.2,.5,shut):open>0?12*(1-Math.exp(-open*2.2))*(1-eased(3,7,open)):0)
    const [x,y,z,w]=uniforms.uFlash.value,size=group.scale.x
    // One lamp for both: its own light stays so low that nobody sees who has it.
    const inner=Math.min(18,uniforms.uBurn.value*uniforms.uCharge.value*(16+50*roarOf(T)))
    // A flash takes over from its own light without a step, or one picture turns blue.
    const over=held((w*46/Math.max(.2,inner)-1)/1.4)
    root.userData.light=w*46>inner?{position:[x,y,z].map(v=>v*size),intensity:w*30*(inner>.2?over*over*(3-2*over):1),distance:280,color:0x9dbbe0,air:false}:inner>.2?{position:uniforms.uLamp.value.slice(0,3).map(v=>v*size),intensity:inner,distance:26,color:0x4fa4ff}:null
    ground.blow(T,force);blow(T,force)
    const bend=shock(T)
    root.userData.picture={...pictureOf(T,uniforms.uFlash.value.slice(0,3).map(v=>v*size)),ripple:bend&&{at:bend.at.map(v=>v*size),radius:bend.radius*size,power:bend.power}}
    // Unborn it is a shadow in the cloud that slowly becomes a dragon.
    seen.splice(0,4,...flight.place(T,p).toArray(),.55+.45*on(.5,1.6))
    // Its shadow lies along the body and is as wide as the wings are open.
    flight.place(T,p);flight.point('hips',HIPS,T,head);flight.joint(0,7,T,left);flight.joint(1,7,T,right)
    const long=Math.hypot(p.x-head.x,p.z-head.z)||1
    ground.under.splice(0,3,(p.x+head.x)/2,(p.z+head.z)/2,Math.max(0,p.y-2.1))
    ground.span.splice(0,3,(p.x-head.x)/long,(p.z-head.z)/long,held(Math.hypot(left.x-right.x,left.z-right.z)/24))
    // What burns in its throat lies on the ground before it.
    flight.point('head',THROAT,T,head)
    uniforms.uLamp.value.splice(0,4,...head.toArray(),uniforms.uBurn.value*(.4+1.2*roarOf(T)+1.4*breathOf(T))*uniforms.uCharge.value*.5)
  }
  tick.dispose=()=>a.tick.dispose()
  return tick
}

function frame(s,p){
  const own=plan(s.seed??s.id),flight=flightOf(own),size=sizeOf(s),calm=s.viewMode==='normal'?0:Math.min(1,travelGain(s))
  const {eye,aim,lens,bank}=frameOf(flight.place,own.side,p*take,calm),far=eye.map((v,i)=>v-aim[i])
  return {eye:eye.map(v=>v*size),aim:aim.map(v=>v*size),lens,fitLens:1.05,bank,rush:0,half:Math.hypot(...far)*size*Math.tan(lens*Math.PI/360)}
}
const camera={story:true,rail:true,frame,overview:s=>frame({...s,viewMode:'normal'},.68),shots:s=>s.phases??[[0,'Gather']],cuts:()=>[]}
export default definePackRuntime({key:'dragons',kinds:[defineRuntime({kind:'dragon',render,camera,look:{glow:2,light:6},loopRestart:true}),
  defineRuntime({kind:'summons',render:renderDuel,camera:{story:true,rail:true,frame:frameDuel,side:frameDuel,overview:s=>frameDuel(s,.5),shots:s=>s.phases??[[0,'Gather']],cuts:()=>[]},look:{glow:2,light:6},loopRestart:true})]})
