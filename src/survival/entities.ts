import {enemyHealth,enemySpeed} from './bestiary.js'
import {phases} from './patterns.js'
import {assignWard,raiseWard} from './enemyWard.js'
import {BARRIER_RADIUS,MAX_CHESTS,MAX_ENEMIES,MAX_PICKUPS,TAU,separateWalls} from './arena.js'
import {CHEST_TYPES,ENEMIES,PICKUP_CATEGORIES} from './data.js'

export function spawnEnemy(run,archetype,x,z){
  const def=ENEMIES[archetype]
  if(!def||run.enemies.length>=MAX_ENEMIES)return null
  const hp=enemyHealth(def,run.waveIndex,run.elapsed)
  const e={
    ...def,id:run.nextId++,x,z,prevX:x,prevZ:z,vx:0,vz:0,kx:0,kz:0,lift:0,
    hp,maxHp:hp,hpTrail:hp,speed:enemySpeed(def,run.elapsed),
    angle:0,phase:run.rng()*TAU,flash:0,stun:0,slow:0,slowMult:1,rime:0,frozen:0,thaw:0,airborne:0,loft:0,burnTimer:0,burnDps:0,burnTick:0,
    commanded:false,windup:0,windupMax:0,teleCd:1+run.rng()*0.8,lungeTimer:0,castTimer:0,
    teleAngle:0,teleRadius:0,teleX:0,teleZ:0,pattern:0,action:null,recovery:0,contactCd:0,orbitCd:0
  }
  if(e.isBoss){
    run.boss=e
    e.stage=0
    raiseWard(e,phases[0].ward)
  }else assignWard(run,e)
  separateWalls(run.walls,e,e.radius)
  if(run.arena){
    const entry=run.bestiary[archetype]??={seen:0,kills:0}
    entry.seen++
  }
  run.enemies.push(e)
  return e
}

export function spawnPickup(run,id,x,z){
  const def=PICKUP_CATEGORIES.run.items[id]||PICKUP_CATEGORIES.coin.items[id]
  if(!def)return
  if(run.pickups.length>=MAX_PICKUPS){
    // Merge scattered currencies so large clears never discard experience.
    const dest=run.pickups.find(item=>item.pickupType===id)
    if(dest){
      if(def.xp)dest.xp+=def.xp
      if(def.value)dest.value+=def.value
      dest.magnetized=true
      return dest
    }
    const index=run.pickups.findIndex(item=>!item.xp&&!item.value)
    if(index>=0)run.pickups.splice(index,1)
    else return
  }
  const p={...def,id:run.nextId++,pickupType:id,x,z,phase:run.rng()*TAU,magnetized:false,speed:1.6}
  run.pickups.push(p)
  return p
}

export function spawnChest(run,chestType,x,z){
  if(run.chests.length>=MAX_CHESTS){
    if(chestType!=='elite')return
    const index=run.chests.findIndex(c=>c.chestType!=='elite')
    if(index<0)return
    run.chests.splice(index,1)
  }
  const prices=CHEST_TYPES.gold.costs
  const hp=Math.round(CHEST_TYPES.barrier.barrierHpBase*(1+(run.waveIndex-1)*0.45))
  const chest={
    id:run.nextId++,chestType,x,z,radius:BARRIER_RADIUS,rotY:Math.PI*0.25,
    barrierBroken:chestType!=='barrier',barrierMaxHp:hp,barrierHp:hp,
    cost:chestType==='gold'?prices[Math.min(prices.length-1,run.goldChestsOpened)]:0,
    flash:0,opened:false
  }
  separateWalls(run.walls,chest,1.3)
  run.chests.push(chest)
  return chest
}

export function floater(run,point,key,color,big=false,value=0,count=0){
  if(run.floaters.length>=42)run.floaters.shift()
  // Damage and a shattered ward can be announced by the same hit.
  const last=run.floaters.at(-1)
  const row=last&&last.t<.12&&last.x===point.x&&last.z===point.z?(last.row+1)%3:0
  run.floaters.push({
    id:run.nextId++,x:point.x,y:point.isBoss?3.2:point.isElite?2.75:1.92,z:point.z,
    key,value,count,color,big,row,t:0,dur:big?0.80:0.54
  })
}

export function heal(run,amount){
  if(run.hp>=run.maxHp||run.hp<=0)return
  const gain=Math.min(amount,run.maxHp-run.hp)
  run.hp+=gain
  floater(run,run,'survival.hp','#6effbc',true,Number(gain.toFixed(1)))
  if(run.healPulses.length<8)run.healPulses.push({x:run.x,z:run.z,radius:2.4,t:0,dur:0.62})
  run.mist?.emitField(run.x,run.z,2.4,-1.7,1.3,1)
  run.fx?.cue('heal')
}
