import {sat} from '../combat/math.js'
import {ambience,loadBank} from './audio/bank.js'
import {events,eventSample} from './audio/events.js'
import {createMixer,isScene} from './audio/mixer.js'
import {createScore} from './audio/music.js'
import {createVoices} from './audio/voices.js'

function browserContext(){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext
  if(Context)return new Context({latencyHint:'interactive'})
}

// The caller owns the gesture. Constructing this controller, changing scenes
// and restoring preferences never touch Web Audio or request an asset.
export function createSurvivalAudio({createContext=browserContext,fetchAsset=globalThis.fetch}={}){
  const pending=new Map(),controller=new AbortController()
  let ctx,mixer,voices,music,ready,loaded=false
  let enabled=true,hidden=false,volume=.8,scoreLevel=.65,mode='play',slow=0

  function setEnabled(value){
    enabled=Boolean(value)
    applyVolume()
  }
  function setVolume(value){
    if(!Number.isFinite(value))return
    volume=sat(value)
    applyVolume()
  }
  function setMusic(value){
    if(!Number.isFinite(value))return
    scoreLevel=sat(value)
    return music?.volume(scoreLevel)
  }
  function background(value){
    hidden=value
    music?.background(value)
    applyVolume()
  }
  function applyVolume(){
    mixer?.level(enabled&&!hidden?volume:0)
    if(!enabled||!volume){
      pending.clear()
      voices?.silence()
    }
  }
  function setScene(value){
    if(!isScene(value)||mode===value)return
    mode=value
    mixer?.scene(mode)
    music?.scene(mode)
    if(mode!=='play'){
      voices?.silence(true)
      for(const [id] of pending)if(events[id].group.bus!=='menu')pending.delete(id)
      setSlowmo(0)
    }
  }
  function setSlowmo(value){
    if(!Number.isFinite(value))return
    const amount=mode==='play'?sat(value):0
    if(slow===amount)return
    slow=amount
    mixer?.slowmo(amount)
    voices?.slowmo(amount)
  }

  function cue(id,pan=0,pitch=1,source?){
    if(!enabled||!volume||!ctx||!Object.hasOwn(events,id))return
    const menu=events[id].group.bus==='menu'
    if(!menu&&mode!=='play')return
    const name=eventSample(id,source)
    if(voices.play(id,name,pan,pitch)||loaded)return
    // At most the freshest cue of each type survives cold starts. Never
    // replay a backlog of an encounter after a slow download.
    let p=pending.get(id)
    if(!p){
      p={}
      pending.set(id,p)
    }
    p.name=name
    p.pan=pan
    p.pitch=pitch
    p.until=ctx.currentTime+(menu?.38:.13)
  }
  function accept(name,buffer){
    if(name===ambience)return mixer.setAmbience(buffer)
    voices.add(name,buffer)
    for(const [id,p] of pending){
      if(p.name!==name)continue
      pending.delete(id)
      if(p.until>=ctx.currentTime)voices.play(id,name,p.pan,p.pitch)
    }
  }
  function unlock(){
    const {signal}=controller
    if(!enabled||signal.aborted)return
    if(!ctx){
      try{
        ctx=createContext()
        if(!ctx)return
        mixer=createMixer(ctx)
        voices=createVoices(ctx,mixer)
        music=createScore(ctx,mixer.music,fetchAsset,signal)
      }catch(error){
        console.warn('Survival audio unavailable',error)
        dispose()
        return
      }
      applyVolume()
      mixer.scene(mode)
      music.scene(mode)
      mixer.slowmo(slow)
      voices.slowmo(slow)
      const sounds=loadBank(ctx,fetchAsset,signal,accept).catch(error=>{
        if(!signal.aborted)console.warn('Survival sound bank unavailable',error)
      }).finally(()=>{
        loaded=true
        pending.clear()
      })
      ready=Promise.all([sounds,music.volume(scoreLevel)])
    }
    // A mobile context can be suspended again after the first gesture.
    if(ctx.state==='suspended'&&!ctx.startRendering)ctx.resume().catch(()=>{})
    return ready
  }
  function dispose(){
    if(controller.signal.aborted)return
    controller.abort()
    pending.clear()
    voices?.dispose()
    music?.dispose()
    mixer?.dispose()
    ctx?.close?.().catch(()=>{})
    ctx=mixer=voices=music=null
  }
  return {unlock,setEnabled,setVolume,setMusic,background,setScene,setSlowmo,cue,dispose,
    warmBoss:()=>music?.warmBoss(),finale:age=>music?.finale(age)}
}
