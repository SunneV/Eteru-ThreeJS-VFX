import {formatNumber,t} from '../i18n/runtime.js'
import {SHRINE_RADIUS} from './districts.js'
import {restoreCharge} from './damage.js'
import {heal} from './entities.js'

export const SHRINE_SECONDS=3
export const BLESSING_TIME=1.34

// The district stream reuses wall objects. Only the world-space site ID
// survives a round trip, so a blessing consumes that site for this run.
export function tendShrine(run,dt){
  if(run.blessing){
    run.blessing.age+=dt
    if(run.blessing.age>=BLESSING_TIME)run.blessing=null
  }
  const last=run.shrineAt
  run.shrineAt=null
  for(const w of run.shrines){
    const dx=w.x-run.x,dz=w.z-run.z
    if(dx*dx+dz*dz>SHRINE_RADIUS**2)continue
    run.shrineAt=w.id
    if(run.spentShrines.has(w.id)||run.hp<=0||run.bossDefeated)break
    if(last!==w.id)run.shrineTime=0
    if(run.dash||run.cast)return
    run.shrineTime=Math.min(1,run.shrineTime+dt/SHRINE_SECONDS)
    run.mist?.emitField(w.x,w.z,SHRINE_RADIUS,-.94,1.08,.46)
    if(run.shrineTime<1-1e-8)return
    run.shrineTime=0
    run.spentShrines.add(w.id)
    run.blessing={id:w.id,x:w.x,z:w.z,age:0}
    const before=run.ultimaCharge,hp=run.hp
    if(hp>=run.maxHp)run.sanctuary++
    else heal(run,run.maxHp*.25)
    restoreCharge(run,22)
    run.fx?.cue('restore')
    run.fx?.ring(w.x,w.z,SHRINE_RADIUS*1.35,'#84ffe4')
    run.mist?.emitImpulse(w.x,w.z,-dx,-dz,SHRINE_RADIUS*1.34,1.64,.8,1.22,.47)
    const gains=[]
    if(hp>=run.maxHp)gains.push(t('survivalHud.protected'))
    if(run.hp>hp)gains.push(t('survival.hp',{value:'+'+formatNumber(Number((run.hp-hp).toFixed(1)))}))
    if(run.ultimaCharge>before)gains.push(t('survivalHud.ultimateGain',{amount:Math.round(run.ultimaCharge-before)}))
    run.notify?.(t('survivalHud.shrine')+' · '+gains.join(' · '))
    return
  }
  run.shrineTime=0
}
