import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {travelGain} from '../../engine/impactMotion.js'
import {flightOf} from '../../shared/showFlight.js'
import {calm,flights,ownOf,render} from './show.js'
import {SHOW,showOf} from './timing.js'

// Every way to form has a flight of its own, so that all of it is seen.
const ways=flights.map(flightOf),known=new Map(),mix=(a,b,k)=>a+(b-a)*k
function wayOf(s){
  const key=s.seed+' '+(s.entrance??0)
  if(!known.has(key)){if(known.size>64)known.clear();known.set(key,ways[ownOf(s).forming])}
  return known.get(key)
}
// The way of the camera is drawn for the usual hour of the second blow. It
// waits longer, or less long, when the flag breaks at another one.
function hourOf(s,p){
  const t=p*(s.duration??SHOW.last),{rip}=showOf(s),{stands}=SHOW
  return t<stands||rip===SHOW.rip?t:t<rip?stands+(t-stands)*(SHOW.rip-stands)/(rip-stands):t-rip+SHOW.rip
}
// The calm view stands where it sees everything, the flight of the camera is
// mixed in as far as its travel is set.
function frame(s,p){
  const far=(s.spellReach??1)*(s.girth??1),k=s.viewMode==='normal'?0:Math.min(1,travelGain(s)),[eye1,aim1,lens1]=wayOf(s)(hourOf(s,p))
  const eye=calm.eye.map((x,j)=>mix(x,eye1[j],k)*far),aim=calm.aim.map((x,j)=>mix(x,aim1[j],k)*far),lens=mix(calm.lens,lens1,k)
  return {eye,aim,lens,fitLens:1,bank:0,rush:0,half:Math.hypot(...eye.map((x,j)=>x-aim[j]))*Math.tan(lens*Math.PI/360)}
}
const camera={story:true,rail:true,frame,overview:s=>frame({...s,viewMode:'normal'},0),shots:s=>s.phases??[[0,'Gather']],cuts:()=>[]}
export default definePackRuntime({key:'flags',kinds:[defineRuntime({kind:'countryflag',render,camera,look:{glow:2,light:6},loopRestart:true})]})
