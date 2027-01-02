import {legacyShape,toRecord} from './document/adapter.js'
import {stateFor} from './document/state.js'
import {applyLook} from '../engine/looks.js'
import {createVFX,windAt} from '../engine/engine.js'
import {effectView} from '../engine/director.js'
import {hasBlock} from './blocks.js'
import {instantiateBlock} from './blockInstance.js'

const ENV_KEYS=new Set(['style','quality','lod','mood','wind','direction','gusts','exposure','bloom','heat','lightingPower','saturation','contrast','vignette','outline','levels','fringe','softness','facets','resolve','lensBlur','air'])
export function buildLegacyConfig(doc,settings:{lod?:number|'auto',style?:string,colors?:string[],repeat?:boolean,scale?:number,height?:number,rate?:number}={}){
  const rec=toRecord(doc)
  const {style,colors,repeat,scale,height,rate}=settings??{}
  let s=stateFor(rec)
  if(style&&style!==s.style)s={...s,...applyLook(s,style)}
  for(const k of ENV_KEYS)if(k!=='style'&&settings&&k in settings)s[k]=settings[k]
  if(!doc.palette?.length&&Array.isArray(colors)&&colors.length===3)s.colors=colors
  if(typeof repeat==='boolean')s.repeat=repeat
  if(Number.isFinite(scale))s.scale=scale
  if(Number.isFinite(height))s.height=height
  if(Number.isFinite(rate))s.rate=rate
  return {...s,lod:Number(settings?.lod==='auto'?0:settings?.lod??0)|0}
}

function isSimpleLegacy(doc,opts){
  if(opts?.forceModular)return false
  if(doc.colorDirector||doc.beats?.length||doc.timeWarp?.length||doc.postFx?.length)return false
  if(!legacyShape(doc).main)return false
  if(hasBlock(doc.render?.kind??doc.layers?.[0]?.effect?.render?.kind))return false
  for(const l of doc.layers??[]){
    if(l.mute||l.solo||l.transform||l.anchor||(l.speed!=null&&l.speed!==1))return false
    if(l.array||l.motion||l.envelope||l.colorRole||l.beatAnchor||l.part)return false
    if(!l.mod&&l.at&&(l.at[0]!==0||l.at[1]!==1))return false
  }
  return true
}

// A leaf is either a modular block or a legacy renderer. Simple stacks use
// the same renderer but warm it at zero and provide default wind and ground.
export function singleInstance(doc,opts){
  const legacy=isSimpleLegacy(doc,opts)
  if(!legacy){
    if(doc.level!=='effect')return null
    if(hasBlock(doc.render?.kind))return instantiateBlock(doc,opts)
  }
  const cfg=buildLegacyConfig(doc,opts.settings)
  if(legacy&&opts.splitParts)cfg.splitParts=true
  if(legacy&&opts.trackClock)cfg.holdMs=0
  const fx=createVFX(cfg)
  if(legacy)fx.update(0,windAt(cfg,0))
  // On its own a spell lights the preview. In a scene it hands its light to
  // the lamps of the scene.
  const lit=()=>!!opts.ownLights&&'light' in (fx.group.getObjectByName(cfg.kind)?.userData??{})
  const ownLight=()=>{
    const light=lit()&&fx.group.getObjectByName(cfg.kind).userData.light
    return light?[{color:cfg.colors?.[1],...light,own:!light.world,intensity:light.intensity*1.6*(cfg.lightingPower??1)}]:[]
  }
  return {
    group:fx.group,
    get duration(){return fx.duration},
    get repeat(){return fx.repeat},
    get lod(){return fx.lod},
    events:(doc.events??[]).map(e=>({...e})),
    anchors:{origin:[0,0,0],impact:[0,1.2,0],...(legacy?{ground:[0,0,0]}:{}),...(doc.anchors??{})},
    layers:[{as:doc.name||(legacy?'main':'effect'),kind:cfg.kind,at:[0,1],u:0,active:true,muted:false}],
    update:legacy?(t:number,w=windAt(cfg,t),extra?:{beyond?:number,[key:string]:unknown})=>fx.update(t,w,undefined,extra?.beyond):(t:number,w?:number[],extra?:{beyond?:number})=>fx.update(t,w,undefined,extra?.beyond),
    view:(t,aspect,side)=>effectView(cfg,t,aspect,side),
    setLOD:n=>fx.setLOD(n),
    setDistance:d=>fx.setDistance(d),
    setTransform:(...a)=>fx.setTransform(...a as Parameters<typeof fx.setTransform>),
    getLights:ownLight,
    get lit(){return lit()},
    getPostFx:():import('./frameTypes.js').FilmFrame=>({whiteout:0,bloomSpike:0,exposureBoost:1}),
    // What it asks of the picture. Only who has the stage to itself is heard.
    getPicture:()=>fx.group.getObjectByName(cfg.kind)?.userData.picture,
    dispose:()=>fx.dispose()
  }
}
