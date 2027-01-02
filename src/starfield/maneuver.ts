import {moduleTime} from './damage.js'
import {clamp} from './tactics.js'

// All three timers run on the simulation clock. A/D taps and shallow
// stick input remain precise. Releasing is required for another burn.
export const jetDuration=1.45
export const jetRecovery=5.5
export const turnGain=.73

export function maneuver(unit,input,dt){
  const direction=Math.abs(input)>.7?Math.sign(input):0
  if(!direction||direction!==unit.jetSide){
    unit.jetHeld=0
    unit.jetSide=direction
    unit.jetArmed=true
  }
  unit.jetWait=Math.max(0,unit.jetWait-dt)
  const usable=!moduleTime(unit,'drive')&&!unit.inbound
  if(direction&&usable){
    unit.jetHeld+=dt
    if(unit.jetArmed&&unit.jetHeld>=.105&&!unit.jetWait){
      unit.jetArmed=false
      unit.jetWait=jetDuration+jetRecovery
      unit.jetBurn=direction
    }
  }
  const time=unit.jetWait-jetRecovery
  if(!usable||unit.jetBurn!==direction||time<=0)unit.jetBurn=0
  const peak=clamp(Math.min((jetDuration-time)/.17,time/.3),0,1)
  unit.jetTurn=unit.jetBurn*peak*peak*(3-2*peak)
}
