import {renderFoley} from '../engine/foley.js'

// The AudioContext is created by a user gesture and starts
// muted on every page load. Avoid rebuilding samples while dragging a slider.
export function createMonitor(){
  let ctx,on=false,source,key,buffer,stamp=0,rate=1,looping=false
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
  function prepare(s){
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
  function recording(s,stream){
    if(!on||!prepare(s))return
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
  function sync(s,seconds,speed,playing){
    if(!on)return
    if(!playing){stop();return}
    prepare(s)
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
    ctx?.close?.()
    ctx=buffer=key=null
  }
  return {toggle,sync,stop,recording,dispose,get enabled(){return on}}
}
