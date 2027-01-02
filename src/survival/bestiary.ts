import {ENEMIES,WAVES} from './data.js'
import {wardRules} from './enemyWard.js'
import {elitePatterns,phases} from './patterns.js'

export const species=Object.keys(ENEMIES)

export function enemyHealth(def,wave,seconds){
  const growth=1+.205*(wave-1)+Math.max(0,seconds-138)*.0065
  return Math.round(def.hp*(def.isBoss?1:growth))
}

export function enemySpeed(def,seconds){
  return def.speed*(1+Math.min(.55,seconds/440))
}

const count=n=>Number.isSafeInteger(n)&&n>0?n:0
export interface Discovery {seen:number,kills:number,read?:boolean}
export function records(saved,run?){
  const merged:Record<string,Discovery>={}
  const current=run&&!run.practice&&!run.receipt?run.bestiary:null
  for(const id of species){
    const old=saved?.[id],live=current?.[id]
    const seen=count(old?.seen)+count(live?.seen)
    if(!seen)continue
    const kills=Math.min(seen,count(old?.kills)+count(live?.kills))
    merged[id]={seen,kills,read:old?.read===true||live?.read===true}
  }
  return merged
}

export function debut(id){
  const wave=WAVES.find(w=>w.eliteType===id||w.bossType===id||w.pool.includes(id==='mini_slime'?'slime':id))
  const time=wave.eliteType===id?wave.eliteAt:wave.bossType===id?wave.bossAt:wave.start
  const def=ENEMIES[id]
  const actions=def.isBoss?phases.flatMap(p=>p.patterns):elitePatterns[id]||
    (def.ranged?['orb']:def.splits?['split']:def.bodyType==='pawn'?['lunge']:['chase'])
  return {wave,time,hp:enemyHealth(def,wave.index,time),speed:enemySpeed(def,time),
    ward:wardRules[id],actions:[...new Set<string>(actions)]}
}
