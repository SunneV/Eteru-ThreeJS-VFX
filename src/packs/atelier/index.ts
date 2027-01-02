import * as T from 'three'
import '../../blocks/atelier.js'
import '../../blocks/barriers.js'
import '../../blocks/elements.js'
import '../../blocks/atmosphere.js'
import '../../blocks/prismatic.js'
import '../../blocks/ground.js'
import {blockBuilderOf,createBlockContext,defaultsForBlock} from '../../core/blocks.js'

function mountLayer(parent,r,blockId,params,{windowAt=[0,1],palette=r.colors,offsetY=0,seedBump=0}={}){
  const holder=new T.Group()
  holder.name=blockId+'-layer'
  holder.position.y=offsetY
  parent.add(holder)
  const fullDur=Math.max(0.1,r.duration||3.6)
  const spanFrac=Math.max(0.05,windowAt[1]-windowAt[0])
  const subDur=fullDur*spanFrac
  const ctx=createBlockContext({
    group:holder,
    palette,
    seed:((r.seed??r.id)+seedBump)>>>0,
    lod:r.quality==='eco'?Math.max(2,r.lod|0):(r.lod|0),
    style:r.style??'cinematic',
    size:r.size??1,
    scale:r.scale??1,
    duration:subDur
  })
  ctx.loop=Boolean(r.loop)
  const build=blockBuilderOf(blockId)
  const merged={...defaultsForBlock(blockId),...params}
  const inst=build(ctx,merged)
  return {
    tick(time,wx,wz){
      const p=r.loop?(time/fullDur)%1:Math.max(0,Math.min(1,time/fullDur))
      if(!r.loop&&(p<windowAt[0]||p>windowAt[1])){
        holder.visible=false
        return
      }
      holder.visible=true
      const localT=r.loop?time:Math.max(0,(p-windowAt[0])*fullDur)
      inst.update(localT,{wx,wz,t:localT,duration:subDur})
    },
    dispose(){
      inst.dispose?.()
      holder.removeFromParent()
    }
  }
}

export function atelier(group,r){
  const span=r.weaveSpan??1
  const drive=r.harmonicDrive??1
  const layers=[]

  if(r.variant===0){
    // 1. Golden Loom: hyperboloid standing-wave seam + dual sewing seals + snap spark cascade
    layers.push(mountLayer(group,r,'blk-aether-loom',{
      stitchCount:8,
      radius:1.55*span,
      harmonics:Math.max(1,Math.round(3*drive)),
      snapAt:0.74,
      intensity:1.95
    },{seedBump:11}))
    layers.push(mountLayer(group,r,'blk-runic-ring',{
      radius:1.72*span,
      stackCount:2,
      stackSpacing:2.12,
      spinSpeed:0.85*drive,
      glyphDensity:18,
      intensity:0.82
    },{windowAt:[0.04,0.86],offsetY:0.22,seedBump:23}))
    layers.push(mountLayer(group,r,'blk-spark-burst',{
      count:48,
      speed:5.8,
      spread:1.45*span,
      sparkSize:0.16,
      intensity:1.75
    },{windowAt:[0.72,1.0],offsetY:1.3,seedBump:37}))
  }else if(r.variant===1){
    // 2. Chronoshatter Astrolabe: gimbal clockwork & frozen glass + orbital stardust + implosion ring
    layers.push(mountLayer(group,r,'blk-chrono-astrolabe',{
      radius:1.95*span,
      shardCount:64,
      freezeAt:0.26,
      rewindAt:0.70,
      dispersion:1.25*drive,
      intensity:1.85
    },{seedBump:41}))
    layers.push(mountLayer(group,r,'blk-orbital-helix',{
      radius:1.55*span,
      height:2.4,
      turns:1.4,
      sparkCount:48,
      intensity:0.72
    },{windowAt:[0,0.95],palette:['#07122b','#2268b8','#9be8ff'],offsetY:0.2,seedBump:53}))
    layers.push(mountLayer(group,r,'blk-shockwave-ring',{
      maxRadius:3.1*span,
      tubeRadius:0.045,
      tiltX:78,
      tiltZ:-14,
      intensity:1.45
    },{windowAt:[0.88,1.0],offsetY:1.42,seedBump:67}))
  }else if(r.variant===2){
    // 3. Mycelial Nocturne Bloom: bioluminescent root network, chalices, medusa spores & moonbeam shaft
    layers.push(mountLayer(group,r,'blk-mycelium-bloom',{
      radius:2.15*span,
      capCount:11,
      sporeCount:44,
      pulseRate:1.25*drive,
      clearCenter:0,
      intensity:1.75
    },{seedBump:71}))
    layers.push(mountLayer(group,r,'blk-dust-shaft',{
      radius:1.85*span,
      height:3.6,
      tilt:16,
      moteCount:28,
      intensity:0.32
    },{palette:['#04181e','#148f7c','#d4fff0'],seedBump:83}))
  }else{
    // 4. Ferrofluid Crucible: magnetic spiked liquid-metal sphere, molten floor cracks & anvil shockwave
    layers.push(mountLayer(group,r,'blk-ferro-crucible',{
      coreRadius:0.84*span,
      spikeGain:0.74*drive,
      spikeFreq:6.0,
      eruptAt:0.56,
      sparkCount:84,
      intensity:2.05
    },{seedBump:97}))
    layers.push(mountLayer(group,r,'blk-ground-crack',{
      radius:2.55*span,
      branches:7,
      crackWidth:0.13,
      glowHeat:1.65
    },{windowAt:[0.54,1.0],seedBump:109}))
    layers.push(mountLayer(group,r,'blk-ground-wave',{
      maxRadius:3.2*span,
      bandWidth:0.42,
      height:0.32,
      lobes:6,
      intensity:1.35
    },{windowAt:[0.55,0.96],seedBump:127}))
  }

  // Ensure deterministic state across forward/backward seeks by initializing every layer once
  const tick=(time,wx=0,wz=0)=>{
    for(let i=0;i<layers.length;i++)layers[i].tick(time,wx,wz)
  }
  tick.dispose=()=>{
    for(let i=0;i<layers.length;i++)layers[i].dispose()
  }
  return tick
}
