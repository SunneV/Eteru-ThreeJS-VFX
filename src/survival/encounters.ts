import {isZone,prepareZone,releaseZone,TRACE_TIME} from './countZones.js'
import {formatNumber,t} from '../i18n/runtime.js'
import {worldName} from './words.js'
import {inviteCount} from './count/arrival.js'
import {landEnemy} from './launch.js'
import {frostTick} from './conditions.js'
import {castTime,elitePatterns,phases} from './patterns.js'
import {advancePhase,advanceTides,releaseTide,startTide} from './count.js'
import {updateWard} from './enemyWard.js'
import {sat} from '../combat/math.js'
import {TAU,separateWalls,wallContact} from './arena.js'
import {danger} from './abilities.js'
import {hit,hurt} from './damage.js'
import {ENEMIES,waveForTime} from './data.js'
import {spawnChest,spawnEnemy} from './entities.js'
import {shootEnemy} from './projectiles.js'
import {shieldReach} from './combatFx/limits.js'

const enemyWake={radius:0.51,clear:0.56,baseHeat:0.04,runHeat:0.14}
const heavyWake={radius:1.04,clear:0.8,baseHeat:0.21,runHeat:0.27}

export function intensity(wave,time){
  const u=sat((time-wave.start)/(wave.end-wave.start))
  return Math.sin(Math.PI*sat(u/0.93))**1.65
}

function spawnAtEdge(run,id,angle,dist){
  return spawnEnemy(run,id,run.x+Math.sin(angle)*dist,run.z+Math.cos(angle)*dist)
}

function nextWave(run,wave){
  run.waveIndex=wave.index
  run.wave=wave
  run.announced=false
  run.breather=false
  if(!wave.bossType){
    run.notify?.(worldName(wave.label))
    run.fx?.cue('wave')
  }
}

function approach(run,wave){
  const time=wave.eliteAt??wave.bossAt
  if(!time||run.announced||run.elapsed<time-3)return
  const id=wave.eliteType||wave.bossType
  if(run.elapsed<time){
    if(!run.warning){
      run.warning=ENEMIES[id].name
      run.fx?.cue('warning')
    }
    return
  }
  if(wave.bossType?!inviteCount(run,id):!spawnAtEdge(run,id,run.rng()*TAU,10.5))return
  run.warning=null
  run.announced=true
  if(!run.arrival)run.notify?.(worldName(ENEMIES[id].name))
}

function treasure(run,type,period){
  const count=run.chests.reduce((sum,c)=>sum+Number(!c.opened&&c.chestType===type),0)
  if(count<2){
    const a=run.rng()*TAU
    spawnChest(run,type,run.x+Math.sin(a)*9.4,run.z+Math.cos(a)*9.4)
  }
  run.chestTimers[type]=period
}

export function director(run,dt){
  const wave=waveForTime(run.elapsed)
  if(wave!==run.wave)nextWave(run,wave)
  if(run.bossDefeated)return
  approach(run,wave)
  if(run.arrival)return
  run.pressure=wave.bossAt?.58:intensity(wave,run.elapsed)
  for(const key in run.chestTimers){
    run.chestTimers[key]-=dt
    if(run.chestTimers[key]<=0)treasure(run,key,key==='gold'?52:43)
  }
  run.spawnTimer-=dt
  const remaining=wave.end-run.elapsed
  if(remaining<8){
    if(!run.breather){
      run.breather=true
      run.wavesCleared=wave.index
      const payout=Math.round((26+wave.index*4)*run.stats.greed)
      run.waveBonus+=payout
      run.runCoins+=payout
      run.notify?.(t('survivalHud.secured',{count:formatNumber(payout)}))
      run.fx?.cue('reward')
      for(const p of run.pickups)if(p.xp||p.value)p.magnetized=true
      for(const e of run.enemies)if(!e.isElite){e.slow=4;e.slowMult=0.51}
    }
    return
  }
  if(run.spawnTimer>0)return
  const pressure=run.pressure
  const cap=wave.minAlive+Math.round((wave.maxAlive-wave.minAlive)*pressure)
  if(run.enemies.length>=cap)return
  run.spawnTimer=wave.spawnInterval*(1.42-0.64*pressure)
  const angle=run.rng()*TAU
  for(let i=0;i<wave.batch&&run.enemies.length<cap;i++){
    const id=wave.pool[Math.floor(run.rng()*wave.pool.length)]
    const bearing=angle+i*(wave.index%2===0?0.17:2.41)
    spawnAtEdge(run,id,bearing,10.5+run.rng()*2.9)
  }
}

function fan(run,e,count,spread){
  for(let i=0;i<count;i++){
    const a=e.teleAngle+(i/(count-1)-0.5)*spread
    shootEnemy(run,e,a,e.isBoss?6.6:5.7)
  }
}

