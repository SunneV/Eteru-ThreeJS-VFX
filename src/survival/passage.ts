import {beat} from './cinematic.js'
import {smooth} from '../combat/math.js'
import {playableStage} from './data.js'

const {PI,SQRT1_2}=Math
const approach=7.1,walkTime=2.3,walkStart=1.77
const wake={radius:.66,clear:.84,baseHeat:.1,runHeat:.27}
export const heading=PI/4
export const hallYaw=heading+PI
export const hallAxis=-approach*SQRT1_2
export const gateAxis=hallAxis*.5
export const passageTime=6.92
export const crossing=walkStart+walkTime/2
export const riftCues={rend:1.04,cross:crossing,closeRift:5.31}

function perform(c,t){
  const alert=beat(t,.46,.74,.87)*(1-beat(t,1.21,1.78))
  const glance=beat(t,4.42,4.96)*(1-beat(t,5.25,5.76))
  const turn=beat(t,1.12,1.97,.94)
  c.turn=turn
  c.yaw=c.from+(heading-c.from)*turn
  c.blink=.89*beat(t,.41,.5)*(1-beat(t,.5,.61))+
    .78*beat(t,5.38,5.45)*(1-beat(t,5.45,5.55))
  c.narrow=alert+.72*glance
  // The head checks the door over one shoulder, leads the torso into the
  // turn, then follows a last gust over the other shoulder on the far side.
  const glanceAtLens=hallYaw-.18-c.from
  const shoulder=beat(t,.94,1.36)
  c.look=glanceAtLens*alert*(1-shoulder)-.71*shoulder*(1-beat(t,1.38,1.95))+.54*glance
  c.nod=.16*alert-.11*beat(t,.81,1.12)*(1-turn)-.13*glance+.06*beat(t,5.38,5.63)*(1-beat(t,5.63,6))
  c.tilt=-.075*alert+.134*Math.sin(turn*PI)-.12*glance
  c.open=beat(t,1.04,2.1,1.14)*(1-beat(t,4.97,5.88,1.24))
  c.gust=-7.6*beat(t,1.29,1.77)*(1-beat(t,1.78,2.86))+
    6.4*beat(t,3.04,3.75)*(1-beat(t,3.76,4.61))+
    8.1*beat(t,5.21,5.57)*(1-beat(t,5.58,6.32))
  c.lift=beat(t,5.49,passageTime,1.08)
  c.veil=beat(t,4.67,5.14)*(1-beat(t,5.94,6.51))
}

// The two floors occupy one coordinate system. The door is half way
// along the path and the last stride ends exactly at the playable spawn.
export function leaveHall(run,portrait,stageId){
  run.airTime=portrait.airTime
  run.aimAngle=heading
  run.entry={stage:playableStage(stageId),age:0,x:hallAxis,z:hallAxis,v:0,travel:0,from:portrait.aimAngle}
  perform(run.entry,0)
}

export function approachChapter(run,dt){
  const c=run.entry
  const was=c.age
  const t=c.age=Math.min(passageTime,was+dt)
  const previous=c.x
  const stride=(t-walkStart)/walkTime
  c.travel=smooth(stride)
  c.x=c.z=hallAxis*(1-c.travel)
  c.v=stride>0&&stride<1?-hallAxis*6*stride*(1-stride)/walkTime:0
  perform(c,t)
  run.stepTime=0
  run.airTime+=dt
  const {mist,fx}=run
  for(const cue in riftCues)if(was<riftCues[cue]&&t>=riftCues[cue])fx?.cue(cue)
  if(was<5.64&&t>=5.64)mist?.emitImpulse(gateAxis,gateAxis,1,1,5.1,1.73,.54,1.84,.49)
  if(mist){
    mist.emitActor(previous,previous,c.x,c.z,c.v,c.v,wake)
    mist.emitField(gateAxis,gateAxis,3.8,.24*Math.abs(c.gust)-.71*c.open,1.24*c.open,.44*c.open)
    mist.emitLight(gateAxis,1.04,gateAxis,4.2,c.stage.rift[1],1.43*c.open)
    mist.emitLight(c.x,.62,c.z,3.8,run.hero.accent,.68)
    mist.step(dt,c.x,c.z,run.airTime)
  }
  if(t>=passageTime)run.entry=null
}
