import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {travelGain} from '../../engine/impactMotion.js'
import {smooth} from '../../combat/math.js'
import {finishers,level as strength} from './pack.js'
import {createUltimateStage} from './stage.js'
import {ULTIMATE_DURATION,ULTIMATE_IMPACT} from './timing.js'

const spell=s=>finishers[s.variant]??finishers[0]
const contact=ULTIMATE_IMPACT/ULTIMATE_DURATION
const reach=level=>2.86+.16*level

function render(group,r){
  const {key,tones}=spell(r)
  const stage=createUltimateStage(group,[{key,tones:[...r.colors,...tones.slice(3)]}],r.density)
  const level=r.ultimateLevel??strength.default
  const cast={id:key,x:0,z:0,level,seed:r.seed,radius:reach(level),age:0,turbulence:r.turbulence,
    impact:ULTIMATE_IMPACT,duration:ULTIMATE_DURATION}
  // The catalog numbers LOD from the closest view. Survival numbers it
  // from the cheapest representation to the highest detail.
  const lod=Math.max(0,Math.min(r.quality==='eco'?1:2,2-(r.lod??0)))
  const scale=ULTIMATE_DURATION/(r.duration||ULTIMATE_DURATION)
  function sample(t){
    cast.age=t*scale
    stage.sync(cast,lod)
  }
  sample.dispose=stage.dispose
  return sample
}

function frame(s,p){
  const rising=spell(s).key==='pillar'
  const travel=s.viewMode==='normal'?0:Math.min(1,travelGain(s))
  const u=smooth((p-contact+.04)/(rising?.125:.2))
  const angle=Math.PI/4+(.16-.29*u)*travel
  const gather=(1-u)*travel
  const elevation=rising?.31+.05*gather:.51-.23*gather
  const y=rising?3.24-1.78*gather:1.37+.53*gather
  const framing=reach(s.ultimateLevel??strength.default)/reach(strength.default)
  const distance=(rising?14.1-5.15*gather:11.2-2.78*gather)*Math.max(1,framing,s.girth??1,s.stretch??1)
  const radius=distance*Math.cos(elevation)
  return {eye:[radius*Math.sin(angle),y+distance*Math.sin(elevation),radius*Math.cos(angle)],
    aim:[0,y,0],lens:42,bank:0,rush:0,half:distance*Math.tan(21*Math.PI/180),fitAspect:1.2,reach:17.5}
}

const camera={story:true,rail:true,frame,overview:s=>frame({...s,viewMode:'normal'},0),
  shots:s=>s.phases??[[0,'Establish']],cuts:()=>[]}
export default definePackRuntime({key:'ultimates',
  kinds:[defineRuntime({kind:'ultimates',render,camera,loopRestart:true})]})
