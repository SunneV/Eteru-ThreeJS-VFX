import {cameraOf,runtimeReady} from '../core/registry.js'
import {onRoll,inSource} from './retime.js'

// Display refresh and pose sampling are separate clocks.
export function poseRate(s){
  const fps=!s.cadence||s.cadence==='auto'?(s.style==='toon'?15:0):Number(s.cadence)
  return Number.isFinite(fps)?fps:0
}
export function sampleTime(s,t){
  const fps=poseRate(s)
  return fps>0?Math.floor(t*fps+1e-7)/fps:t
}

// Sample the contact pose after quantizing to avoid freezing a frame early.
// The camera keeps its own time. Compress only the remaining animation so
// the last pose still lands on the end of the edited clip.
export function effectTime(s,t,rate=s.rate){
  const pose=sampleTime(s,t)
  const track=runtimeReady()&&cameraOf(s).impactTrack?.(s,rate)
  if(!track?.hold)return pose
  const d=s.duration||1,at=track.at*d
  if(pose<at-1e-10||pose>=d)return pose
  const end=inSource(s,onRoll(s,track.at)+track.hold)*d
  return at+Math.max(0,pose-end)*(d-at)/(d-end)
}