function releaseSpecial(run,e){
  const x=e.teleX,z=e.teleZ
  e.recovery=e.isBoss?.55-.085*e.stage:1.05
  if(e.zone)releaseZone(run,e)
  else if(e.action==='tide')releaseTide(run,e)
  else if(e.action==='hunt'){
    for(let i=-1;i<=1;i++)shootEnemy(run,e,e.teleAngle+i*0.83,4.35+(e.stage||0)*.46+i*0.66,0.38,true)
  }else if(e.action==='cage'){
    for(let i=0;i<8;i++){
      const a=i/8*TAU
      danger(run,e.name,x+Math.sin(a)*3.54,z+Math.cos(a)*3.54,1.31,0.82+i*0.055,2,'hex')
    }
    danger(run,e.name,x,z,2.4,1.48,3,'hex')
  }else if(e.action==='rain'){
    for(let i=0;i<5;i++){
      const a=i*TAU/5,d=i===0?0:3.85
      danger(run,e.name,x+Math.sin(a)*d,z+Math.cos(a)*d,2.64,1+i*0.14,3)
    }
  }else if(e.action==='fault'){
    for(let i=1;i<=5;i++){
      danger(run,e.name,e.x+Math.sin(e.teleAngle)*i*1.72,e.z+Math.cos(e.teleAngle)*i*1.72,1.18,0.12*i,2,'quake')
    }
  }else if(e.action==='fan')fan(run,e,e.isBoss?11+e.stage*2:7,2.62)
  else if(e.action==='dive'){
    e.x=x;e.z=z;e.lift=0
    run.mist?.emitImpulse(x,z,0,0,e.teleRadius,2.6,0,2.8)
    run.fx?.blast(x,z,e.teleRadius)
    if(Math.hypot(run.x-x,run.z-z)<e.teleRadius)hurt(run,e.damage,e.name,0,0)
  }else if(e.action==='sweep'){
    danger(run,e.name,e.x,e.z,e.teleRadius,0.14,3,'quake')
  }else{
    e.lungeTimer=0.32
    e.lungeSpeed=e.teleRadius/e.lungeTimer
    run.mist?.emitImpulse(e.x,e.z,Math.sin(e.teleAngle),Math.cos(e.teleAngle),3.7,1.38,0.9,1.1)
  }
  e.castTimer=0.35
}

function warn(run,e,angle,action){
  e.teleAngle=angle
  e.action=action
  e.teleX=run.x;e.teleZ=run.z
  e.castTimer=0.45
  e.windup=e.windupMax=castTime(action,e.isElite,e.stage)
  e.teleRadius=({charge:6.5,fault:8.6,sweep:3.8,cage:3.5,dive:3.25,fan:7,hunt:6,rain:3})[action]||1.72
  if(action==='tide')startTide(e)
  else if(isZone(action))prepareZone(e)
  e.teleCd=e.isBoss?phases[e.stage].interval:e.isElite?4.05:3.7
  if(e.isElite)run.fx?.cue('windup')
}

function move(run,e,dt,d,angle){
  e.vx=e.vz=0
  if(e.stun>0)return
  if(e.windup>0){
    e.windup=Math.max(0,e.windup-dt)
    if(e.action==='dive'){
      const u=1-e.windup/e.windupMax
      e.lift=Math.sin(Math.PI*u)*3.45
      const step=Math.min(1,dt/(e.windup+dt))
      e.x+=(e.teleX-e.x)*step
      e.z+=(e.teleZ-e.z)*step
    }
    if(!e.windup)releaseSpecial(run,e)
    return
  }
  if(e.lungeTimer>0){
    e.lungeTimer-=dt
    e.vx=e.lungeSpeed*Math.sin(e.teleAngle)
    e.vz=e.lungeSpeed*Math.cos(e.teleAngle)
    return
  }
  if(e.recovery>0)return
  e.angle=angle
  if(e.teleCd<=0){
    if(e.isElite&&d<13){
      const actions=e.isBoss?phases[e.stage].patterns:elitePatterns[e.archetype]
      warn(run,e,angle,actions[e.pattern++%actions.length])
      return
    }
    if(e.ranged&&d<10.5){
      shootEnemy(run,e,angle)
      e.teleCd=e.fireRate
      e.castTimer=0.45
    }else if((e.archetype==='zombie'||e.archetype==='skeleton')&&d<2.32){
      warn(run,e,angle,'lunge')
      return
    }
  }
  const ease=.84+.16*sat(run.elapsed/42)
  const mult=e.isBoss?phases[e.stage].pace*e.slowMult:e.slowMult
  const pace=e.speed*ease*mult*(e.isElite&&d>11?1.8:1)
  let a=angle
  if((e.ranged||e.archetype==='elite_oracle')&&d<8.5)a+=d<4.8?2.55:1.25
  if(e.archetype==='bat')a+=Math.sin(e.phase+run.elapsed*3.1)*0.43
  if(e.bodyType!=='bat'&&wallContact(run.walls,e.x,0,e.z,e.x+Math.sin(a),0,e.z+Math.cos(a),e.radius*0.65)<1){
    a+=e.id%2?1.28:-1.28
  }
  e.vx=pace*Math.sin(a)
  e.vz=pace*Math.cos(a)
}

