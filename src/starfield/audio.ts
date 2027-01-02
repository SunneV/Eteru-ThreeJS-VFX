import {clamp} from '../core/ballistics.js'
import {takes} from '../combat/space/recordings.js'
import {lcg} from '../core/rng.js'
import {createScore} from './score.js'
import {prepareLoop} from '../survival/audio/mixer.js'

// Fifteen transient slots, plus one continuous turbine. Even a full
// broadside leaves room for a shield failure and a cockpit warning.
const guns={limit:6},hits={limit:3},heavy={limit:2},panel={limit:2},alarm={limit:1},result={limit:1}
const clip=(group,name,gain,gap,rate=1)=>({group,name,gain,gap,rate})
const weapons={
  beam:clip(guns,'arc',.26,.19,1.04),
  ion:clip(guns,'plasma',.49,.12,.95),
  rail:clip(guns,'rail',.53,.1,1.02),
  torpedo:clip(guns,'missile',.89,.1,.91),
  broadside:clip(guns,'battery',.42,.09,.9),
  pulse:clip(guns,'bolt',.35,.067,1.13)
}
const cues={
  click:clip(panel,'click',.22,.045),
  buy:clip(panel,'buy',.21,.09),
  scan:clip(panel,'scan',.22,.21),
  alert:clip(alarm,'alert',.31,.45),
  shieldUp:clip(panel,'shieldUp',.3,.16),
  shieldDown:clip(panel,'shieldDown',.3,.16),
  spool:clip(hits,'inhale',.46,.21,1.17),
  jump:clip(heavy,'jump',.78,.19),
  ignition:clip(heavy,'ignition',.54,.5),
  launch:clip(guns,'flyby',.45,.65),
  shield:clip(hits,'field',.54,.085),
  hull:clip(hits,'breach',.55,.1),
  break:clip(heavy,'fracture',.54,.15,.95),
  inhale:clip(hits,'inhale',.46,.24,1.02),
  explosion:clip(heavy,'core',.83,.21,.97),
  burst:clip(heavy,'burst',.82,.16,1.06),
  debris:clip(hits,'debris',.44,.28),
  shear:clip(hits,'shear',.36,.18,1.31),
  victory:clip(result,'victory',.31,.7),
  defeat:clip(result,'shear',.49,.7,.85)
}

// Short pressure sweeps for the console. Render once on the gesture so the
// very first button press has feedback even while recordings are loading.
function controls(ctx,bank){
  function sweep(name,length,from,to,decay,echo=0){
    const hz=ctx.sampleRate,buffer=ctx.createBuffer(1,Math.ceil(hz*length),hz)
    const data=buffer.getChannelData(0),lag=Math.round(echo*hz)
    let phase=0
    for(let i=0;i<data.length;i++){
      const u=i/data.length
      phase+=Math.PI*2*(to+(from-to)*(1-u)**5)/hz
      const edge=Math.min(1,i/(.003*hz),(data.length-1-i)/(.021*hz))
      const sound=.62*Math.sin(phase)+.17*Math.sin(phase*2.41)*Math.exp(-u*8)
      data[i]=edge*(sound*Math.exp(-decay*u)+(lag&&i>=lag?.36*data[i-lag]:0))
    }
    bank.set(name,[buffer])
  }
  sweep('click',.088,1360,430,4)
  sweep('buy',.23,540,1210,5,.048)
  sweep('scan',.74,1950,660,8,.127)
  sweep('alert',.42,488,343,7,.139)
  sweep('shieldUp',.54,93,338,4,.036)
  sweep('shieldDown',.49,308,64,3,.036)
  sweep('victory',.96,110,884,5,.119)
}

const names=['drive',...Object.values(cues).map(c=>c.name),...Object.values(weapons).map(c=>c.name)]
// Load the first take of each instrument before filling in its variations.
const recordings=[...new Set(names)].flatMap(name=>Array.from({length:takes[name]||0},(_,index)=>({name,index})))
  .sort((a,b)=>a.index-b.index)
export const recordingCount=recordings.length

