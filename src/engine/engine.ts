import type {RenderNode} from '../core/renderNode.js'
import {sourceSeconds} from './retime.js'
import {footprint} from './cache.js'
import {installSoftParticles} from './particleDepth.js'
import {takeOf} from '../core/forms.js'
import {geometryStyle,isToon} from './look.js'
import {variation,varyLayer} from './variation.js'
import {effectTime} from './clock.js'
import '../kinds.js'
import {fallbackRuntime,formOf,runtimeOf,sharedLayers} from '../core/registry.js'
import {applyPlayEnvelope} from '../core/material.js'
import {disposeTree} from '../core/dispose.js'
import * as T from 'three'

export {disposeTree}

// A layer can own extra controllers. Release its siblings even when a
// custom cleanup hook fails, then report the first failure to the caller.
function disposeAll(items){
  let failure
  for(const item of items){
    try{item.dispose?.()}
    catch(error){failure??=error}
  }
  if(failure)throw failure
}

export function windAt(state,t) {
  const clock=runtimeOf(state.kind).windClock
  if(clock)t=clock(state,t)
  const pulse=state.gusts*(.46*Math.sin(t*1.65)+.39*Math.sin(.71*t+.4)+.15*Math.sin(t*4.3))
  const force=state.wind*(1+pulse)
  const angle=(state.direction+state.gusts*10*Math.sin(t*1.34))*Math.PI/180
  return [force*Math.sin(angle),-force*Math.cos(angle)]
}

// One clock shared by the preview, capture tools and exported module.
function createEmitter(config){
  const group=new T.Group(), ticks=[], accents=[], nodes=[]
  const natural=config.style==='natural', toon=isToon(config.style), detail=geometryStyle(config.style)==='cinematic'
  const retint=hex=>{
    const col=new T.Color(hex)
    if(natural)col.lerp(new T.Color().setScalar(.24*col.r+.64*col.g+.12*col.b),.19).multiplyScalar(.79)
    if(toon)col.offsetHSL(0,.15,.02)
    if(config.style==='stylized')col.offsetHSL(.015,.07,.035)
    return '#'+col.getHexString()
  }
  const cycle=config.duration||6,take=takeOf(config),first=Math.max(.05,cycle-take.lead-take.tail)
  const repeat=config.repeat??config.loop??true
  const power={value:1},profile=variation(config)
  group.name=config.short
  // Any kind as a part of an accent, drawn in the look of the preset.
  const layer=r=>(node,kind,patch)=>{
    const d=runtimeOf(kind),build=d.render||(detail||natural)&&d.detailed||d.basic||fallbackRuntime().basic
    const own={...r,take:undefined,form:undefined,mods:[],...patch,kind,sourceKind:kind,mod:false}
    return (d.upgrade?.(own)||build)(node,own)
  }
  const add=(kind,mod=false,i=0)=>{
    // Authored kinds render every look; classic kinds pick a detailed or a
    // stylized renderer by look.
    const d=runtimeOf(kind)
    const build=d.render||(detail||natural||d.detailedWhen?.(config))&&d.detailed||d.basic||fallbackRuntime().basic
    const node=new T.Group()
    node.name=kind
    group.add(node)
    nodes.push(node)
    const r={...config,take,duration:first,look:config.style,style:geometryStyle(config.style),sourceKind:config.kind,kind,mod,seed:config.seed+127*i,
      colors:config.colors.map(retint),
      density:config.density*(mod?.82:1)*(natural?.72:toon?.76:1),
      turbulence:config.turbulence*(natural?.64:toon?1.26:1)}
    if(natural&&!d.render&&!d.detailed)r.style='natural'
    varyLayer(node,r,profile)
    const own=!mod&&r.form?formOf(r.form):null,accent=own?.accent?own:null,form=accent?null:own
    const upgrade=form??d.upgrade?.(r)
    ticks.push((upgrade||build)(node,form?{...r,duration:cycle,layer:layer(r)}:r))
    // A form that redraws a preset brings its own air, light, birth and end. An
    // accent joins the renderer of the preset and brings the loose matter.
    if(form)return
    if(accent){
      const own=new T.Group()
      own.name=r.form
      group.add(own)
      accents.push(accent(own,{...r,duration:cycle,layer:layer(r)}))
    }
    // Surface reactions own their depth, secondary particles and time envelope.
    if(upgrade&&r.surfaceResponse)return
    if(!mod&&d.wetLens&&['Ice','Water','Arcane'].includes(r.element))ticks.push(d.wetLens(node,r))
    // Shared layers registered by packs (debris transport, atmosphere).
    for(const layer of sharedLayers()){
      if(accent||mod&&layer.main)continue
      const tick=layer.build(node,r)
      if(tick)ticks.push(tick)
    }
    if(!config.loop){
      node.traverse((o:RenderNode)=>{
        const mat=o.material
        if(!mat?.isShaderMaterial||mat.uniforms.uPlayEnvelope)return
        // New one-shots supply their own choreography. Soften exterior layers
        // and legacy continuous emitters near the ends of a finite take.
        if(!mod&&d.render)return
        applyPlayEnvelope(mat,power)
      })
    }
    if(mod && config.main!==false) ticks[0].bindLayer?.(kind,node)
  }
  if(config.main!==false)add(config.kind)
  config.mods.forEach((m,i)=>add(m,true,i+1))
  installSoftParticles(group)
  let tempo=config.rate
  function setTransform(scale,height,rate,girth=config.girth??1,stretch=config.stretch??1){
    group.scale.set(girth,stretch,girth).multiplyScalar(scale*config.size)
    group.position.y=height
    tempo=rate
  }
  setTransform(config.scale,config.height,config.rate)
  function update(seconds,wind=windAt(config,seconds),timing=config,beyond=0){
    const elapsed=Math.max(0,seconds*config.energy*tempo)
    const raw=repeat?elapsed%cycle:Math.min(cycle,elapsed)
    group.visible=repeat||elapsed<cycle
    // Continuous environmental fields carry their turbulence through the loop point.
    const live=repeat&&config.loop&&!runtimeOf(config.kind).loopRestart?elapsed:raw
    const rigid=config.shieldMode==='still'
    const t=rigid?cycle*.42:effectTime(timing,live,tempo)
    const phase=raw/cycle
    const wx=rigid?0:wind[0],wz=rigid?0:wind[1],own=t-take.lead,moment=take.lead||take.tail?(raw-take.lead)/first:phase
    power.value=config.loop?1:T.MathUtils.smoothstep(moment,0,.038)*(1-T.MathUtils.smoothstep(moment,.78,1))
    // Before and after its own take the original waits, only the accent plays.
    if(accents.length)for(const node of nodes)node.visible=config.loop||moment>=0&&moment<1
    // While a scene holds the story of an effect, its wind and lamps run on.
    for(const tick of ticks)tick.beyond?.(beyond)
    for(let i=0;i<ticks.length;i++)ticks[i](accents.length?Math.min(config.loop?own:first,Math.max(0,own)):t,wx,wz)
    for(let i=0;i<accents.length;i++)accents[i](t,wx,wz)
  }
  update(0)
  function dispose(){
    try{disposeAll([...ticks,...accents])}
    finally{
      ticks.length=accents.length=0
      disposeTree(group)
    }
  }
  return {group,update,setTransform,get duration(){return cycle/(config.energy*tempo)},repeat,dispose}
}

