import {label,t} from '../i18n/runtime.js'
import hudText from '../i18n/en/survivalHud.js'
import {openSegments} from './dashGround.js'
import {pulse} from './shockwaves.js'
import {echoDash} from './volleys/lunar.js'
import {DASH_HOLD,DASH_LEVELS} from './data.js'
import {discContact,separateWalls,wallContact} from './arena.js'
import {sat} from '../combat/math.js'

export const MAX_TRAILS=6
const walkWake={radius:0.72,clear:0.88,baseHeat:0.11,runHeat:0.20}
const rushWake={radius:0.96,clear:1.15,baseHeat:0.32,runHeat:0.56}

// Map screen-relative input into the camera's diagonal ground plane.
export function readMovement(input,keys){
  const right=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
  const down=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
  const norm=Math.hypot(right+down,down-right)||1
  input.x=(right+down)/norm
  input.z=(down-right)/norm
}

export function readStick(input,stick){
  const n=Math.hypot(stick.dx,stick.dy)
  const scale=Math.min(1,Math.max(0,(n-5)/38))/(Math.SQRT2*n||1)
  input.x=(stick.dx+stick.dy)*scale
  input.z=(stick.dy-stick.dx)*scale
}

// A swipe of this many CSS pixels is a dash of full length.
const SWIPE_FULL=72
export function aimSwipe(run,swipe){
  const {input,profiles}=run,{dx,dy}=swipe
  const n=Math.hypot(dx,dy)||1,reach=Math.min(1,n/SWIPE_FULL)*profiles.dash.distance/(Math.SQRT2*n)
  input.touch=input.hasPointer=true
  input.tx=run.x+(dx+dy)*reach
  input.tz=run.z+(dy-dx)*reach
}

export const dashTransfer=level=>DASH_LEVELS[level-1].transfer
export const usesGate=dash=>!!dash&&!!DASH_LEVELS[dash.level-1].gate

function enemyContact(run,bx,bz){
  let t=Infinity
  const {x,z}=run
  for(const e of run.enemies){
    if(e.hp<=0||e.commanded||e.lift>1.3)continue
    // A mob already touching the hero must still allow an escape away from it.
    if((e.x-x)*(bx-x)+(e.z-z)*(bz-z)<=0)continue
    t=Math.min(t,discContact(x,z,bx,bz,e.x,e.z,e.radius+.34))
  }
  return t
}

export function dashProgress(dash){
  const u=sat(dash.age/dash.duration)
  const transfer=dashTransfer(dash.level)
  if(transfer)return Number(u>=transfer)
  return u*(2-u)
}

function destination(run,preview){
  const p=run.profiles.dash
  const {x,z,input}=run
  // A finger points at the ground from the first moment, a mouse button has
  // to be held: a quick click keeps dashing where the hero runs.
  const trace=input.hasPointer&&(input.touch||run.holdTime>=DASH_HOLD)
  let dx=trace?input.tx-x:input.x,dz=trace?input.tz-z:input.z
  if(dx*dx+dz*dz<0.0001){
    const towardPointer=input.hasPointer&&!trace
    dx=towardPointer?input.tx-x:Math.sin(run.aimAngle)
    dz=towardPointer?input.tz-z:Math.cos(run.aimAngle)
  }
  const len=Math.hypot(dx,dz)||1
  const dist=trace?Math.min(p.distance,Math.max(0.65,len)):p.distance
  preview.ax=x
  preview.az=z
  preview.bx=x+dx/len*dist
  preview.bz=z+dz/len*dist
  const wall=wallContact(run.walls,x,0,z,preview.bx,0,preview.bz,.4,p.gate)
  const first=p.gate?wallContact(run.walls,x,0,z,preview.bx,0,preview.bz,.4):wall
  const enemy=p.transfer?Infinity:enemyContact(run,preview.bx,preview.bz)
  const contact=Math.min(wall,enemy)
  const t=contact>=1?1:Math.max(0,contact-.008/dist)
  preview.blocked=contact>=1?null:wall<=enemy?hudText.wall:hudText.enemy
  preview.valid=dist*t>.16
  preview.bx=x+(preview.bx-x)*t
  preview.bz=z+(preview.bz-z)*t
  preview.crossing=!!p.gate&&first<t
  preview.extension=p.extension||0
  preview.aftershock=p.aftershock
  preview.undertow=p.undertow
  preview.collapse=p.collapse
  preview.level=p.level
  preview.element=p.element?.id||null
  preview.radius=p.radius
  return preview
}

