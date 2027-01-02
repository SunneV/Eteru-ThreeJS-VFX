import {renderFoley} from '../engine/foley.js'

// A scene has its own mix and mute preference. Effect and combat previews
// stay opt-in even after the viewer has watched a scene.
export function createMonitor(fetchAsset=(url,options)=>fetch(url,options),inScene=()=>false){
  let ctx,on=false,sceneOn=true,source,key,buffer,loading,stamp=0,rate=1,looping=false
  const enabled=()=>inScene()?sceneOn:on
  function stop(){
    if(!source)return
    source.stop();source.disconnect();source=null
  }
  function context(){
    const Constructor=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!Constructor)throw Error('Web Audio')
    return ctx??=new Constructor()
  }
  // Request playback inside the catalog gesture, before loading the scene.
  // A direct link can leave resume() pending until the next interaction.
  function beginScene(){
    if(!sceneOn)return
    try{
      context()
      wake()
    }catch{sceneOn=false}
  }
  function wake(){
    if(ctx?.state==='suspended'||ctx?.state==='interrupted')ctx.resume().catch(()=>{})
  }
  function warmScene(track){
    if(sceneOn&&ctx&&track)prepare(null,track)
  }
  async function toggle(){
    const scene=inScene(),next=!enabled()
    if(next)await context().resume()
    else stop()
    if(scene)sceneOn=next
    else on=next
    return next
  }
  async function load(src){
    loading?.abort()
    const request=loading=new AbortController()
    try{
      if(typeof src.render==='function'){
        const data=await src.render(ctx,fetchAsset,request.signal)
        if(key===src&&!request.signal.aborted)buffer=data
        return
      }
      const response=await fetchAsset('./'+src,{signal:request.signal})
      if(!response.ok)throw Error('HTTP '+response.status)
      const decoded=await ctx.decodeAudioData(await response.arrayBuffer())
      if(key===src&&!request.signal.aborted)buffer=decoded
    }catch(error){
      if(!request.signal.aborted)console.warn('Scene sound unavailable: '+src,error?.message)
    }
  }
  function prepare(s,track){
    if(track){
      const ref=track.render?track:track.src
      if(key!==ref){
        stop();key=ref;buffer=null
        load(key)
      }
      return buffer
    }
    if(key!==s){
      stop();key=s;buffer=null
      const channels=renderFoley(s)
      if(!channels)return null
      buffer=ctx.createBuffer(2,channels[0].length,24000)
      buffer.copyToChannel(channels[0],0);buffer.copyToChannel(channels[1],1)
    }
    return buffer
  }
  // Recording has its own output so there is no speaker feedback. A muted
  // preview produces a video-only WebM, with no silent audio track.
  function recording(s,stream,track?){
    if(!enabled()||!ctx||!prepare(s,track))return
    const out=ctx.createMediaStreamDestination()
    const node=ctx.createBufferSource()
    node.buffer=buffer
    node.playbackRate.value=s.rate*s.energy
    node.connect(out)
    stream.addTrack(out.stream.getAudioTracks()[0])
    let started=false
    return {
      start(){node.start();started=true},
      close(){if(started)node.stop();node.disconnect();out.disconnect()}
    }
  }
  function sync(s,seconds,speed,playing,track?){
    if(!enabled()||!playing||!ctx||ctx.state==='suspended'||ctx.state==='interrupted'){stop();return}
    prepare(s,track)
    if(!buffer)return
    const target=s.rate*s.energy*speed
    const elapsed=seconds*s.rate*s.energy
    if(source&&target===rate&&looping===s.repeat&&Math.abs((ctx.currentTime-stamp)*rate-elapsed)<.09)return
    stop()
    source=ctx.createBufferSource();source.buffer=buffer
    rate=source.playbackRate.value=target
    looping=source.loop=!!s.repeat
    source.connect(ctx.destination)
    stamp=ctx.currentTime-elapsed/rate
    source.start(0,elapsed%s.duration)
  }
  function dispose(){
    stop()
    on=sceneOn=false
    loading?.abort()
    ctx?.close?.()
    ctx=buffer=key=null
  }
  return {beginScene,warmScene,wake,toggle,sync,stop,recording,dispose,get enabled(){return enabled()}}
}
