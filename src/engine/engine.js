import {sourceSeconds} from './retime.js'
import {footprint} from './cache.js'
import {atmosphere} from '../effects/cinema/atmosphere.js'
import {geometryStyle,isToon} from './look.js'
import {transport} from '../effects/cinema/transport.js'
import {wetLens} from '../packs/current/index.js'
import {updatedRecipe} from '../effects/classic/restoration.js'
import {sampleTime} from './clock.js'
import {packRenderers} from '../packs/index.js'
import * as T from 'three'
import {particles} from '../effects/classic/particles.js'
import {magic} from '../effects/classic/magic.js'
import {vortex} from '../effects/classic/vortex.js'
import {inferno} from '../effects/cinema/inferno.js'
import {hydro} from '../effects/cinema/hydro.js'
import {storm} from '../effects/cinema/storm.js'
import {combustion} from '../effects/cinema/combustion.js'

import {volley} from '../effects/collections/volley.js'
import {plumes} from '../effects/collections/plumes.js'
import {cataclysm} from '../effects/collections/cataclysm.js'
import {elemental} from '../effects/collections/elemental.js'
import {blade} from '../effects/collections/blade.js'
import {tracks} from '../effects/collections/tracks.js'
import {rift} from '../effects/collections/rift.js'
import {empower} from '../effects/collections/empower.js'
const expansion={...packRenderers,volley,plumes,cataclysm,elemental,blade,tracks,rift,empower}
const cinema={
  vortex:inferno,
  flame:combustion,smoke:combustion,burst:combustion,dust:combustion,sparks:combustion,mist:combustion,
  splash:hydro,ripple:hydro,rain:hydro,snow:hydro,waterfall:hydro,fountain:hydro,wave:hydro,
  bolt:storm,portal:storm,laser:storm,beam:storm,orb:storm
}

const particleKinds=new Set('dust steps splash ripple smoke rain snow mist wind leaves motes fireflies waterfall fountain wave flame sparks burst shards stars'.split(' '))

export function windAt(state,t) {
  if(state.kind==='vault'&&state.loop)t=Math.sin(2*Math.PI*t*(state.energy??1)*(state.rate??1)/state.duration)
  const pulse=state.gusts*(.46*Math.sin(t*1.65)+.39*Math.sin(.71*t+.4)+.15*Math.sin(t*4.3))
  const force=state.wind*(1+pulse)
  const angle=(state.direction+state.gusts*10*Math.sin(t*1.34))*Math.PI/180
  return [force*Math.sin(angle),-force*Math.cos(angle)]
}

export function disposeTree(root){
  const resources=new Set()
  root.traverse(obj=>{
    if(obj.geometry) resources.add(obj.geometry)
    if(obj.isInstancedMesh) resources.add(obj)
    if(!obj.material)return
    for(const m of [].concat(obj.material)){
      resources.add(m)
      for(const field of Object.values(m)) if(field?.isTexture)resources.add(field)
      for(const u of Object.values(m.uniforms||{})) if(u?.value?.isTexture)resources.add(u.value)
    }
  })
  resources.forEach(o=>o.dispose())
  root.removeFromParent()
}

