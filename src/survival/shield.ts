import {layerRadius} from './combatFx/limits.js'

export function syncShield(run){
  const p=run.profiles.shield_parry
  if(!p)return
  run.shieldLayers=Math.ceil(run.shieldHits/p.integrity)
  run.shieldLayersMax=p.layers
  run.shieldIntegrity=run.shieldHits?((run.shieldHits-1)%p.integrity+1)/p.integrity:0
  run.shieldRadius=layerRadius(p.radius,run.shieldLayers,p.layers)
  run.shieldPct=1-run.shieldCd/p.cooldown
}

export function advanceShield(run,dt){
  const p=run.profiles.shield_parry
  if(!p)return
  if(run.shieldHits<p.maxHits){
    run.shieldCd=Math.max(0,run.shieldCd-dt)
    if(run.shieldCd<=0){
      run.shieldHits++
      run.shieldCd=run.shieldHits<p.maxHits?p.cooldown:0
      run.fx?.cue('restore')
      run.mist?.emitImpulse(run.x,run.z,0,0,p.radius,0.82,0,-0.5)
    }
    syncShield(run)
  }
  if(run.shieldHits)run.mist?.emitField(run.x,run.z,run.shieldRadius,0.46,0.22,0.1)
}
