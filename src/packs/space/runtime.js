import * as T from 'three'
import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {railFrame} from '../../engine/cameraFrames.js'
import {mulberry32} from '../../core/rng.js'
import {launchX,spaceFields,spaceWeapons,weaponProfile} from './catalog.js'
import {fieldHit,fieldMarks,flightOf,isShot,shotMarks,travelTime} from './timing.js'
import {makeWeapon} from './weapon.js'
import {makeField} from './field.js'

const radii=[
  [2.91,2.91,2.91],[3.3,2.72,2.9],[3.45,2.52,2.66],[3.22,2.67,2.9],
  [3.7,2.36,2.67],[4.15,2.08,2.55],[2.75,2.88,2.74],[4.22,1.89,2.41],
  [3.53,2.46,2.9],[2.84,2.84,2.84],[3.82,2.31,2.44],[2.83,2.83,2.83],
  // The six veiled shields.
  [2.95,2.62,2.95],[3.9,2.1,2.5],[2.6,3.05,2.6],[3.6,2.3,2.62],[2.9,2.75,2.9],[3.2,2.6,2.75]
]
// Each field has a reference munition in the isolated gallery. The fleet
// scene can override both independently via the public IDs.
const interceptors=['helix','laser','prism','solar','rocket','arc','drill','rail','plasma','void','twin','crescent',
  'pulsar','rail','arc','plasma','comet','laser']
const {sin,PI}=Math
const {smoothstep}=T.MathUtils
const strength=s=>s.viewMode==='normal'?0:Math.min(1,(s.travel??.74)/.74)
const quality=s=>({seed:s.seed,density:s.density,lod:s.lod,quality:s.quality,turbulence:s.turbulence})
const height=3.12
function shield(group,s){
  const record=spaceFields[s.variant]??spaceFields[0]
  const mode=s.force===0&&isShot(s.shieldMode)?'powered':s.shieldMode
  const rng=mulberry32(s.seed),radius=new T.Vector3(...radii[record.variant])
  const center=new T.Vector3(0,height,0)
  const axis=new T.Vector3(-.84,(rng()-.5)*.49,.47+.28*rng()).normalize()
  axis.applyAxisAngle(new T.Vector3(0,1,0),.43*(s.impactX??0))
  axis.y+=(s.impactY??0)*.47
  axis.normalize()
  const normal=axis.clone().divide(radius).normalize()
  const point=axis.clone().multiply(radius).add(center)
  const from=point.clone().addScaledVector(normal,10.5)
  const to=point.clone().addScaledVector(normal,record.variant===0?-11.6:-7.3)
  const reference=mode==='break'&&record.variant===0?'laser':interceptors[record.variant]
  const bolt=spaceWeapons.find(entry=>weaponProfile(entry.variant)===reference)
  const field=makeField(group,{...quality(s),center,radii:radius,point,normal,mode,colors:s.colors,
    force:s.force,shockRadius:s.shockRadius,spall:s.spall,period:s.duration,weaponId:bolt.id,
    veil:s.veil??0,linger:mode==='absorb'?1:.4},record)
  const shot=isShot(mode)?makeWeapon(group,{...quality(s),scale:.53+.34*(s.force??1),from,point,to,normal,mode,
    impact:mode==='break'||reference==='rocket'||reference==='void'},bolt):null
  return t=>{
    const age=t-s.duration*(mode==='raise'?.79:fieldHit)
    field.update(t,age)
    shot?.update(t,age,bolt.flight)
  }
}
function weapon(group,s){
  const from=new T.Vector3(launchX(s),3,0),point=new T.Vector3(6,3,0)
  const shot=makeWeapon(group,{...quality(s),from,point,colors:s.colors,spread:s.spread},spaceWeapons[s.variant]??spaceWeapons[0])
  return t=>shot.update(t,t-travelTime(s),flightOf(s))
}
function frameField(s,p,still=false){
  const drive=still?0:strength(s)
  const reveal=1-smoothstep(p,.21,.376)+(s.loop?smoothstep(p,.79,.99):0)
  const wide=isShot(s.shieldMode)&&s.force!==0?1-drive*(1-reveal):0
  const sweep=sin(PI*p*2)*drive
  const pierce=s.shieldMode==='break'?drive*smoothstep(p,.1,.38)*(1-smoothstep(p,.6,.85)):0
  const view=railFrame([-3.78*wide,height,2.5*wide],.23*wide-.18-.27*sweep+.42*pierce,
    1.18+.46*sweep,12.4+6.5*wide,39)
  view.fitLens=1
  return view
}
function frameShot(s,p,still=false){
  const drive=still?0:strength(s)
  const t=p*s.duration-travelTime(s)
  // Track slower projectiles in flight, then carry the eye to the blast.
  // Leave the entire path in view on a locked or overview camera.
  const follow=drive*smoothstep(flightOf(s),.38,.95)
  const flight=smoothstep(t,-flightOf(s)-.12,.08)
  const close=drive*smoothstep(t,-.09,.49)*(1-smoothstep(t,.92,1.89))
  const track=follow*(1-smoothstep(t,.09,.75))
  const profile=weaponProfile(s.variant)
  const exhaust=profile==='rocket'||profile==='swarm'
  const drift=exhaust?sin(PI*flight)*track:0
  const aim=track*(8.18*flight-4.32)+close*4.38*(1-track)-drift*(profile==='swarm'?1.5:.94)
  const offset=(launchX(s)+6)*(.5*(1-follow)+(1-flight)*follow)
  const view=railFrame([aim+offset,3+drift*(profile==='rocket'?1.07:.25),0],-.25+.51*drive*sin(PI*p*2),1.36+.7*drive*sin(PI*p),
    15.18-5.8*track-4.4*close*(1-track)+Math.abs(offset)*(1-drive)*1.78,39)
  view.fitLens=1
  return view
}
const rail=(frame,shots)=>({story:true,rail:true,frame:(s,p)=>frame(s,p),overview:s=>frame(s,0,true),shots,cuts:()=>[]})
const fieldCamera=rail(frameField,fieldMarks),shotCamera=rail(frameShot,shotMarks)
export default definePackRuntime({key:'space',kinds:[
  defineRuntime({kind:'spacefield',render:shield,camera:fieldCamera,loopRestart:true,look:{light:4,glow:1.6}}),
  defineRuntime({kind:'spaceweapon',render:weapon,camera:shotCamera,loopRestart:true,look:{light:3,glow:1.3}})
]})
