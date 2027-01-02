// Resist crowd control on large bodies. A second cold hit within a
// short window crystallises ordinary foes. Repeated pulses cannot
// refresh a hard freeze, and an amber pool never counts as frost.
export const freezeTime=.91
export function slowEnemy(e,seconds,pace){
  if(e.chestType||e.ward>0)return
  const limit=e.isElite||e.isBoss?.5:.2
  e.slow=Math.max(e.slow,seconds)
  e.slowMult=Math.min(e.slowMult,Math.max(limit,pace))
}

export function chill(e,seconds,pace){
  if(e.chestType||e.ward>0)return
  slowEnemy(e,seconds,pace)
  if(e.isElite||e.isBoss||e.thaw>0||e.commanded)return
  if(e.rime>0){
    e.rime=0
    e.frozen=freezeTime
    e.thaw=freezeTime+.86
    e.stun=Math.max(e.stun,freezeTime)
    e.lungeTimer=0
    e.kx*=.28;e.kz*=.28
  }else e.rime=.69
}

export function frostTick(e,dt){
  if(e.rime>0)e.rime=Math.max(0,e.rime-dt)
  if(e.thaw>0)e.thaw=Math.max(0,e.thaw-dt)
  if(e.frozen>0)e.frozen=Math.max(0,e.frozen-dt)
  if(e.slow>0){
    e.slow=Math.max(0,e.slow-dt)
    if(!e.slow)e.slowMult=1
  }
}
