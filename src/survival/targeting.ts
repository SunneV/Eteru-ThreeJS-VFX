import {discContact,nearest,wallContact} from './arena.js'
import {WAVE_Y} from './beamFx/profile.js'
import {hurtRadius} from './enemyWard.js'
import {ORB_HEIGHT} from './combatFx/limits.js'

// Segment tests are shared by projectiles and the manual aim guide.
export function firstContact(run,shot,x,y,z,skip=null){
  const r=shot.radius
  let t=wallContact(run.walls,shot.x,shot.y,shot.z,x,y,z,r)
  let target=null
  for(const list of run.collisionLists){
    for(const e of list){
      if(e.hp<=0||e.barrierBroken||skip?.has(e.id))continue
      const time=discContact(shot.x,shot.z,x,z,e.x,e.z,hurtRadius(e)+r)
      if(time>=t)continue
      if(shot.y+(y-shot.y)*time>e.radius*1.8+1.08+r+(e.lift||0))continue
      t=time
      target=e
    }
  }
  shot.targetHit=target
  return t
}

const direct=new Set(['orb','bolt','beam','wave','furrows','meteor'])
const guided=new Set(['needles','lightning','moonstep','amber'])

// The mouse belongs to the starter slot, including any evolution of it.
// Never infer that slot from acquisition order or an open reward preview.
export function manualAim(run,id){
  return id===run.hero.startWeapon&&run.input.hasPointer
}

function selectEnemy(run,p,aimed){
  let target=null,score=Infinity
  const x=aimed?run.input.tx:run.x,z=aimed?run.input.tz:run.z
  for(const e of run.enemies){
    if(e.hp<=0||e.commanded||(e.x-run.x)**2+(e.z-run.z)**2>p.range**2)continue
    const weight=aimed?0:e.ward>0?3:e.isBoss?2:e.isElite?1:0
    const cost=(e.x-x)**2+(e.z-z)**2-weight*p.range**2
    if(cost<score){target=e;score=cost}
  }
  return target||nearest(run,run.x,run.z,p.range)
}

export function crownTarget(run,p){
  return selectEnemy(run,p,manualAim(run,'moon_crown'))
}

// Radial starters keep their 360° protection. Steering pushes the
// centre of their reach forward, never the character or the barrier.
export function updateAttackCenter(run,p,dt){
  const center=run.attackCenter
  const steer=manualAim(run,run.hero.startWeapon)?p.range*.245:0
  const k=1-Math.exp(-dt*22)
  center.x+=(Math.sin(run.aimAngle)*steer-center.x)*k
  center.z+=(Math.cos(run.aimAngle)*steer-center.z)*k
}

export function manualShot(run,id){
  return manualAim(run,id)&&direct.has(id)
}

export function castTarget(run,id,p){
  if(id==='moon_crown')return crownTarget(run,p)
  if(manualAim(run,id)&&guided.has(id))return selectEnemy(run,p,true)
  if(!manualShot(run,id))return nearest(run,run.x,run.z,p.range)
  const point=run.cursorTarget
  const d=id==='meteor'?Math.min(p.range,Math.hypot(run.input.tx-run.x,run.input.tz-run.z)):p.range
  point.x=run.x+Math.sin(run.aimAngle)*d
  point.z=run.z+Math.cos(run.aimAngle)*d
  return point
}

export function aimGuide(run,id,p,guide){
  const end=castTarget(run,id,p)
  if(end!==run.cursorTarget)return end
  if(id==='wave'||id==='beam'){
    const y=id==='wave'?WAVE_Y:1.04
    const t=Math.min(1,wallContact(run.walls,run.x,y,run.z,end.x,y,end.z,id==='wave'?.12:p.radius))
    guide.x=run.x+(end.x-run.x)*t
    guide.z=run.z+(end.z-run.z)*t
    return guide
  }
  if(id==='meteor'){
    guide.x=end.x
    guide.z=end.z
    return guide
  }
  guide.x=run.x
  guide.z=run.z
  guide.y=id==='orb'?ORB_HEIGHT:1.04
  guide.radius=p.radius
  const t=Math.min(1,firstContact(run,guide,end.x,guide.y,end.z))
  guide.x+=(end.x-guide.x)*t
  guide.z+=(end.z-guide.z)*t
  return guide
}

export function sweepDirection(run,id){
  if(id===run.hero.startWeapon)return run.aimAngle
  const sigil=run.sigils[id]
  if(sigil?.strength>0)return sigil.angle
  const enemy=nearest(run,run.x,run.z,run.profiles[id].range)
  return enemy?Math.atan2(enemy.x-run.x,enemy.z-run.z):Math.atan2(run.vx,run.vz)
}

export function guideAngle(run,id){
  if(id==='slash')return run.swings.at(-1)?.angle??sweepDirection(run,id)
  if(id==='aura')return sweepDirection(run,id)
  if(id!=='wave'&&id!=='furrows')return id===run.hero.startWeapon?run.aimAngle:0
  const e=castTarget(run,id,run.profiles[id])
  return e?Math.atan2(e.x-run.x,e.z-run.z):id===run.hero.startWeapon?run.aimAngle:0
}
