import {EVOLUTIONS,PASSIVES,WEAPONS} from './data.js'
import {changedStats} from './stats.js'
import {previewBuild} from './upgrades.js'
import {ultimateTiming,ULTIMATE_WAVE_TIME} from './ultimateFx/timing.js'
import {CHAIN_RANGE} from './melee.js'

export const number=value=>Number(value.toFixed(2))
export const clock=sec=>String(Math.floor(sec/60)).padStart(2,'0')+':'+String(Math.floor(sec%60)).padStart(2,'0')
export const percent=v=>Math.min(100,Math.max(0,100*v))+'%'

export function skillInfo(run,id){
  const p=run.profiles[id]
  const def=WEAPONS[id]||p
  if(!def)return null
  const name=p.evolved?EVOLUTIONS[id].name:def.name
  const accent=p.element?.accent||def.accent||'#77e7e1'
  const description=p.traps&&p.evolved?'Leave one extra shade. Repeated arrows hit twice as hard and stun longer.':p.traps||p.returning||p.orders?run.hero.summary:id==='dash'?p.description+(p.element?' '+p.element.description:' Hold to aim, release to travel.')
    :p.evolved?EVOLUTIONS[id].description:def.description
  const metrics={}
  if(id==='ultimate'){
    const timing=ultimateTiming(p.id)
    metrics.Impact=number(timing.impact)+' s'
    metrics.Film=number(timing.duration)+' s'
    metrics.Sweep=number(ULTIMATE_WAVE_TIME)+' s'
  }
  if(id==='dash'){
    metrics.Walls=p.gate?'Pass through':'Blocked'
    metrics.Enemies=p.transfer?'Pass through':'Blocked'
    if(p.aftershock){
      metrics.Landing=number(p.aftershock.damage)+' dmg'
      metrics.Shockwave=number(p.aftershock.range)+' m'
      metrics.Launch=number(p.aftershock.force)+'×'
    }
    if(p.undertow){
      metrics.Departure=number(p.undertow.damage)+' dmg'
      metrics.Vortex=number(p.undertow.range)+' m'
      metrics.Pull=number(p.undertow.force)+'×'
    }
    if(p.collapse){
      metrics.Collapse='2 × '+number(p.collapse.damage)
      metrics.Rings=number(p.collapse.range)+' m'
      metrics.Impulse=number(p.collapse.force)+'×'
      metrics.Delay=number(p.collapse.delay)+' s'
    }
  }
  if(p.cycle)metrics.Cooldown=number(p.cycle)+' s'
  if(p.layers)metrics['Shells × hits']=p.layers+' × '+p.integrity
  if(p.count)metrics[id==='orbit'?'Shuriken':id==='aura'?'Sweeps':id==='moon_crown'?'Jewels':'Shots']=String(p.count)
  if(p.relays)metrics.Relays=p.relays+' × '+number(p.jump)+' m'
  if(p.slowMult)metrics.Slow=Math.round((1-p.slowMult)*100)+'%'
  if(p.interval&&id!=='slash')metrics.Spacing=number(p.interval)+' s'
  if(p.orders){
    metrics.Bearers=String(p.orders)
    metrics.Charge=number(p.relay)+' m'
    metrics.Trample=number(p.ram)+' dmg'
    metrics.Shrapnel=number(p.fragment)+' dmg'
  }
  if(p.breaker)metrics['Vs ward']=number(p.breaker)+'×'
  if(p.eclipse)metrics.Eclipse=number(p.damage*p.eclipse)+' dmg'
  if(p.ramp)metrics['Per hit']='+'+number(100*p.ramp)+'%'
  if(p.window)metrics['Dash window']=number(p.window)+' s'
  if(p.repeat)metrics['Repeat hit']=number(p.repeat)+'×'
  if(p.strikes)metrics.Cuts=String(p.strikes)
  if(p.damage)metrics[id==='dash'?'Trail tick':id==='ultimate'?'Boss damage':'Damage']=String(number(p.damage))
  if(p.cooldown)metrics[p.layers?'One charge':id==='orbit'?'Hit interval':'Cooldown']=number(p.cooldown)+' s'
  if(p.range)metrics.Range=number(p.range)+' m'
  if(p.distance)metrics.Distance=number(p.distance)+' m'
  if(p.angleDeg)metrics[id==='bolt'?'Fan':'Arc']=number(p.angleDeg)+'°'
  if(p.release)metrics.Release=number(p.release)+' s'
  if(p.targets!=null)metrics.Lock=p.targets?String(p.targets):'Scatter'
  if(p.pierce!=null)metrics.Pierce=String(p.pierce)
  if(p.radius)metrics.Radius=number(p.radius)+' m'
  if(p.blast)metrics.Blast=number(p.blast)+' m'
  if(p.pushback){
    metrics.Blast=number(p.radius+p.pushback)+' m'
    metrics.Push=number(p.breakForce)+'×'
  }
  if(p.traps){
    metrics.Shades=String(p.traps)
    metrics.Linger=number(p.linger)+' s'
    metrics.Trigger=number(p.trip)+' m'
    metrics.Detonation=number(p.trapDamage)+' dmg'
  }
  if(p.refund)metrics['Dash refund']=number(p.refund)+' s'
  if(p.returning)metrics.Return='2 × '+Math.round(p.returning*100)+'%'
  if(p.shatter)metrics.Shatter=number(p.shatter)+' m'
  if(p.chill)metrics.Chill=Math.round(p.chill*100)+'%'
  if(p.ignite)metrics.Burn=number(p.damage*.22)+'/s'
  if(id==='lightning')metrics.Jumps=p.jumps+' × '+CHAIN_RANGE+' m'
  if(p.charge)metrics.Charge=number(p.charge)+'×'
  if(p.tick)metrics.Tick=number(p.tick)+' s'
  if(p.delay)metrics.Delay=number(p.delay)+' s'
  if(p.invulnerable)metrics.Immunity=number(p.invulnerable)+' s'
  if(p.incantation)metrics.Cast=number(p.incantation)+' s'
  if(p.windup)metrics.Windup=number(p.windup)+' s'
  if(p.duration)metrics.Duration=number(p.duration)+' s'
  if(p.swingDuration)metrics.Swing=number(p.swingDuration)+' s'
  if(p.speed)metrics.Speed=number(p.speed)+(id==='orbit'?' rad/s':' m/s')
  if(p.element)metrics.Trail=number(p.trailDuration)+' s'
  return {name,description,accent,metrics,level:p.level,icon:id==='ultimate'?p.id:id}
}

export function compare(run,choice,next=previewBuild(run,choice)){
  const id=choice.target
  if(PASSIVES[id]){
    return changedStats(run.stats,next.stats)
  }
  const info=skillInfo(next,id)
  if(!info)return []
  const before=run.profiles[id]?skillInfo(run,id).metrics:{}
  const out=[]
  for(const [key,value] of Object.entries(info.metrics)){
    if(value!==before[key])out.push([key,before[key],value])
  }
  if(choice.traitId)out.unshift(['Rank',choice.level,choice.nextLevel])
  return out
}

export function evolutionHint(run,id){
  if(!EVOLUTIONS[id]||run.evolved[id])return ''
  const {name,level,partner}=EVOLUTIONS[id]
  return name+' · Lv '+level+' + '+PASSIVES[partner].name+(run.passives[partner]?' ✓':'')
}
