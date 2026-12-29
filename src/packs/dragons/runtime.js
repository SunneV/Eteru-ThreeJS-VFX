import {Group,Vector3} from 'three'
import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {accentOf,dice} from '../../core/formKit/index.js'
import {travelGain} from '../../engine/impactMotion.js'
import {dragonBody} from './body.js'
import {frameOf} from './camera.js'
import {HZ,fly} from './flight.js'
import {breathEnd,breathOf,dragonBreath,roarOf} from './breath.js'
import {dragonGround} from './ground.js'
import {lightUniforms} from './light.js'
import {SCALE,plan} from './plan.js'
import {stormRain} from './rain.js'
import {flashes,stormBolts,stormClouds} from './storm.js'
import {STORM,eased,held,strokes} from './timing.js'
import {strokeSum} from '../../core/formKit/birdWings.js'
import {dragonWings} from './wings.js'

const {take,leaves,slams,charges,roars,spits,spent,quiet,leaps,gone}=STORM
const HIPS=new Vector3(0,0,-1.3),THROAT=new Vector3(0,-.15,4.6)
// A flight is worked out once and shared by the picture and the camera.
const flights=new Map()
const flightOf=({side,wide})=>{const key=side*wide;return flights.get(key)??flights.set(key,fly({side,wide,scale:SCALE})).get(key)}
// The place holds its breath before the blow and before the breath.
function pictureOf(T,contact){
  const slam=T<slams?0:Math.exp(-(T-slams)*3.2),breath=breathOf(T)
  return {hush:Math.max(.55*eased(9.1,slams-.1,T)*(1-eased(slams,slams+.05,T)),.62*eased(charges+.3,roars-.1,T)*(1-eased(roars,roars+.08,T)),.7*eased(14.1,spits,T)*(1-eased(spits+.2,spits+.34,T))),shaft:.30*slam+.05*breath,contact,blur:.4*slam*Math.exp(-(T-slams)*4)}
}
const sizeOf=s=>SCALE*(s.spellReach??1)*(s.girth??1)

function render(root,recipe){
  const own=plan(recipe.seed??recipe.id),flight=flightOf(own),a=accentOf(root,recipe,own,{spots:[[0,0,0]]}),group=new Group(),{detail}=a
  group.name='Storm dragon';group.scale.setScalar(sizeOf(recipe))
  root.add(group)
  const uniforms={...a.uniforms,...lightUniforms(),uPose:{value:flight.map},uFrame:{value:0},uSpark:{value:0}},roll=dice(own.seed*7+3)
  dragonBody(group,{uniforms,detail})
  dragonWings(group,{roll,uniforms,detail})
  const ground=dragonGround(group,{roll,uniforms,detail,recipe})
  dragonBreath(group,{roll,uniforms,detail,flight})
  stormRain(group,{roll,uniforms,detail,flight,vector:()=>new Vector3()})
  const {hole,seen}=stormClouds(group,{uniforms,detail}),ends=stormBolts(group,{roll,uniforms,detail}),strike=flashes({roll,side:own.side,flight})
  const p=new Vector3(),hit=breathEnd(flight,spent-.4,new Vector3(),44),head=new Vector3(),left=new Vector3(),right=new Vector3(),out=flight.place(leaves+.2,new Vector3()),back=flight.place(gone,new Vector3()),pace=take/(recipe.duration||take),force=recipe.hitPower??1
  const tick=(t,...wind)=>{
    a.tick(t,...wind)
    const T=held(t*pace/take)*take
    uniforms.uT.value=T;uniforms.uFrame.value=Math.min(flight.count-1.001,T*HZ)
    strike(T,uniforms.uFlash.value,ends)
    uniforms.uFlash.value[3]*=4.2*force
    // Where its breath goes into the clouds they burn from the inside.
    const breath=breathOf(T)*force*(.86+.14*Math.sin(T*61)*Math.sin(T*23))
    if(breath*11>uniforms.uFlash.value[3])uniforms.uFlash.value.splice(0,4,...breathEnd(flight,T,p).toArray(),breath*11)
    // It fills from the tail, burns while it roars and dims slowly.
    uniforms.uCharge.value=eased(charges,roars-.25,T)
    const beat=Math.max(0,strokeSum(strokes,T)[2])*(T>4&&T<9?1:T>16?.8:.25)
    uniforms.uBurn.value=Math.max(.30*(1-eased(9.9,10.8,T))+.22*eased(quiet+.5,leaps,T),(.25+.75*eased(charges,charges+.4,T))*eased(charges-.1,charges+.2,T)*(1-.86*eased(quiet-.3,quiet+1.3,T))*(1+.7*eased(roars-.05,roars+.08,T)*(1-eased(quiet-.6,quiet,T))))
    // In flight its seams and the edges of its wings glow all the time.
    if(T<10.8||T>quiet+.5)uniforms.uCharge.value=Math.max(uniforms.uCharge.value,1)
    uniforms.uSpark.value=Math.min(1,.16+beat*.8+uniforms.uFlash.value[3]*.07+.85*eased(12.1,roars,T)*(1-eased(quiet-.2,quiet+.5,T))+.9*Math.exp(-(((T-slams-.05)/.22)**2)))
    const open=T-leaves,shut=T-gone
    const torn=T-spits-.2
    if(torn>0&&T<spent)breathEnd(flight,T,hit,44)
    hole.splice(0,4,...(shut>-.4?back:torn>0?hit:out).toArray(),shut>-.4?11*eased(-.2,.5,shut):torn>0?15*(1-Math.exp(-torn*1.5))*(1-eased(leaps,gone-.5,T)):open>0?12*(1-Math.exp(-open*2.2))*(1-eased(3,7,open)):0)
    const [x,y,z,w]=uniforms.uFlash.value,size=group.scale.x
    const inner=uniforms.uBurn.value*uniforms.uCharge.value*(16+50*roarOf(T))
    root.userData.light=w*46>inner?{position:[x,y,z].map(v=>v*size),intensity:w*46,distance:280}:inner>.2?{position:uniforms.uLamp.value.slice(0,3).map(v=>v*size),intensity:inner,distance:26}:null
    ground.blow(T,force)
    root.userData.picture=pictureOf(T,uniforms.uFlash.value.slice(0,3).map(v=>v*size))
    seen.splice(0,3,...flight.place(T,p).toArray())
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
export default definePackRuntime({key:'dragons',kinds:[defineRuntime({kind:'dragon',render,camera,look:{glow:2,light:6},loopRestart:true})]})
