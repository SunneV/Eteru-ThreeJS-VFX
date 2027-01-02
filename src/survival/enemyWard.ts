export const WARD_FLASH=.36
export const WARD_BREAK=.47
const round=n=>Math.round(n*100)/100

// The damage pool is distinct from HP. Excess damage breaks through the
// last panel, so heavy strikes and critical hits never lose their payoff.
export function raiseWard(e,health,recharge=0){
  e.ward=e.wardMax=Math.ceil(health)
  e.wardDelay=recharge
  e.wardTimer=0
  e.wardRadius=e.radius+(e.isBoss?.65:e.isElite?.47:.36)
  e.wardFlash=0
  e.wardBurst=0
  e.wardAngle=0
}

export const wardRules={
  skeleton:{share:.38,from:3},
  cultist:{share:.32,from:4,recharge:7},
  elite_skeleton:{share:.26},
  elite_oracle:{share:.19,recharge:8.5}
}

export function assignWard(run,e,showcase=false){
  const rule=wardRules[e.archetype]
  if(!rule)return
  if(rule.from&&!showcase){
    if(run.waveIndex<rule.from)return
    const chance=Math.min(.47,.19+.058*(run.waveIndex-3))
    const roll=e.phase/(2*Math.PI)
    if(e.archetype==='cultist'?roll<1-chance*.7:roll>=chance)return
  }
  raiseWard(e,e.maxHp*rule.share,rule.recharge)
}

export function hurtRadius(e){
  return e.ward>0?e.wardRadius:e.radius
}

export function updateWard(run,e,dt){
  if(!e.wardMax)return
  e.wardBurst=Math.max(0,e.wardBurst-dt)
  e.wardFlash=Math.max(0,e.wardFlash-dt)
  if(e.ward>0||!e.wardDelay||e.wardTimer<=0)return
  e.wardTimer-=dt
  if(e.wardTimer>0)return
  e.ward=e.wardMax
  run.mist?.emitImpulse(e.x,e.z,0,0,e.wardRadius*1.52,.79,0,1.1,.23)
}

export function hitWard(run,e,amount,dx,dz){
  const absorbed=Math.min(e.ward,amount)
  e.ward=round(e.ward-absorbed)
  const broken=e.ward<=0
  e.wardFlash=WARD_FLASH
  e.wardAngle=Math.atan2(-dx,-dz)
  if(broken){
    e.wardBurst=WARD_BREAK
    e.wardTimer=e.wardDelay
    run.mist?.emitImpulse(e.x,e.z,dx,dz,e.wardRadius*1.76,1.32,.42,-1.7,.28)
  }
  run.fx?.ward?.(e,broken)
  return absorbed
}
