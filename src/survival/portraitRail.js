import {HEROES} from './heroes/catalog.js'
import {hallAxis} from './passage.js'
import {portraitPose} from './camera.js'

const {SQRT1_2,PI,sin}=Math
const slots=new Map(HEROES.map(({id},index)=>[id,index]))
const duration=.68

// The destination always owns the portal's coordinates. The previous actor
// and lens start one bay away, so the two characters stay planted in 3D.
export function portraitTrip(from,to,aspect){
  const direction=Math.sign(slots.get(to.hero.id)-slots.get(from.hero.id))
  const span=direction*Math.max(3.85,Math.min(6.7,aspect*1.82+.8))
  return {from,span,age:0,blend:0,swell:0,offset:-span,arc:0,
    x:hallAxis+span*SQRT1_2,z:hallAxis-span*SQRT1_2}
}

export function advancePortrait(trip,dt,expedite=false){
  trip.age=Math.min(duration,trip.age+dt*(expedite?1.85:1))
  const p=trip.age/duration
  trip.blend=p*p*(3-2*p)
  trip.swell=sin(PI*p)**2
  trip.offset=(trip.blend-1)*trip.span
  trip.arc=sin(2*PI*trip.blend)*Math.sign(trip.span)
  return p===1
}

export function createPortraitRail(view){
  const {fx,rig,mist}=view
  let shown,wanted
  function moveTo(next){
    const from=shown
    shown=next
    shown.elapsed=shown.airTime=from.elapsed
    shown.aimAngle=portraitPose(shown)
    if(from.hero===next.hero){
      shown.trip=from.trip
      fx.progress(shown)
    }else{
      shown.trip=portraitTrip(from,next,rig.camera.aspect)
      fx.beginPortrait(shown)
    }
  }
  function select(next){
    wanted=next
    if(!shown||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
      shown=next
      view.reset('portrait',next)
    }else if(!shown.trip||shown.hero===next.hero)moveTo(next)
  }
  function clear(){
    if(shown)shown.trip=null
    shown=wanted=null
  }
  function frame(dt,departing){
    const trip=shown.trip
    if(trip&&advancePortrait(trip,dt,departing||wanted!==shown)){
      shown.trip=null
      fx.endPortrait()
      if(wanted!==shown)moveTo(wanted)
    }
    const state=shown
    state.elapsed+=dt
    state.airTime=state.elapsed
    state.stepTime=dt
    state.aimAngle=portraitPose(state)
    const pan=state.trip
    const weight=pan?.blend??1
    if(pan){
      mist.emitField(pan.x,pan.z,2.7,.32,.6,.16)
      mist.emitLight(pan.x,.66,pan.z,3.8,pan.from.hero.accent,.68*(1-weight))
    }
    mist.emitField(state.x,state.z,2.7,.32,.6,.16)
    mist.emitLight(state.x,.66,state.z,3.8,state.hero.accent,.68*weight)
    mist.step(dt,state.x,state.z,state.elapsed)
    return state
  }
  return {select,clear,frame,get moving(){return !!shown?.trip}}
}
