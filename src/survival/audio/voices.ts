import {clamp} from '../../core/ballistics.js'
import {lcg} from '../../core/rng.js'
import {createPickupPhrase,pickupSounds} from './pickups.js'
import {events,worldLimit} from './events.js'

const slowed=bus=>bus!=='menu'&&bus!=='ultimate'&&bus!=='pickup'

export function createVoices(ctx,mixer){
  const next=lcg(31995)
  const clips=new Map(),deadlines=new Map(),groups=new Map(),voices=new Set<{bus:string,source:AudioBufferSourceNode,rate:number,level:GainNode,panner:StereoPannerNode,slots:{count:number}}>()
  let speed=1,worldCount=0

  function add(name,buffer){
    if(!clips.has(name))clips.set(name,{takes:[],index:0,until:0})
    clips.get(name).takes.push(buffer)
  }

  const xp=createPickupPhrase()
  pickupSounds(ctx,add)

  function play(id,name,pan,pitch){
    const sample=clips.get(name)
    if(!sample)return false
    const t=ctx.currentTime,recipe=events[id],group=recipe.group,bus=group.bus
    if(!groups.has(group))groups.set(group,{count:0,until:0})
    const slots=groups.get(group)
    if(slots.count>=group.limit||slots.until>t||(deadlines.get(id)||0)>t)return true
    if(bus==='world'&&(worldCount>=worldLimit||sample.until>t))return true
    deadlines.set(id,t+recipe.interval)
    slots.until=t+group.gap
    // An area explosion and its first contact often refer to the same take.
    sample.until=t+.055
    const buffer=sample.takes[sample.index++%sample.takes.length]
    const variation=id==='xp'?xp.next(t):slowed(bus)?.971+next()*.058:1
    const rate=(Number.isFinite(pitch)?clamp(pitch,.55,1.55):1)*recipe.rate*variation
    const amplitude=recipe.gain/Math.sqrt(1+.55*slots.count)/(id==='xp'?variation:1)
    if(bus==='action')mixer.duck()
    const source=ctx.createBufferSource(),level=ctx.createGain(),panner=ctx.createStereoPanner()
    panner.pan.value=Number.isFinite(pan)?clamp(pan,-.88,.88):0
    level.gain.setValueAtTime(0,t)
    level.gain.linearRampToValueAtTime(amplitude,t+.0015)
    source.buffer=buffer
    source.playbackRate.value=rate*(slowed(bus)?speed:1)
    source.connect(panner).connect(level).connect(mixer.inputs[bus])
    const voice={source,panner,level,rate,bus,slots}
    source.onended=()=>release(voice)
    slots.count++
    if(bus==='world')worldCount++
    voices.add(voice)
    source.start()
    return true
  }

  function release(voice){
    if(!voices.delete(voice))return
    voice.slots.count--
    if(voice.bus==='world')worldCount--
    voice.source.onended=null
    voice.source.disconnect()
    voice.panner.disconnect()
    voice.level.disconnect()
  }
  function slowmo(amount){
    speed=1-.29*amount
    for(const {bus,source,rate} of voices){
      if(slowed(bus))source.playbackRate.setTargetAtTime(rate*speed,ctx.currentTime,.065)
    }
  }
  function silence(keepMenu=false){
    xp.reset()
    const t=ctx.currentTime
    for(const voice of voices){
      if(keepMenu&&voice.bus==='menu')continue
      voice.level.gain.setTargetAtTime(0,t,.009)
      voice.source.stop(t+.055)
    }
  }
  function dispose(){
    for(const voice of voices){
      voice.source.stop()
      release(voice)
    }
    clips.clear()
    deadlines.clear()
    groups.clear()
  }
  return {add,play,slowmo,silence,dispose}
}