function load(ctx,fetchAsset,accept,signal){
  const files=recordings.slice()
  async function worker(){
    while(files.length&&!signal.aborted){
      const {name,index}=files.shift(),file=name+'-'+(index+1)
      try{
        const response=await fetchAsset('./assets/audio/space/'+file+'.mp3',{signal})
        if(!response.ok)throw Error('HTTP '+response.status)
        const data=await response.arrayBuffer()
        if(signal.aborted)return
        const buffer=await ctx.decodeAudioData(data)
        if(!signal.aborted)accept(name,index,buffer)
      }catch(error){
        if(!signal.aborted)console.warn('Starfield sound unavailable',file,error)
      }
    }
  }
  for(let i=0;i<4;i++)void worker()
}

function browserContext(){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext
  if(Context)return new Context({latencyHint:'interactive'})
}

export function createAudio({createContext=browserContext,fetchAsset=globalThis.fetch,music=.65,wins=0}={}){
  const controller=new AbortController(),{signal}=controller
  const volume=.685
  const bank=new Map(),turn=new Map(),pending=new Map(),voices=new Set<{source:AudioBufferSourceNode,level:GainNode,panner:StereoPannerNode,group:unknown}>(),deadline=new Map(),next=lcg(4181)
  let score,flight
  let ctx,master,limiter,motor,enabled=true,paused=false,thrust=0,bearing=0,driveTone=1

  function release(voice){
    if(!voices.delete(voice))return
    voice.source.onended=null
    voice.source.disconnect()
    voice.level.disconnect()
    voice.panner.disconnect()
  }
  function connect(buffer,group?){
    const source=ctx.createBufferSource(),level=ctx.createGain(),panner=ctx.createStereoPanner()
    source.buffer=buffer
    level.gain.value=0
    // The two low-level console slots bypass the compressor lookahead.
    // Its initial attack would otherwise swallow the first button press.
    source.connect(panner).connect(level).connect(group===panel?master:limiter)
    const voice={source,level,panner,group}
    voices.add(voice)
    source.onended=()=>release(voice)
    return voice
  }
  function engine(){
    const buffer=bank.get('drive')?.[0]
    if(!buffer||!enabled||paused)return
    if(!motor){
      if(!thrust)return
      motor=connect(buffer)
      const source=motor.source
      source.loop=true
      source.loopEnd=Math.floor(buffer.length*.9)/buffer.sampleRate
      source.loopStart=prepareLoop(buffer,.42,.18,source.loopEnd)
      source.start(0,.18)
    }
    const t=ctx.currentTime
    motor.level.gain.setTargetAtTime(.37*Math.sqrt(thrust),t,.08)
    motor.source.playbackRate.setTargetAtTime((.71+.48*thrust)*driveTone,t,.16)
    motor.panner.pan.setTargetAtTime(.57*bearing,t,.1)
  }
  function fire(cue,pan,power,enemy,tone){
    const {name,group,gap,gain,rate}=cue,t=ctx.currentTime
    if((deadline.get(cue)||0)>t)return
    const row=bank.get(name)
    if(!row){
      pending.set(name,{cue,pan,power,enemy,tone,until:t+(group===heavy?.32:.13)})
      return
    }
    let count=0
    for(const voice of voices)if(voice.group===group)count++
    if(count>=group.limit)return
    deadline.set(cue,t+gap)
    // Walk the available takes in file order, even after an individual download fails.
    let take=turn.get(name)
    if(!take){
      take={index:0,sign:-1}
      turn.set(name,take)
    }
    let index=take.index%row.length
    while(!row[index])index=(index+1)%row.length
    take.index=index+1
    const {source,panner,level}=connect(row[index],group)
    // Alternate above and below the nominal pitch, including when a
    // single take is available. Keep timed pre-flashes synchronized.
    const combat=group===guns||group===hits||cue===cues.break||cue===cues.burst||cue===cues.explosion
    if(combat&&cue!==cues.inhale&&cue!==cues.spool){
      take.sign*=-1
      const variation=1+take.sign*(.012+.021*next())
      source.playbackRate.value=rate*variation*tone*(enemy?.87:1)
    }else source.playbackRate.value=rate
    panner.pan.value=pan
    const amplitude=gain*Math.sqrt(power/(1+.43*count))*(enemy?.74:1)
    level.gain.setValueAtTime(0,t)
    level.gain.linearRampToValueAtTime(amplitude,t+.002)
    source.start(t)
  }
  function play(type,{pan=0,power=1,weapon,enemy=false,mass=1}:{pan?:number,power?:number,weapon?:string,enemy?:boolean,mass?:number}={}){
    if(signal.aborted)return
    pan=Number.isFinite(pan)?clamp(pan,-.88,.88):0
    power=Number.isFinite(power)?clamp(power,0,1):0
    const tone=Number.isFinite(mass)?1-.11*(Math.sqrt(clamp(mass,.5,4.5))-1):1
    if(type==='engine'){
      if(power===thrust&&pan===bearing&&tone===driveTone)return
      thrust=power
      bearing=pan
      driveTone=tone
      engine()
      return
    }
    if(!enabled||paused||!ctx||!power)return
    if(type==='victory'||type==='defeat'||type==='jump'||type==='alert')score?.accent(true)
    else if(type==='break'||type==='explosion')score?.accent(false)
    if(type==='shot')fire(Object.hasOwn(weapons,weapon)?weapons[weapon]:weapons.pulse,pan,power,enemy,tone)
    else if(Object.hasOwn(cues,type))fire(cues[type],pan,power,enemy,tone)
  }
  function accept(name,index,buffer){
    const row=bank.get(name)??[]
    row[index]=buffer
    bank.set(name,row)
    if(name==='drive')return engine()
    const p=pending.get(name)
    pending.delete(name)
    if(p&&ctx.currentTime<=p.until)fire(p.cue,p.pan,p.power,p.enemy,p.tone)
  }
  function update(){
    if(!master)return
    const t=ctx.currentTime,audible=enabled&&!paused
    master.gain.setTargetAtTime(audible?volume:0,t,.006)
    score?.volume(music,!audible)
    if(audible)return engine()
    pending.clear()
    deadline.clear()
    for(const voice of voices)if(voice!==motor){
      voice.level.gain.setTargetAtTime(0,t,.005)
      voice.source.stop(t+.03)
    }
  }
  function enable(on){
    if(enabled===Boolean(on))return
    enabled=Boolean(on)
    update()
  }
  function pause(on){
    if(paused===Boolean(on))return
    paused=Boolean(on)
    update()
  }

  function scene(battle){
    flight=battle
    score?.scene(battle)
  }
  function setMusic(value){
    music=clamp(value,0,1)
    score?.volume(music,!enabled||paused)
  }
  function unlock(){
    if(!enabled||signal.aborted)return
    if(!ctx){
      try{
        ctx=createContext()
        if(!ctx)return
        master=ctx.createGain()
        master.gain.value=paused?0:volume
        master.connect(ctx.destination)
        limiter=ctx.createDynamicsCompressor()
        limiter.threshold.value=-12
        limiter.knee.value=9
        limiter.ratio.value=5
        limiter.attack.value=.003
        limiter.release.value=.19
        limiter.connect(master)
        controls(ctx,bank)
        score=createScore(ctx,master,wins)
        score?.scene(flight)
        load(ctx,fetchAsset,accept,signal)
      }catch(error){
        console.warn('Starfield audio unavailable',error)
        dispose()
        return
      }
    }
    // A mobile context can need another gesture after losing focus.
    if(ctx.state==='suspended'&&!ctx.startRendering)ctx.resume().catch(()=>{})
    score?.volume(music,paused)
  }
  function dispose(){
    if(signal.aborted)return
    controller.abort()
    score?.dispose()
    score=flight=null
    for(const voice of voices){
      voice.source.stop()
      release(voice)
    }
    limiter?.disconnect()
    master?.disconnect()
    bank.clear()
    turn.clear()
    deadline.clear()
    pending.clear()
    ctx?.close?.().catch(()=>{})
    ctx=master=limiter=motor=null
  }
  return {unlock,enable,pause,play,scene,setMusic,dispose}
}