// One clock shared by the preview, capture tools and exported module.
function createEmitter(config){
  const group=new T.Group(), ticks=[]
  const natural=config.style==='natural', toon=isToon(config.style), detail=geometryStyle(config.style)==='cinematic'
  const retint=hex=>{
    const col=new T.Color(hex)
    if(natural)col.lerp(new T.Color().setScalar(.24*col.r+.64*col.g+.12*col.b),.19).multiplyScalar(.79)
    if(toon)col.offsetHSL(0,.15,.02)
    if(config.style==='stylized')col.offsetHSL(.015,.07,.035)
    return '#'+col.getHexString()
  }
  const cycle=config.duration||6
  const repeat=config.repeat??config.loop??true
  const power={value:1}
  group.name=config.short
  const add=(kind,mod=false,i=0)=>{
    const build=expansion[kind]||(detail||natural||kind==='portal'&&config.realm)&&cinema[kind]|| (kind==='vortex'?vortex:particleKinds.has(kind)?particles:magic)
    const node=new T.Group()
    node.name=kind
    group.add(node)
    const r={...config,look:config.style,style:geometryStyle(config.style),sourceKind:config.kind,kind,mod,seed:config.seed+127*i,
      colors:config.colors.map(retint),
      density:config.density*(mod?.82:1)*(natural?.72:toon?.76:1),
      turbulence:config.turbulence*(natural?.64:toon?1.26:1)}
    if(natural&&!expansion[kind]&&!cinema[kind])r.style='natural'
    ticks.push((updatedRecipe(r)||build)(node,r))
    if(!mod&&['splash','ripple','fountain','wave','waterfall'].includes(kind)&&['Ice','Water','Arcane'].includes(r.element))ticks.push(wetLens(node,r))
    const detailLayer=transport(node,r)
    if(detailLayer)ticks.push(detailLayer)
    if(!mod){
      const space=atmosphere(node,r)
      if(space)ticks.push(space)
    }
    if(!config.loop){
      node.traverse(o=>{
        const mat=o.material
        if(!mat?.isShaderMaterial||mat.uniforms.uPlayEnvelope)return
        // New one-shots supply their own choreography. Soften exterior layers
        // and legacy continuous emitters near the ends of a finite take.
        if(!mod&&expansion[kind])return
        mat.uniforms={...mat.uniforms,uPlayEnvelope:power}
        mat.fragmentShader='uniform float uPlayEnvelope;\n'+mat.fragmentShader.replace(/void\s+main\s*\(\s*(?:void)?\s*\)/,'void renderEffect()')+
          '\nvoid main(){ renderEffect(); gl_FragColor.a *= uPlayEnvelope; }'
      })
    }
    if(mod && config.main!==false) ticks[0].bindLayer?.(kind,node)
  }
  if(config.main!==false)add(config.kind)
  config.mods.forEach((m,i)=>add(m,true,i+1))
  let tempo=config.rate
  function setTransform(scale,height,rate,girth=config.girth??1,stretch=config.stretch??1){
    group.scale.set(girth,stretch,girth).multiplyScalar(scale*config.size)
    group.position.y=height
    tempo=rate
  }
  setTransform(config.scale,config.height,config.rate)
  function update(seconds,wind=windAt(config,seconds)){
    const elapsed=Math.max(0,seconds*config.energy*tempo)
    const raw=repeat?elapsed%cycle:Math.min(cycle,elapsed)
    group.visible=repeat||elapsed<cycle
    // Continuous environmental fields carry their turbulence through the loop point.
    const live=repeat&&config.loop&&!['steps','tracks','elemental','electric','current','kiln','vault'].includes(config.kind)?elapsed:raw
    const rigid=config.shieldMode==='still'
    const t=rigid?cycle*.42:sampleTime(config,live)
    const phase=raw/cycle
    power.value=config.loop?1:T.MathUtils.smoothstep(phase,0,.038)*(1-T.MathUtils.smoothstep(phase,.78,1))
    for(let i=0;i<ticks.length;i++)ticks[i](t,rigid?0:wind[0],rigid?0:wind[1])
  }
  update(0)
  return {group,update,setTransform,get duration(){return cycle/(config.energy*tempo)},repeat,dispose:()=>disposeTree(group)}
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
  function setLOD(n){
    n=Math.max(0,Math.min(3,Number(n)||0))|0
    if(n===level)return
    const budget=[1,.72,.44,.22][n]
    const next=cache.get(n)||createEmitter({...config,lod:n,density:Math.max(.06,config.density*budget),
      quality:n>=2?'eco':config.quality,scale,height,rate})
    next.setTransform(scale,height,rate,girth,stretch)
    next.update(seconds,wind)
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
  function update(s,w){seconds=sourceSeconds(config,s,rate);wind=w;active.update(seconds,w)}
  function setTransform(a,b,c,d=girth,e=stretch){scale=a;height=b;rate=c;girth=d;stretch=e;active.setTransform(a,b,c,d,e)}
  function setDistance(d){setLOD(lodForDistance(d,level))}
  setLOD(config.lod)
  function estimateBytes(){
    let total=0
    for(const emitter of cache.values())total+=footprint(emitter.group)
    return total
  }
  return {group,update,setTransform,setLOD,setDistance,estimateBytes,get lod(){return level},get duration(){return active.duration},get repeat(){return active.repeat},dispose(){for(const fx of cache.values())fx.dispose();cache.clear();group.removeFromParent()}}
}
