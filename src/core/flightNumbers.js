import {takeOf} from './forms.js'

const {sin,PI}=Math

function arrowNoise(seed,sample){
  const value=sin(68.138*sample+seed*.671)*31337.375
  return value-Math.floor(value)
}

// The numbers of one flight: seconds of a clock turn, share of it before the
// contact and the height of the arc.
export function flightNumbers(s){
  const seed=s.seed??s.id
  return {...takeOf(s),period:2.32+arrowNoise(seed,47)*.44,hit:s.earlyContact?.42:.79,arc:1.12+.55*arrowNoise(seed,7)}
}
