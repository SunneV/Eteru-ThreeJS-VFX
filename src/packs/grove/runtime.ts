import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {travelGain} from '../../engine/impactMotion.js'
import {railFit} from './garden/framing.js'
import {species} from './species.js'
import {growPlant} from './plant.js'
import {plantFor} from './variants.js'

const plantOf=r=>plantFor(r.variant,r.seed,r.growthStage)

// The studio adds its own directional gusts to the scripted movement.
// Wrap both velocity and heading, including when a take changes speed.
function windClock(s,t){
  if(!s.loop||s.variant<species.length)return t
  const u=t*(s.energy??1)*(s.rate??1)/s.duration
  const phase=(u-Math.floor(u))*2*Math.PI
  return 1.53*Math.sin(phase)+.215*Math.sin(phase*2)
}

const render=(group,r)=>growPlant(group,plantOf(r),r)

// The camera breathes around the plant and closes its path with the loop.
function frame(s,p){
  const plant=plantOf(s),{extent:[wide,tall],focus,garden}=plant
  const travel=s.viewMode==='normal'?0:Math.min(1,travelGain(s))
  // The walk behind the plant is judged from the high camera of the game.
  const iso=s.walkBehind===1,turn=2*Math.PI*p
  const fit=garden?railFit(plant,iso,s.wind,s.direction,s.gusts):{half:Math.max(tall*.64,wide*.92),fitAspect:wide/tall*1.35,elevation:.10}
  const angle=iso?.12:.16+.20*travel*Math.sin(turn),lift=iso?.62:fit.elevation+.035*travel*Math.cos(turn)
  const half=fit.half*Math.max(1,s.girth??1,s.stretch??1)
  const distance=half/Math.tan(21*Math.PI/180),flat=distance*Math.cos(lift)
  const [x,y]=focus
  return {eye:[x+flat*Math.sin(angle),y+distance*Math.sin(lift),flat*Math.cos(angle)],
    aim:[x,y,0],lens:42,bank:0,rush:0,half,fitAspect:fit.fitAspect,...(garden&&{reach:17.5})}
}
// Fit ancient trees into the preview clearing, with their internal scale
// and the relative size of a passing person intact. World assets stay 1:1.
const previewScale=s=>plantOf(s).garden?.group==='ancients'?.125:1
const camera={story:true,rail:true,frame,previewScale,overview:s=>frame({...s,viewMode:'normal'},0),
  shots:s=>s.phases??[[0,'Calm']],cuts:()=>[]}

export default definePackRuntime({key:'grove',kinds:[defineRuntime({kind:'grove',render,camera,windClock})]})