function conditions(run,e,dt){
  e.prevX=e.x;e.prevZ=e.z
  updateWard(run,e,dt)
  e.flash=Math.max(0,e.flash-dt)
  e.hpTrail=Math.max(e.hp,e.hpTrail-dt*e.maxHp*1.6)
  e.stun=Math.max(0,e.stun-dt)
  e.orbitCd-=dt
  e.teleCd-=dt
  e.recovery-=dt
  e.contactCd-=dt
  e.castTimer-=dt
  frostTick(e,dt)
  if(e.burnTimer>0){
    e.burnTimer-=dt
    e.burnTick-=dt
    if(e.burnTick<=0){
      e.burnTick=0.6
      hit(run,e,e.burnSource,e.burnDps*0.6,0,0,0)
    }
    if(e.burnTimer<=0)e.burnDps=0
  }
}

function separate(run,e,index,dt){
  if(e.lift>0)return
  for(let j=0;j<index;j++){
    const other=run.enemies[j]
    if(other.commanded||other.frozen>0)continue
    const dx=e.x-other.x,dz=e.z-other.z
    const radius=(e.radius+other.radius)*0.88
    const d2=dx*dx+dz*dz
    if(d2>=radius*radius||other.lift>0)continue
    const dist=Math.sqrt(d2)
    const amount=(radius-dist)*Math.min(0.5,dt*16)
    const nx=dist>0?dx/dist:1,nz=dist>0?dz/dist:0
    e.x+=nx*amount;e.z+=nz*amount
    other.x-=nx*amount;other.z-=nz*amount
  }
  if(e.bodyType!=='bat')separateWalls(run.walls,e,e.radius*0.65)
}

function collide(run,e){
  if(e.stun>0||e.windup>0||e.contactCd>0||e.lift>0.1)return
  const dx=e.x-run.x,dz=e.z-run.z
  const r=e.radius+(run.shieldHits?shieldReach(run.shieldRadius):0.39)
  if(dx*dx+dz*dz>=r*r)return
  const result=hurt(run,e.damage,e.name,dx,dz,e)
  if(result!=='immune')e.contactCd=0.84
}

// A grounded Count is solid. Leave room to see the player after a dive
// without interrupting the indicated landing point or a travelling dash.
function contactSpace(run,e,dx,dz){
  if(e.lift>0||e.lungeTimer>0||run.dash||run.cast)return
  const gap=e.radius+.34
  let x=e.x-run.x,z=e.z-run.z
  const d=Math.hypot(x,z)
  if(d>=gap)return
  if(d<.001){x=-dx;z=-dz}
  if(Math.abs(x)+Math.abs(z)<.001)x=z=-1
  const scale=gap/Math.hypot(x,z)
  e.x=run.x+x*scale
  e.z=run.z+z*scale
  separateWalls(run.walls,e,e.radius*.65)
}

export function advanceEnemies(run,dt){
  advanceTides(run,dt)
  for(let i=run.enemies.length-1;i>=0;i--){
    const e=run.enemies[i]
    if(e.hp>0)conditions(run,e,dt)
    if(e.isBoss){
      if(e.zone?.released){
        e.zone.age+=dt
        if(e.zone.age>=TRACE_TIME)e.zone=null
      }
      if(!e.zone)advancePhase(run,e)
    }
    if(e.hp<=0){run.enemies.splice(i,1);continue}
    // The decree owns this unit's motion, collisions and contact damage.
    // Conditions still tick, including fire that can end a charge early.
    if(e.commanded)continue
    if(e.airborne>0){landEnemy(run,e,dt);continue}
    if(e.frozen>0)continue
    const dx=run.x-e.x,dz=run.z-e.z
    const d=Math.hypot(dx,dz)
    if(d>25){
      const a=run.rng()*TAU
      e.x=run.x+14*Math.sin(a);e.z=run.z+14*Math.cos(a)
      e.windup=e.lift=e.lungeTimer=0
      if(e.zone)e.zone=null
      continue
    }
    move(run,e,dt,d,Math.atan2(dx,dz))
    e.x+=(e.vx+e.kx)*dt
    e.z+=(e.vz+e.kz)*dt
    const drag=Math.exp(-dt*7.8)
    e.kx*=drag;e.kz*=drag
    separate(run,e,i,dt)
    run.mist?.emitActor(e.prevX,e.prevZ,e.x,e.z,e.vx+e.kx,e.vz+e.kz,e.isElite?heavyWake:enemyWake)
    collide(run,e)
    if(e.isBoss)contactSpace(run,e,dx,dz)
  }
}
