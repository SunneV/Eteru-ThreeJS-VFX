import {smooth} from '../combat/math.js'

// Shift the fastest part of a move without a cut in velocity at either end.
export function beat(t,start,end,bias=1){
  const u=Math.max(0,Math.min(1,(t-start)/(end-start)))
  return smooth(u/(u+bias*(1-u)))
}
