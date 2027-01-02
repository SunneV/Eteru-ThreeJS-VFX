import {classes} from './classes.js'
import {poseOf} from './stance.js'
import {stream} from '../math.js'
import {isCapital} from './finale.js'
import {choosePilot} from './heroShots.js'

const {min,max}=Math

// Cut once at the muzzle flash, then let an escort finish a continuous
// crossing. Short duels retain their single continuous tracking shot.
export function cutPlan(plan,shots,pilots=[]){
  const {config:c,units,left,right,rate}=plan
  const tactic=poseOf(c)
  const duration=plan.duration*rate
  const first=shots.first
  const origin=units[first.origin],target=units[first.target]
  const lead=left[0],victim=right[0],size=classes[lead.key].mass
  const sortie=tactic==='raid'||tactic==='pincer'||tactic==='orbit'
  const rocks=tactic==='belt'
  const {crescent}=shots
  const capital=tactic==='broadside'||size>=1.9
  const regular=duration>=6.8&&tactic!=='duel'
  if(!(sortie||rocks||regular))return []
  const rand=stream(c.seed,952)
  const hand=rand()>.5?1:-1
  const take=[]
  const cut=(type,start,end,ship,goal,sign=hand,more?)=>{
    if(end-start<.95)return false
    return take.push({type,start,end,ship,goal,sign,angle:rand()-.5,...more})
  }
  const fire=shots.launch+min(.19,first.flight*rate*.23)
  const finish=shots.finish
  const end=finish?.time??duration
  const fallen=finish?.loss?units[finish.target]:null
  const grave=fallen&&isCapital(fallen.key)?fallen.destroyed*rate-.42:0
  const last=grave||(finish?.loss?finish.burn-1.42:min(duration-2.11,end-1.24))
  const safe=min(last,lead.destroyed*rate-.19,victim.destroyed*rate-.19)
  // The camera stays with a dying flagship until her sections have parted.
  // A short rest before the fatal hit joins this take: she still fights in it.
  const bury=(until,early=grave)=>grave&&cut('doom',max(grave-early<1.7?min(early,grave):grave,take.at(-1)?.end??0),until,fallen,fallen.left?victim:lead,hand,{core:fallen.core*rate})
  if(safe<fire+1.25){
    if(sortie||rocks)return []
    bury(duration)
    return take
  }
  if(rocks){
    cut('launch',0,fire,lead,victim,1)
  }else if(capital){
    const line=regular&&!crescent&&!sortie
    let deck=plan.entry?.966:0
    if(line&&fire-deck>1.4)deck=max(1.2,fire-1.3)
    if(line)cut('shoulder',0,deck,lead,victim)
    cut(crescent?'crescent':'battery',deck,fire,lead,victim,tactic==='broadside'?1:hand)
  }else{
    cut('launch',0,fire,lead,victim,hand)
  }
  if(crescent){
    // Give the opposing tower room to answer before climbing into the
    // top view that exposes the carrier's true wingspan.
    const start=shots.hit+.941
    const reply=plan.batteries.find(b=>b.origin===victim.id&&b.target===lead.id&&b.contact*rate>start+.68)
    let change=start
    if(reply&&safe-start>=4.37){
      change=min(safe-2.1,max(start+1.99,reply.contact*rate+.883))
      cut('reverse',start,change,victim,lead,1)
    }
    cut('crane',change,safe,lead,victim,1)
    bury(duration)
    return take
  }
  if(!(rocks||sortie)){
    // Stay with a real second salvo during long exchanges. An escort
    // crossing the centerline is a stronger cue than an empty wide shot.
    let start=shots.hit+.88
    // A fighter leads the eye through the crossfire before the next volley.
    const dive=min(start+2.1,safe),pilot=dive-start>1.2&&choosePilot(plan,pilots,start,dive)
    if(pilot){
      cut('chase',start,dive,lead,victim,hand,{pilot})
      start=dive
    }else if(units.length>2&&dive-start>1.3&&classes[victim.key].mass>1.3){
      cut('pass',start,dive,victim,lead)
      start=dive
    }
    if(safe-start>(start===dive?1.3:2.19)){
      const volley=plan.batteries.find(b=>b.round>0&&b.contact*rate>start+.43&&
        b.launch*rate<safe-.24&&units[b.origin].destroyed*rate>safe&&units[b.target].destroyed*rate>safe)
      if(volley)cut('exchange',start,safe,units[volley.origin],units[volley.target],hand)
    }
    if(grave)bury(duration,max(start,take.at(-1)?.end??0))
    else if(!finish?.loss&&(capital||units.length>2&&tactic!=='wing'&&tactic!=='intercept')){
      // No ship was lost: finish behind the flagship that held the line.
      const host=capital&&classes[victim.key].mass>1.3?victim:lead
      const foe=host===lead?victim:lead,from=max(safe,take.at(-1)?.end??0)
      const turn=duration-from>3?from+.52*(duration-from):duration
      cut('shoulder',from,turn,host,foe)
      cut('pass',turn,duration,host,foe)
    }
    return take
  }
  const turn=min(safe,max(fire+1.35,shots.hit+.73))
  cut('crossfire',fire,turn,origin,target,1)
  const wing=left.filter(u=>classes[u.key].mass<=1.3&&u.index%2===1&&u.destroyed*rate>safe)
  if(rocks){
    cut('dodge',turn,safe,lead,victim)
  }else if(wing.length){
    const escort=wing[Math.floor(rand()*wing.length)]
    const high=escort.index%4===3?1:-1
    const divide=safe-turn>5.3?turn+.53*(safe-turn):safe
    cut('run',turn,divide,escort,victim,high)
    cut('return',divide,safe,escort,victim,high)
  }else{
    // The lead fighter dives under the formation. Stay on that side of
    // the deck so a climbing wingman cannot sweep across the lens.
    cut('return',turn,safe,lead,victim,size<=1.3?-1:hand)
  }
  if(grave&&fallen.core*rate+2.1<duration-.4)bury(fallen.core*rate+2.1)
  return take
}
