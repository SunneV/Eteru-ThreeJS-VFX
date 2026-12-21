import {ULTIMATE_DURATION,ULTIMATE_IMPACT} from '../../packs/ultimates/timing.js'
import {angelImpact,angelDuration} from './flight.js'

export {ULTIMATE_DURATION,ULTIMATE_IMPACT,ULTIMATE_WAVE_TIME,ultimateWave} from '../../packs/ultimates/timing.js'

// Seconds on the cinematic clock, before the simulation slowdown.
const beats={
  angel:{impact:angelImpact,duration:angelDuration},
  meteors:{impact:2.32,duration:4.03},
  gravity:{impact:2.06,duration:3.72},
  pillar:{impact:ULTIMATE_IMPACT,duration:ULTIMATE_DURATION}
}

export function ultimateTiming(id){
  return beats[id]??beats.pillar
}
