import {formatNumber,t} from '../i18n/runtime.js'
import {damage,heroText,itemText,level as shortLevel,metres,seconds,skillText,speed} from './words.js'
import {EVOLUTIONS,PASSIVES,WEAPONS} from './data.js'
import {changedStats} from './stats.js'
import {previewBuild} from './upgrades.js'
import {ultimateTiming,ULTIMATE_WAVE_TIME} from './ultimateFx/timing.js'
import {CHAIN_RANGE} from './melee.js'

export const number=value=>formatNumber(Number(value.toFixed(2)))
export const clock=sec=>String(Math.floor(sec/60)).padStart(2,'0')+':'+String(Math.floor(sec%60)).padStart(2,'0')
export const percent=v=>Math.min(100,Math.max(0,100*v))+'%'

export function skillInfo(run,id){
  const p=run.profiles[id]
  const def=WEAPONS[id]||p
  if(!def)return null
  const name=skillText(p.evolved?EVOLUTIONS[id].name:def.name)
  const accent=p.element?.accent||def.accent||'#77e7e1'
  const description=p.traps&&p.evolved?t('survivalBuild.phantomBenefit'):
    p.traps||p.returning||p.orders?heroText(run.hero.summary):
    id==='dash'?skillText(p.description)+' '+(p.element?skillText(p.element.description):t('survivalBuild.dashGuide')):
    skillText(p.evolved?EVOLUTIONS[id].description:def.description)
  const metrics:Record<string,string|number>={}
  if(id==='ultimate'){
    const timing=ultimateTiming(p.id)
    metrics.Impact=seconds(number(timing.impact))
    metrics.Film=seconds(number(timing.duration))
    metrics.Sweep=seconds(number(ULTIMATE_WAVE_TIME))
  }
  if(id==='dash'){
    metrics.Walls=p.gate?t('survivalStats.passThrough'):t('survivalStats.blocked')
    metrics.Enemies=p.transfer?t('survivalStats.passThrough'):t('survivalStats.blocked')
    if(p.aftershock){
      metrics.Landing=damage(number(p.aftershock.damage))
      metrics.Shockwave=metres(number(p.aftershock.range))
      metrics.Launch=number(p.aftershock.force)+'×'
    }
    if(p.undertow){
      metrics.Departure=damage(number(p.undertow.damage))
      metrics.Vortex=metres(number(p.undertow.range))
      metrics.Pull=number(p.undertow.force)+'×'
    }
    if(p.collapse){
      metrics.Collapse='2 × '+number(p.collapse.damage)
      metrics.Rings=metres(number(p.collapse.range))
      metrics.Impulse=number(p.collapse.force)+'×'
      metrics.Delay=seconds(number(p.collapse.delay))
    }
  }
  if(p.cycle)metrics.Cooldown=seconds(number(p.cycle))
  if(p.layers)metrics['Shells × hits']=p.layers+' × '+p.integrity
  if(p.count)metrics[id==='orbit'?'Shuriken':id==='aura'?'Sweeps':id==='moon_crown'?'Jewels':'Shots']=String(p.count)
  if(p.relays)metrics.Relays=p.relays+' × '+metres(number(p.jump))
  if(p.slowMult)metrics.Slow=Math.round((1-p.slowMult)*100)+'%'
  if(p.interval&&id!=='slash')metrics.Spacing=seconds(number(p.interval))
  if(p.orders){
    metrics.Bearers=String(p.orders)
    metrics.Charge=metres(number(p.relay))
    metrics.Trample=damage(number(p.ram))
    metrics.Shrapnel=damage(number(p.fragment))
  }
  if(p.breaker)metrics['Vs ward']=number(p.breaker)+'×'
  if(p.eclipse)metrics.Eclipse=damage(number(p.damage*p.eclipse))
  if(p.ramp)metrics['Per hit']='+'+number(100*p.ramp)+'%'
  if(p.window)metrics['Dash window']=seconds(number(p.window))
  if(p.repeat)metrics['Repeat hit']=number(p.repeat)+'×'
  if(p.strikes)metrics.Cuts=String(p.strikes)
  if(p.damage)metrics[id==='dash'?'Trail tick':id==='ultimate'?'Boss damage':'Damage']=String(number(p.damage))
  if(p.cooldown)metrics[p.layers?'One charge':id==='orbit'?'Hit interval':'Cooldown']=seconds(number(p.cooldown))
  if(p.range)metrics.Range=metres(number(p.range))
  if(p.distance)metrics.Distance=metres(number(p.distance))
  if(p.angleDeg)metrics[id==='bolt'?'Fan':'Arc']=number(p.angleDeg)+'°'
  if(p.release)metrics.Release=seconds(number(p.release))
  if(p.targets!=null)metrics.Lock=p.targets?String(p.targets):t('survivalStats.scatter')
  if(p.pierce!=null)metrics.Pierce=String(p.pierce)
  if(p.radius)metrics.Radius=metres(number(p.radius))
  if(p.blast)metrics.Blast=metres(number(p.blast))
  if(p.pushback){
    metrics.Blast=metres(number(p.radius+p.pushback))
    metrics.Push=number(p.breakForce)+'×'
  }
  if(p.traps){
    metrics.Shades=String(p.traps)
    metrics.Linger=seconds(number(p.linger))
    metrics.Trigger=metres(number(p.trip))
    metrics.Detonation=damage(number(p.trapDamage))
  }
  if(p.refund)metrics['Dash refund']=seconds(number(p.refund))
  if(p.returning)metrics.Return='2 × '+Math.round(p.returning*100)+'%'
  if(p.shatter)metrics.Shatter=metres(number(p.shatter))
  if(p.chill)metrics.Chill=Math.round(p.chill*100)+'%'
  if(p.ignite)metrics.Burn=t('survival.rate',{value:number(p.damage*.22)})
  if(id==='lightning')metrics.Jumps=p.jumps+' × '+metres(number(CHAIN_RANGE))
  if(p.charge)metrics.Charge=number(p.charge)+'×'
  if(p.tick)metrics.Tick=seconds(number(p.tick))
  if(p.delay)metrics.Delay=seconds(number(p.delay))
  if(p.invulnerable)metrics.Immunity=seconds(number(p.invulnerable))
  if(p.incantation)metrics.Cast=seconds(number(p.incantation))
  if(p.windup)metrics.Windup=seconds(number(p.windup))
  if(p.duration)metrics.Duration=seconds(number(p.duration))
  if(p.swingDuration)metrics.Swing=seconds(number(p.swingDuration))
  if(p.speed)metrics.Speed=id==='orbit'?t('survival.radians',{value:number(p.speed)}):speed(number(p.speed))
  if(p.element)metrics.Trail=seconds(number(p.trailDuration))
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
  return skillText(name)+' · '+shortLevel(level)+' + '+itemText(PASSIVES[partner].name)+(run.passives[partner]?' ✓':'')
}
