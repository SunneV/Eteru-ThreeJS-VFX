import {renderFoley} from '../engine/foley.js'

// The AudioContext is created by a user gesture and starts
// muted on every page load. Avoid rebuilding samples while dragging a slider.
// An effect is voiced from its contacts. A scene brings a finished mix, which
// is fetched the first time it is heard.
export function createMonitor(fetchAsset=(url,options)=>fetch(url,options)){
  let ctx,on=false,source,key,buffer,loading,stamp=0,rate=1,looping=false
  function stop(){
    if(!source)return
    source.stop();source.disconnect();source=null
  }
  async function toggle(){
    if(on){stop();on=false;return false}
    const Constructor=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!Constructor)throw Error('Web Audio')
    ctx??=new Constructor()
    await ctx.resume()
    on=true
    return true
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
      if(key===src)buffer=decoded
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
    if(!on||!prepare(s,track))return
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
  function sync(s,seconds,speed,playing,track){
    if(!on)return
    if(!playing){stop();return}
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
    on=false
    loading?.abort()
    ctx?.close?.()
    ctx=buffer=key=null
  }
  return {toggle,sync,stop,recording,dispose,get enabled(){return on}}
}