// Object-space estimates with hysteresis prevent switching at every frame
// around a distance boundary. Manual levels are also available for profiling.
export function lodForDistance(distance,previous=-1){
  const thresholds=[14.2,15.95,17.8]
  if(previous<0)return thresholds.filter(n=>distance>=n).length
  let level=previous
  while(level<3&&distance>thresholds[level]+.36)level++
  while(level>0&&distance<thresholds[level-1]-.36)level--
  return level
}
export function createVFX(config){
  const group=new T.Group()
  group.name=config.short
  let level=-1,active,scale=config.scale,height=config.height,rate=config.rate,seconds=0,wind,girth=config.girth??1,stretch=config.stretch??1
  const cache=new Map()
  let timing=config,disposed=false,duration,repeat
  function setLOD(n){
    if(disposed)return
    n=Math.max(0,Math.min(3,Number(n)||0))|0
    if(n===level)return
    const budget=[1,.72,.44,.22][n]
    const next=cache.get(n)||createEmitter({...config,lod:n,density:Math.max(.06,config.density*budget),
      quality:n>=2?'eco':config.quality,scale,height,rate})
    next.setTransform(scale,height,rate,girth,stretch)
    next.update(seconds,wind,timing)
    active?.group.removeFromParent()
    active=next;group.add(active.group)
    // Keep the most recent pair warm when the camera crosses an LOD threshold.
    cache.delete(n);cache.set(n,next)
    if(cache.size>2){
      const oldest=cache.keys().next().value
      cache.get(oldest).dispose();cache.delete(oldest)
    }
    level=n
  }
  function update(s,w?,clock=config,beyond=0){
    if(disposed)return
    seconds=sourceSeconds(config,s,rate);wind=w;timing=clock
    active.update(seconds,w,timing,beyond)
  }
  function setTransform(nextScale,nextHeight,nextRate,nextGirth=girth,nextStretch=stretch){
    if(disposed)return
    scale=nextScale
    height=nextHeight
    rate=nextRate
    girth=nextGirth
    stretch=nextStretch
    active.setTransform(scale,height,rate,girth,stretch)
  }
  function setDistance(d){if(!disposed)setLOD(lodForDistance(d,level))}
  setLOD(config.lod)
  function estimateBytes(){
    let total=0
    for(const emitter of cache.values())total+=footprint(emitter.group)
    return total
  }
  function dispose(){
    if(disposed)return
    // Callers can keep a closed handle for metadata. Drop the render tree
    // and clock references before dispatching any user-defined callbacks.
    duration=active.duration;repeat=active.repeat
    disposed=true
    active=timing=wind=config=null
    try{disposeAll(cache.values())}
    finally{
      cache.clear()
      group.removeFromParent()
    }
  }
  return {group,update,setTransform,setLOD,setDistance,estimateBytes,dispose,
    get lod(){return level},
    get duration(){return disposed?duration:active.duration},
    get repeat(){return disposed?repeat:active.repeat}}
}
