import {arrivalTime,scoreLead} from '../count/timing.js'
import {prepareLoop} from './mixer.js'

export const score={
  title:{file:'windswept-dorian.mp3',overlap:1.72,gain:.49},
  battle:{file:'stormy-polonaise.mp3',overlap:1.573,gain:.56},
  // Rejoin a matching downbeat after the opening three hits on repeat.
  boss:{file:'portal-of-doom.mp3',overlap:.71,from:7.97,end:127.96,gain:.634}
}
const quiet={paused:.29,preview:.61,results:.83}
const root='./assets/audio/music/'

// Decode to a bounded stereo cache, outside the real-time mixer. The
// long loops are never pitch shifted with short combat samples.
export function createScore(ctx,destination,fetchAsset,signal){
  const bus=ctx.createGain()
  bus.connect(destination)
  const tracks=[]
  let desired='title',mode,level=0,live,decoder,ready
  let age=-1,preparing,hidden=false
  const onHold=()=>desired==='boss'&&age<arrivalTime&&(mode!=='play'||hidden)
  function adjust(){
    bus.gain.setTargetAtTime(level*(quiet[mode]??1),ctx.currentTime,.087)
  }
  function stop(t,seconds=0){
    t.gain.gain.setTargetAtTime(0,ctx.currentTime,Math.max(.004,seconds*.19))
    t.voice.stop(ctx.currentTime+seconds)
    if(!seconds){
      t.voice.disconnect()
      t.gain.disconnect()
      tracks.splice(tracks.indexOf(t),1)
    }
  }
  function play(){
    if(onHold()){
      if(live?.name==='boss'){
        stop(live,.028)
        live=null
      }
      return
    }
    if(!level||live?.name===desired||signal.aborted)return
    const track=cache.get(desired)
    if(!track)return
    // Rapidly moving between home and trial can overlap at most two loops.
    if(tracks.length===2)stop(tracks[0])
    if(live)stop(live,desired==='boss'?.84:.64)
    // Schedule on the audio thread. A cold download or a resumed intro
    // seeks to the current frame instead of replaying the initial hit.
    const delta=desired==='boss'?scoreLead-age:0
    const when=ctx.currentTime+Math.max(0,delta)
    const offset=Math.max(0,-delta)
    const voice=ctx.createBufferSource(),gain=ctx.createGain()
    const active=live={voice,gain,name:desired,start:when-offset}
    tracks.push(active)
    voice.loop=true
    voice.buffer=track.buffer
    voice.loopStart=track.start
    voice.loopEnd=track.end
    voice.connect(gain)
    gain.gain.value=0
    gain.connect(bus)
    gain.gain.setTargetAtTime(score[desired].gain,when,desired==='title'?.23:desired==='boss'?.009:.062)
    voice.onended=()=>{
      const index=tracks.indexOf(active)
      if(index<0)return
      tracks.splice(index,1)
      voice.disconnect()
      gain.disconnect()
    }
    voice.start(when,offset)
  }
  const cache=new Map()
  async function load(name){
    if(signal.aborted)return
    try{
      const meta=score[name]
      const response=await fetchAsset(root+meta.file,{signal})
      if(!response.ok)throw Error('HTTP '+response.status)
      const bytes=await response.arrayBuffer()
      if(signal.aborted)return
      const buffer=await decoder.decodeAudioData(bytes)
      if(signal.aborted)return
      const end=Math.min(buffer.duration,meta.end??buffer.duration)
      cache.set(name,{buffer,start:prepareLoop(buffer,meta.overlap,meta.from,end),end})
      play()
    }catch(error){
      if(!signal.aborted)console.warn('Survival music unavailable',name,error)
    }
  }
  function warmBoss(){
    if(!level||!decoder||signal.aborted)return
    return preparing??=load('boss')
  }
  function finale(time){
    if(age>=arrivalTime)return
    age=time
    desired='boss'
    // Long rendering stalls must not move the roar off its musical cue.
    if(live?.name==='boss'&&Math.abs(ctx.currentTime-live.start+scoreLead-time)>.115){
      stop(live,.032)
      live=null
    }
    warmBoss()
    play()
  }
  function background(value){
    hidden=value
    play()
  }
  function volume(value){
    level=value
    adjust()
    if(!level||signal.aborted)return ready
    if(!ready){
      const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext
      decoder=Offline?new Offline(2,1,32000):ctx
      const first=desired==='title'?'title':'battle'
      ready=load(first).then(()=>load(first==='title'?'battle':'title'))
    }
    if(desired==='boss')warmBoss()
    play()
    return ready
  }
  function scene(next){
    mode=next
    if(mode==='play'&&age<0)desired='battle'
    if(mode==='portrait'||mode==='results'){
      age=-1
      desired='title'
    }
    adjust()
    play()
  }
  function dispose(){
    while(tracks.length)stop(tracks.at(-1))
    live=null
    cache.clear()
    bus.disconnect()
    decoder=null
  }
  return {scene,volume,background,warmBoss,finale,dispose}
}
