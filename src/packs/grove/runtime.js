import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {travelGain} from '../../engine/impactMotion.js'
import {growPlant} from './plant.js'
import {plantFor} from './variants.js'

const plantOf=r=>plantFor(r.variant,r.seed)

const render=(group,r)=>growPlant(group,plantOf(r),r)

// The camera breathes around the plant and closes its path with the loop.
function frame(s,p){
  const {extent:[wide,tall],focus}=plantOf(s),travel=s.viewMode==='normal'?0:Math.min(1,travelGain(s))
  // The walk behind the plant is judged from the high camera of the game.
  const iso=s.walkBehind===1,turn=2*Math.PI*p
  const angle=iso?.12:.16+.20*travel*Math.sin(turn),lift=iso?.62:.10+.035*travel*Math.cos(turn)
  const half=Math.max(tall*.64,wide*.92)*Math.max(1,s.girth??1,s.stretch??1)
  const distance=half/Math.tan(21*Math.PI/180),flat=distance*Math.cos(lift)
  const [x,y]=focus
  return {eye:[x+flat*Math.sin(angle),y+distance*Math.sin(lift),flat*Math.cos(angle)],
    aim:[x,y,0],lens:42,bank:0,rush:0,half,fitAspect:wide/tall*1.35}
}
const camera={story:true,rail:true,frame,overview:s=>frame({...s,viewMode:'normal'},0),
  shots:s=>s.phases??[[0,'Calm']],cuts:()=>[]}

export default definePackRuntime({key:'grove',kinds:[defineRuntime({kind:'grove',render,camera})]})
