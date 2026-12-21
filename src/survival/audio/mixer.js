import {lcg} from '../../core/rng.js'

const ambienceLevel={play:.092,portrait:.166,preview:.08,paused:0,results:.125}
export const isScene=mode=>Object.hasOwn(ambienceLevel,mode)

// Crossfade the end into the opening, then skip the overlap on each pass.
// This keeps the original stereo field and eliminates the loop seam.
export function prepareLoop(buffer,overlap=.45,from=0,end=buffer.duration){
  const last=Math.min(buffer.length,Math.round(end*buffer.sampleRate))
  const first=Math.min(Math.floor(last*.5),Math.round(from*buffer.sampleRate))
  const n=Math.min(Math.floor((last-first)/4),Math.round(buffer.sampleRate*overlap))
  for(let c=0;c<buffer.numberOfChannels;c++){
    const data=buffer.getChannelData(c)
    for(let i=0;i<n;i++){
      const u=i/n,k=last-n+i
      data[k]=data[k]*(1-u)+data[first+i]*u
    }
  }
  return (first+n)/buffer.sampleRate
}

// Scatter short grains of recorded air so no individual birdsong repeats
// in the room tail. Pre-delay keeps the contact transient clear.
function roomResponse(ctx,buffer){
  const rate=ctx.sampleRate,delay=Math.round(rate*.023)
  const ir=ctx.createBuffer(2,Math.round(rate*2.45),rate)
  const decay=Math.exp(-2.55/rate)
  for(let c=0;c<2;c++){
    const src=buffer.getChannelData(c%buffer.numberOfChannels),dst=ir.getChannelData(c)
    const position=lcg(7171+c)
    let low=0,gain=1,index=0
    for(let i=delay;i<dst.length;i++){
      if((i-delay)%32===0)index=Math.floor(position()*src.length)
      const x=src[index++%src.length]
      low+=.032*(x-low)
      dst[i]=(x-low)*gain
      gain*=decay
    }
  }
  return ir
}

export function createMixer(ctx){
  const nodes=[]
  function connect(node,out){
    node.connect(out)
    nodes.push(node)
    return node
  }
  function gain(out,value=1){
    const node=connect(ctx.createGain(),out)
    node.gain.value=value
    return node
  }
  function filter(out,hz){
    const node=connect(ctx.createBiquadFilter(),out)
    node.type='lowpass'
    node.frequency.value=hz
    node.Q.value=-3
    return node
  }
  const master=gain(ctx.destination,0)
  const limiter=connect(ctx.createDynamicsCompressor(),master)
  limiter.threshold.value=-11
  limiter.knee.value=9
  limiter.ratio.value=5
  limiter.attack.value=.003
  limiter.release.value=.24
  const room=connect(ctx.createConvolver(),filter(limiter,4400))
  room.channelCount=1
  room.channelCountMode='explicit'
  const forest=gain(filter(limiter,1950),0)
  const cutoff=Math.min(19000,ctx.sampleRate*.48)
  const scoreTone=filter(limiter,cutoff),music=gain(scoreTone)
  const game=gain(limiter),motion=gain(game),tone=filter(motion,cutoff)
  const world=gain(tone),action=gain(tone),ultimate=gain(game),menu=gain(limiter)
  game.connect(gain(room,.19))
  ultimate.connect(gain(room,.24))
  menu.connect(gain(room,.09))
  let bed

  function setAmbience(buffer){
    room.buffer=roomResponse(ctx,buffer)
    bed=connect(ctx.createBufferSource(),forest)
    bed.loop=true
    bed.loopStart=prepareLoop(buffer)
    bed.buffer=buffer
    bed.start()
  }
  function level(value){
    master.gain.setTargetAtTime(.8*value,ctx.currentTime,.017)
  }
  function scene(mode){
    game.gain.setTargetAtTime(mode==='play'?1:0,ctx.currentTime,.021)
    forest.gain.setTargetAtTime(ambienceLevel[mode],ctx.currentTime,mode==='paused'?.025:.23)
  }
  function slowmo(amount){
    const now=ctx.currentTime
    scoreTone.frequency.setTargetAtTime(cutoff*Math.pow(.056,amount),now,.12)
    tone.frequency.setTargetAtTime(cutoff*Math.pow(.065,amount),now,.065)
    motion.gain.setTargetAtTime(1-.55*amount,now,.082)
  }
  function duck(){
    const now=ctx.currentTime
    music.gain.cancelScheduledValues(now)
    music.gain.setTargetAtTime(.72,now,.024)
    music.gain.setTargetAtTime(1,now+.128,.22)
    world.gain.cancelScheduledValues(now)
    world.gain.setTargetAtTime(.56,now,.011)
    world.gain.setTargetAtTime(1,now+.115,.115)
  }
  function dispose(){
    bed?.stop()
    for(const node of nodes)node.disconnect()
    nodes.length=0
  }
  return {music,inputs:{blade:world,world,action,ultimate,menu,pickup:tone},level,scene,slowmo,duck,setAmbience,dispose}
}
