import {variationPlan,varyStage} from '../../core/choreography/variation.js'
import {play} from '../../core/choreography/stage.js'
import {outlines} from './insect/outlines.js'
import {launchAt} from './insect/beats.js'
import {body} from './insect/body.js'
import {wings} from './insect/wings.js'
import {scales} from './insect/scales.js'
import {rig} from './insect/flight.js'

export function flightPlan(record,variant){
  return variationPlan(record.seed,561+variant,{size:[.93,1.07],path:[.8,1.2]})
}

export function habitat(stage,own){
  const s=varyStage(stage,own),{record,uniforms}=s
  uniforms.uOrigin={value:record.origin}
  uniforms.uBirth={value:record.birth}
  s.launch=launchAt(record,own)
  uniforms.uLaunch={value:s.launch}
  uniforms.uHeight={value:record.height}
  uniforms.uShed={value:record.shed}
  uniforms.uReturn={value:record.home}
  return s
}

export function setting(group,recipe,record,form){
  return play(group,recipe,record,stage=>{
    const s=habitat(stage,form.plan(recipe.seed))
    const outline=outlines[record.form],motion=rig(s,outline)
    const update=form.world.default(s,motion)
    const thorax=body(s,motion,outline)
    const sails=wings(s,motion)
    const dust=scales(s,motion,form.world.landing)
    const position=[0,0,0]
    function tick(t){
      // Include a guard frame around shader birth and erosion. Avoid
      // transforming the whole insect while only its habitat is visible.
      thorax.visible=t>=record.birth-.04&&t<=record.shed+1.32
      sails.visible=t>=record.birth-.04&&t<=record.shed+1.24
      dust.visible=t>=record.hit-.055&&t<=record.home+.26
      const blend=Math.min(1,(t-record.birth+.6)/.6,(record.home-t)/.8)
      if(blend>0){
        motion.follow(t,position)
        for(let i=0;i<3;i++)s.light.position[i]+=(position[i]-s.light.position[i])*blend
      }
      update?.(t)
    }
    tick.dispose=()=>update?.dispose?.()
    return tick
  })
}
