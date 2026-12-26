import * as T from 'three'
import {stream} from '../math.js'
import {classes} from './classes.js'
import {flightAt,ignitionDelay} from './flight.js'
import {breath,isCapital} from './finale.js'
import {weaponOf} from './command.js'
import {weaponProfile} from '../../packs/space/catalog.js'

export const sampleRate=32000
const nearest=(x,low,high)=>Math.max(low,Math.min(x,high))
const gap={arc:.27,rail:.105,plasma:.159,pass:.22,shear:.45,drive:3.85,jump:.17,ignition:.24,battery:.093,bolt:.064,missile:.102,field:.103,breach:.086,core:.19,fracture:.21,flyby:.69}

// Resolve a reproducible cue sheet against the same events as the image.
// Thin coincident voices, retaining the heaviest hit of each family.
function signature(profile,heavy){
  if(['swarm','rocket','solar'].includes(profile))return 'missile'
  if(['arc','prism','drill'].includes(profile))return 'arc'
  if(['rail','helix','crescent'].includes(profile))return 'rail'
  if(['plasma','pulsar','void'].includes(profile))return 'plasma'
  return heavy?'battery':'bolt'
}

export function battleCues(plan){
  const events=[],random=stream(plan.config.seed,514)
  const p=new T.Vector3(),q=new T.Vector3()
  const {rate,units}=plan
  function cue(id,at,unit,gain,pitch=1,cross=0){
    flightAt(plan,unit,at,p)
    const pan=nearest(p.x/(.83*plan.separation),-.8,.8)
    const distance=1/(1+Math.abs(p.z)*.019)
    events.push({id,at:Math.max(at,0),pan,cross,gain:gain*distance,
      pitch:pitch*(.964+random()*.072)})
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
        cue('shear',unit.core+.24/rate,unit,.7,.86)
      }
      cue('core',unit.core,unit,isCapital(unit.key)?1.5:.9,.99-.1*weight)
    }
    if(!unit.index&&unit.left){
      const start=plan.entry?unit.arrival+.58/rate:0
      for(let t=start;t<Math.min(unit.destroyed,plan.duration);t+=4.13){
        cue('drive',t,unit,.36,.961)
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
          cue('flyby',pass-.34,unit,.48,1.05,Math.sign(d))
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
    if(b.flight>.9/rate&&b.gun%3===0)cue('pass',b.launch+.57*b.flight,source,.41,1.11,source.left?1:-1)
    for(const shot of b.shots){
      const gain=shot.index===0?1:.52
      cue(id,shot.launch,source,(id==='arc'?.28:heavy?.63:.5)*gain,heavy?.925:1.04)
      if(shot.contact>=victim.destroyed)continue
      const first=shot===victim.shots[0],breaks=shot.groupWard.breaks
      if(first||!breaks)cue(breaks?'fracture':'field',shot.contact,victim,(first?.77:.43)*gain)
    }
    for(const hit of b.strikes){
      if(hit.contact<victim.destroyed)cue('breach',hit.contact,victim,hit.index?.43:.74)
    }
  }
  const last=new Map(),sheet=[]
  for(const e of events.sort((a,b)=>a.at-b.at)){
    const index=last.get(e.id),previous=sheet[index]
    if(previous&&e.at-previous.at<gap[e.id]){
      if(e.gain>previous.gain)sheet[index]=e
    }else{
      last.set(e.id,sheet.length)
      sheet.push(e)
    }
  }
  return sheet.sort((a,b)=>a.at-b.at)
}

export function mixBattle(cues,bank,duration){
  const n=Math.ceil(duration*sampleRate)
  const left=new Float32Array(n),right=new Float32Array(n)
  for(const {at,pitch,pan,gain,id,cross} of cues){
    const clip=bank.get(id)
    if(!clip)continue
    const {samples,hz}=clip
    const start=Math.round(at*sampleRate),step=pitch*hz/sampleRate
    const finish=Math.min(n,start+Math.floor((samples.length-1)/step))
    const l=.47*gain*Math.sqrt(1-pan),r=.47*gain*Math.sqrt(1+pan)
    for(let i=start;i<finish;i++){
      const u=(i-start)*step,j=Math.floor(u)
      const envelope=id==='drive'?Math.min(1,(i-start)/14500,(finish-i)/42000):1
      const v=(samples[j]+(samples[j+1]-samples[j])*(u-j))*envelope
      const sweep=cross*nearest((i-start)/(.46*sampleRate)-.72,-.72,.72)
      left[i]+=v*l*(1-sweep)
      right[i]+=v*r*(1+sweep)
    }
  }
  // Common gain and a soft knee retain the stereo image on stacked salvos.
  for(let i=0;i<n;i++){
    const peak=Math.max(Math.abs(left[i]),Math.abs(right[i]))
    const gain=Math.min(1,(n-i-1)/(.14*sampleRate))*1.22/Math.sqrt(1+1.98*peak*peak)
    left[i]*=gain
    right[i]*=gain
  }
  return [left,right]
}
