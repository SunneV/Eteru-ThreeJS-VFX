import {smooth} from '../../combat/math.js'
import {scoreLead} from './timing.js'

// Enemy actors are detached from collision before the pulse. No phantom
// kills, XP or gold. Earned loot and unopened chests survive the cutscene.
export function clearArena(run){
  const crowd=run.enemies.splice(0)
  for(const list of [...run.threats,run.falling,run.floaters,run.healPulses,
    run.beams,run.aetherWaves,run.fireOrbs,run.needles,run.magicArrows,
    run.swings,run.dashes,run.pulses,run.furrows,run.amber,run.crowns,
    run.wardBlades,run.lunar,run.shades])list.length=0
  run.afterimage=run.basic=run.dashPreview=null
  run.comboRemaining=0
  run.reap.active=false
  run.sigils={}
  run.selected.clear()
  run.linked.clear()
  run.fx?.reset?.(true)
  run.mist?.emitImpulse(run.x,run.z,0,0,15,2.1,0,-1.23,.84)
  run.fx?.cue('dismiss')
  run.spawnTimer=7.5
  return crowd
}

export function silence(run,c){
  if(!c.crowd)return
  if(c.age>=scoreLead){
    c.crowd=null
    return
  }
  for(const e of c.crowd){
    const delay=Math.min(.48,.044*Math.hypot(run.x-e.x,run.z-e.z))
    const k=smooth((c.age-delay)/.39)
    e.size=1-k
    e.lift=k*1.35
    e.flash=k>.18?1:0
    e.tumble=-k*.7
    if(k>=1)e.hp=0
  }
}
