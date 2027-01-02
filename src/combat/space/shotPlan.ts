import {sat,smooth,stream} from '../math.js'
import {weaponProfile} from '../../packs/space/catalog.js'
import {classes} from './classes.js'
import {poseOf} from './stance.js'
import {weaponOf} from './command.js'

const {abs,max,min}=Math

// Match a projectile at cruise speed, with a continuous start and stop.
// Both shoulders meet the straight run with a slope of one.
function cruise(u){
  const edge=min(u,1-u)
  if(edge>=.14)return u
  const p=edge/.14,travel=edge*p*(2-p)
  return u<.5?travel:1-travel
}

// Choose a visible consequence of the exchange. A cluster of nearby
// losses carries more weight than the final round of an unrelated gun.
function casualty({units,rate}){
  let selected,score=-Infinity
  const down=units.filter(unit=>Number.isFinite(unit.destroyed))
  for(const unit of down){
    let weight=classes[unit.key].mass+unit.destroyed*rate*.08
    for(const other of down){
      if(unit.left!==other.left||other===unit)continue
      const delay=abs(unit.destroyed-other.destroyed)*rate
      if(delay<.78&&abs(unit.home[2]-other.home[2])<13)weight+=.85*(1-delay)
    }
    if(weight>score){score=weight;selected=unit}
  }
  if(!selected)return null
  return {target:selected.id,time:selected.core*rate,burn:selected.destroyed*rate,loss:true}
}

function reply(plan,first){
  const {rate,batteries,units}=plan
  const left=units[first.origin].left
  let selected,score=-Infinity
  for(const shot of batteries){
    if(shot.round===0)continue
    const time=(shot.strikes.at(-1)??shot.shots.at(-1)).contact*rate
    const response=units[shot.origin].left!==left
    const weight=time+(response ? .69 : 0)+(shot.origin===first.target ? .22 : 0)+shot.flight*rate*.08
    if(weight>score){score=weight;selected={target:shot.target,time,loss:false,shot}}
  }
  return selected
}

// Angles face the firing line from a single hemisphere. In a reverse
// exchange the defender fires back across the same screen axis.
function approach(tactic,key,u){
  const role=classes[key].role
  if(tactic==='broadside')return 'battery'
  if(tactic==='orbit')return u<.26?'bank':'overhead'
  if(tactic==='wing'||tactic==='intercept')return u<.75?'bank':'stern'
  if(role==='carrier'||role==='mothership')return u<.55?'deck':'overhead'
  if(tactic==='evasion')return u<.47?'battery':'overhead'
  if(u<.36)return 'stern'
  return u<.72?'bank':'flank'
}

function course(plan,first,random){
  const unit=plan.units[first.origin],hand=unit.left?1:-1
  const style=approach(poseOf(plan.config),unit.key,random())
  const high=style==='overhead'
  const angle=random()-.5,tilt=random()-.5
  const opening=.31*angle+(style==='battery'?.18:high?.12:-.13)
  const pitch=high?.59:style==='deck'?.39:.35+.21*tilt
  const bank=style==='bank'?3.74:style==='battery'?-2.17:1.75
  const pressure=style==='battery'?-.54:high?-.26:style==='flank'?-.63:-.37
  const axis=pressure+.35*angle
  return {hand,style,opening,pitch,bank,axis,tilt,angle}
}

// All cuts use the unscaled battle clock. A short lance gets a head start
// and keeps more of the formation in frame. A missile accelerates into the
// last third of its run, so the lens holds longer over the launch deck.
export function shotPlan(plan){
  const {rate,batteries,config}=plan
  const random=stream(config.seed,661)
  const flagship=classes[plan.left[0].key]
  const crescent=flagship.mass>2&&flagship.radii[2]>flagship.radii[0]*1.4
  let first=!crescent&&config.returnFire&&random()>.8?batteries[1]:batteries[0]
  const loss=casualty(plan)
  // A fast escort can destroy the target before the flagship's slower
  // missile arrives. In that case follow the volley that took it down.
  if(loss&&loss.burn<first.contact*rate+.26){
    const target=plan.units[loss.target]
    const strike=target.damage.findLast(event=>event.contact<=target.destroyed)
    if(strike)first=batteries[strike.battery]
  }
  const profile=weaponProfile(weaponOf(first.weaponId).variant)
  const missile=profile==='rocket'||profile==='swarm'
  const launch=first.launch*rate,hit=first.contact*rate,flight=first.flight*rate
  const span=smooth((plan.separation-18)/64)
  const fast=1-smooth((flight-.27)/(1.1+.63*span))
  const duration=plan.duration*rate
  const finish=loss??reply(plan,first)
  const end=finish?.time??hit
  const gap=end-hit
  const follow=!!finish&&(finish.loss||gap>2.42)
  const same=follow&&finish.target===first.target&&gap<3.12
  const tail=first.shots.at(-1).contact*rate
  const read=min(.98,.67+(tail-hit)*.68)
  const release=follow?min(hit+read,end-1.42):min(hit+read+.16,duration-1.41)
  const pause=follow?min(1.34,max(1.02,(end-release)*.51)):min(1.53,duration-release)
  const close=follow?max(same?hit+.27:release+pause-.24,end-1.93):duration
  const hold=follow?min(end+(finish.loss ? .92 : .61),duration-1.04):0
  const last=follow?finish.target:first.target
  const start=max(0,launch-1.46)
  return {first,last,launch,hit,fast,span,follow,finish,crescent,course:course(plan,first,random),
    at(sec,frame){
      const enter=smooth((sec-start)/(launch-.32-start))
      const on=plan.entry?enter:.77+.23*enter
      const retreat=smooth((sec-release)/pause)
      const reframe=follow?smooth((sec-close)/max(.26,end-close)):0
      const exit=follow?smooth((sec-hold)/(duration-hold)):retreat
      const primary=on*(1-reframe)*(same?1:1-retreat)
      const u=sat((sec-launch+.036+.42*fast)/(flight+.89*fast+.091))
      const linear=(1-fast)*cruise(u)+fast*smooth(u)
      frame.travel=missile?linear*(.59+.41*linear*linear):linear
      frame.primary=primary
      frame.finish=reframe*(1-exit)
      frame.wide=1-primary-frame.finish
      frame.deck=smooth((sec-launch+1.12)/1.3)
      const releaseDeck=smooth((sec-launch+.51)/.78)
      frame.reach=1-.53*fast*(1-.91*span*(1-releaseDeck))
      frame.exit=exit
      frame.passage=smooth((sec-hit+.18)/1.16)
    }}
}