export function prepareDash(run){
  if(run.dashCharges<=0||run.dash||run.arrival||run.cast||run.dashPreview)return false
  run.holdTime=0
  run.dashPreview=destination(run,{})
  return true
}

export function releaseDash(run){
  if(!run.dashPreview)return false
  const dash=run.dashPreview
  run.dashPreview=null
  if(run.holdTime<DASH_HOLD)destination(run,dash)
  if(!dash.valid){
    run.notify?.(t('survivalHud.inTheWay',{obstacle:label('survivalHud',dash.blocked)}))
    return false
  }
  const p=run.profiles.dash
  Object.assign(dash,{id:run.nextId++,age:0,duration:p.duration,damage:p.damage,
    life:p.element?p.trailDuration:0.64,nextTick:0})
  dash.segments=openSegments(run.walls,dash)
  if(dash.element)dash.lastTouch=new Map()
  run.dash=dash
  echoDash(run)
  pulse(run,dash.ax,dash.az,'undertow',dash.undertow,dash.element)
  if(run.dashes.length>=MAX_TRAILS)run.dashes.shift()
  run.dashes.push(dash)
  run.dashCharges--
  run.invuln=Math.max(run.invuln,p.invulnerable)
  run.fx?.dash(dash)
  run.mist?.emitImpulse(run.x,run.z,dash.bx-run.x,dash.bz-run.z,1.3+p.distance*0.34,1.5,0.82,1.2)
  return true
}

function travel(run,dt){
  const d=run.dash
  const before=dashProgress(d)
  d.age+=dt
  const t=dashProgress(d)
  run.x=d.ax+(d.bx-d.ax)*t
  run.z=d.az+(d.bz-d.az)*t
  if(dashTransfer(d.level)){
    run.vx=run.vz=0
    if(t>before){
      run.mist?.emitImpulse(run.x,run.z,d.bx-d.ax,d.bz-d.az,2.1+d.radius*1.6,1.65,0.35,-1.7)
      run.fx?.arrival(d)
      // Account for the exact point of transfer within the simulation tick.
      const offset=dt-(d.age-d.duration*dashTransfer(d.level))
      pulse(run,d.bx,d.bz,'aftershock',d.aftershock,d.element,offset)
      if(d.collapse){
        pulse(run,d.ax,d.az,'collapse',d.collapse,d.element,offset)
        pulse(run,d.bx,d.bz,'collapse',d.collapse,d.element,offset)
      }
    }
  }else{
    run.vx=(run.x-run.prevX)/dt
    run.vz=(run.z-run.prevZ)/dt
  }
  if(d.age>=d.duration){
    run.dash=null
    run.vx=run.vz=0
  }
}

export function advanceMovement(run,dt){
  run.prevX=run.x
  run.prevZ=run.z
  const {input,stats,dash}=run
  if(run.dashCharges<stats.dashCharges){
    run.dashTimer+=dt
    if(run.dashTimer>=run.profiles.dash.cooldown){
      run.dashTimer=0
      run.dashCharges++
    }
  }
  if(dash)travel(run,dt)
  else{
    const damp=1-Math.exp(-dt*(input.x||input.z?26:32))
    run.vx+=(input.x*stats.moveSpeed-run.vx)*damp
    run.vz+=(input.z*stats.moveSpeed-run.vz)*damp
    run.x+=run.vx*dt
    run.z+=run.vz*dt
    separateWalls(run.walls,run,0.4)
  }
  if(run.dashPreview){
    run.holdTime+=dt
    destination(run,run.dashPreview)
  }
  if(!dash||!dashTransfer(dash.level)){
    run.mist?.emitActor(run.prevX,run.prevZ,run.x,run.z,run.vx,run.vz,dash?rushWake:walkWake)
  }
}
