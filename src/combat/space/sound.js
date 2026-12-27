import * as T from 'three'
import {stream} from '../math.js'
import {classes} from './classes.js'
import {flightAt,ignitionDelay} from './flight.js'
import {breath,isCapital} from './finale.js'
import {weaponOf} from './command.js'
import {weaponProfile} from '../../packs/space/catalog.js'
import {castTakes,clear,nearest,thin} from '../mixer.js'

// How many recordings each voice has, and how close two of them may follow.
export const takes={arc:3,battery:3,bolt:4,breach:4,burst:3,core:2,debris:2,drive:1,field:4,flyby:3,fracture:2,ignition:2,inhale:1,jump:2,missile:3,pass:3,plasma:3,prism:2,rail:3,shear:2,solar:2,swarm:2,void:2}
const gap={arc:.2,prism:.2,rail:.105,plasma:.14,void:.3,solar:.16,swarm:.4,pass:.22,shear:.45,drive:3.85,jump:.17,ignition:.3,battery:.093,bolt:.064,missile:.102,field:.09,breach:.086,core:.25,burst:.12,debris:.8,inhale:.6,fracture:.21,flyby:.69}

// Resolve a reproducible cue sheet against the same events as the image.
// Thin coincident voices, retaining the heaviest hit of each family.
function signature(profile,heavy){
  const own={swarm:'swarm',rocket:'missile',comet:'missile',solar:'solar',arc:'arc',drill:'arc',prism:'prism',
    rail:'rail',helix:'rail',crescent:'plasma',plasma:'plasma',pulsar:'plasma',void:'void'}
  return own[profile]??(heavy?'battery':'bolt')
}
const loudness={arc:.4,prism:.42,swarm:.6,void:.7}

export function battleCues(plan){
  const events=[],random=stream(plan.config.seed,514)
  const p=new T.Vector3(),q=new T.Vector3()
  const {rate,units}=plan
  function cue(id,at,unit,gain,pitch=1,more){
    flightAt(plan,unit,at,p)
    const pan=nearest(p.x/(.83*plan.separation),-.8,.8)
    const distance=1/(1+Math.abs(p.z)*.019)
    events.push({id,at:Math.max(at,0),pan,gain:gain*distance,
      pitch:pitch*(.95+random()*.1),...more})
  }
  for(const unit of units){
    const mass=classes[unit.key].mass,weight=nearest(Math.sqrt(mass),.76,1.63)
    if(plan.entry){
      cue('jump',unit.arrival,unit,.52*weight,1.15-.19*weight)
      const stop=ignitionDelay(mass)
      cue('ignition',unit.arrival+stop/rate,unit,.37*weight,1.21-.25*weight)
    }
    if(Number.isFinite(unit.destroyed)){
      // Blasts walk to the stern, silence for one breath, then the reactor.
      if(isCapital(unit.key)){
        const walk=(unit.core-unit.destroyed)*rate-breath-.12
        for(let k=0;k<4;k++)cue('breach',unit.destroyed+walk*k/3.4/rate,unit,.62+.09*k,.92-.05*k)
        cue('inhale',unit.core,unit,.5,.9,{swell:true,lead:.01})
        cue('burst',unit.core,unit,.9,.72,{lead:.01})
        cue('shear',unit.core+.24/rate,unit,.5,.86,{lead:.01})
        cue('debris',unit.core+1.1/rate,unit,.5,.9)
        cue('core',unit.core,unit,1.35,1.02-.13*weight,{lead:.82})
      }else{
        cue('burst',unit.core,unit,1,1.08-.1*weight,{lead:.45})
        cue('core',unit.core,unit,.42,1.22,{lead:.01})
        cue('debris',unit.core+.4/rate,unit,.3,1.15)
      }
    }
    if(!unit.index&&unit.left){
      const start=plan.entry?unit.arrival+.58/rate:0
      for(let t=start;t<Math.min(unit.destroyed,plan.duration);t+=4.13){
        cue('drive',t,unit,.5,.961,{bed:true})
      }
    }
    if(mass<=1.3&&unit.index<3){
      // A sweep is audible only if the pilot actually passes the enemy.
      const opponent=unit.left?plan.right[0]:plan.left[0]
      let prior=unit.home[0]-opponent.home[0]
      const step=plan.duration/104
      for(let t=step;t<Math.min(unit.destroyed,opponent.destroyed,plan.duration);t+=step){
        flightAt(plan,unit,t,p)
        flightAt(plan,opponent,t,q)
        const d=p.x-q.x
        if(d*prior<0){
          const pass=t-step*d/(d-prior)
          cue('flyby',pass-.34,unit,.5,1.05,{cross:Math.sign(d)})
        }
        prior=d
      }
    }
  }
  for(const b of plan.batteries){
    const source=units[b.origin],victim=units[b.target]
    const profile=weaponProfile(weaponOf(b.weaponId).variant)
    const heavy=classes[source.key].mass>1.3
    const id=signature(profile,heavy)
    if(b.flight>.9/rate&&b.gun%3===0)cue('pass',b.launch+.57*b.flight,source,.36,1.11,{cross:source.left?1:-1})
    for(const shot of b.shots){
      const gain=shot.index===0?1:.52
      cue(id,shot.launch,source,(loudness[id]??(heavy?.66:.48))*(heavy?1.1:1)*gain,heavy?.9:1.06)
      if(shot.contact>=victim.destroyed)continue
      const first=shot===victim.shots[0],breaks=shot.groupWard.breaks
      if(breaks&&first)cue('field',shot.contact,victim,.8*gain,.88,{lead:.01})
      if(first||!breaks)cue(breaks?'fracture':'field',shot.contact,victim,(breaks?.95:first?.74:.4)*gain,1,breaks?{lead:.5}:null)
    }
    for(const hit of b.strikes){
      if(hit.contact<victim.destroyed)cue('breach',hit.contact,victim,hit.index?.36:.8)
    }
  }
  return castTakes(clear(thin(events,gap)),takes,plan.config.seed)
}

