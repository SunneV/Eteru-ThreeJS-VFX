// General composition runtime (spec §1–§5) + Step 7 component mixing.
// Legacy `mods` presets route through createVFX unchanged (0 golden diffs).
import * as T from 'three'
import {legacyShape,toRecord} from './document/adapter.js'
import {stateFor} from './document/state.js'
import {applyLook} from '../engine/looks.js'
import {createVFX,disposeTree,windAt} from '../engine/engine.js'
import {shadeVolume} from './volume.js'
import {blockBuilderOf,createBlockContext,defaultsForBlock,hasBlock} from './blocks.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))

function applyTransform(node,tr){
  if(!tr)return
  if(tr.position)node.position.set(tr.position[0],tr.position[1],tr.position[2])
  if(tr.rotation)node.rotation.set(tr.rotation[0],tr.rotation[1],tr.rotation[2])
  if(tr.scale!=null){
    if(Array.isArray(tr.scale))node.scale.set(tr.scale[0],tr.scale[1],tr.scale[2])
    else node.scale.setScalar(tr.scale)
  }
}

const ENV_KEYS=new Set(['style','quality','lod','mood','wind','direction','gusts','exposure','bloom','heat','lightingPower','saturation','contrast','vignette','outline','levels','fringe','softness','facets','resolve','lensBlur','air'])
export function buildLegacyConfig(doc,settings={}){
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
  if(!legacyShape(doc).main)return false
  if(hasBlock(doc.render?.kind??doc.layers?.[0]?.effect?.render?.kind))return false
  for(const l of doc.layers??[]){
    if(l.mute||l.solo||l.transform||l.anchor||(l.speed!=null&&l.speed!==1))return false
    if(!l.mod&&l.at&&(l.at[0]!==0||l.at[1]!==1))return false
  }
  return true
}

function instantiateBlock(doc,opts){
  const kind=doc.render.kind
  const builder=blockBuilderOf(kind)
  if(!builder)throw Error('Block runtime not registered: '+kind)
  const group=new T.Group()
  group.name=doc.name||kind
  const params={...defaultsForBlock(kind),...doc.render.params}
  let lod=opts.lod??0
  let cur=null
  const lightOut=[],postOut={whiteout:0,bloomSpike:0,exposureBoost:1}
  const makeInstance=()=>{
    cur?.dispose?.()
    disposeTree(group)
    const ctx=createBlockContext({
      group,
      palette:doc.palette??opts.settings?.colors??['#201438','#ff7722','#fff4d0'],
      seed:doc.seed??1,
      lod,
      style:opts.style??opts.settings?.style??'cinematic',
      size:params.size??1,
      scale:params.scale??1,
      duration:doc.duration??2.5,
      anchors:opts.anchors,
      fields:opts.fields,
      emitLight:l=>{if(lightOut.length<8)lightOut.push(l)},
      emitPost:p=>{
        if(p.whiteout!=null)postOut.whiteout=Math.max(postOut.whiteout,p.whiteout)
        if(p.bloomSpike!=null)postOut.bloomSpike=Math.max(postOut.bloomSpike,p.bloomSpike)
        if(p.exposureBoost!=null)postOut.exposureBoost=p.exposureBoost
      },
      debug:opts.debug
    })
    cur=params.medium&&params.medium!=='none'?shadeVolume(ctx,params,builder):builder(ctx,params)
  }
  makeInstance()
  return {
    group,
    duration:doc.duration??2.5,
    repeat:doc.loop??false,
    get lod(){return lod},
    events:(doc.events??[]).slice(),
    anchors:doc.anchors??{origin:[0,0,0]},
    update(seconds,wind=[0,0],extraCtx={}){
      lightOut.length=0
      postOut.whiteout=0;postOut.bloomSpike=0;postOut.exposureBoost=1
      cur?.update?.(seconds,{wx:wind[0]??0,wz:wind[1]??0,t:seconds,duration:doc.duration??2.5,lod,...extraCtx})
    },
    getLights:()=>lightOut,
    getPostFx:()=>postOut,
    setLOD(n){
      const next=clamp(Number(n)||0,0,3)|0
      if(next===lod)return
      lod=next;makeInstance()
    },
    setDistance(d){this.setLOD(d>=17.8?3:d>=15.95?2:d>=14.2?1:0)},
    setTransform(scale=1,height=0){group.scale.setScalar(scale);group.position.y=height},
    dispose(){cur?.dispose?.();disposeTree(group)}
  }
}

export function createComposition(doc,opts={}){
  if(isSimpleLegacy(doc,opts)){
    const cfg=buildLegacyConfig(doc,opts.settings)
    const fx=createVFX(cfg)
    const w0=windAt(cfg,0)
    fx.update(0,w0)
    return {
      group:fx.group,
      get duration(){return fx.duration},
      get repeat(){return fx.repeat},
      get lod(){return fx.lod},
      events:(doc.events??[]).map(e=>({...e})),
      anchors:{origin:[0,0,0],impact:[0,1.2,0],ground:[0,0,0],...(doc.anchors??{})},
      layers:[{as:doc.name||'main',kind:cfg.kind,at:[0,1],u:0,active:true,muted:false}],
      update:(t,w=windAt(cfg,t))=>fx.update(t,w),
      setLOD:n=>fx.setLOD(n),
      setDistance:d=>fx.setDistance(d),
      setTransform:(...a)=>fx.setTransform(...a),
      getLights:()=>[],
      getPostFx:()=>({whiteout:0,bloomSpike:0,exposureBoost:1}),
      dispose:()=>fx.dispose()
    }
  }

  if(doc.level==='effect'){
    if(hasBlock(doc.render?.kind))return instantiateBlock(doc,opts)
    const cfg=buildLegacyConfig(doc,opts.settings)
    const fx=createVFX(cfg)
    return {
      group:fx.group,
      get duration(){return fx.duration},
      get repeat(){return fx.repeat},
      get lod(){return fx.lod},
      events:(doc.events??[]).map(e=>({...e})),
      anchors:{origin:[0,0,0],impact:[0,1.2,0],...(doc.anchors??{})},
      layers:[{as:doc.name||'effect',kind:cfg.kind,at:[0,1],u:0,active:true,muted:false}],
      update:(t,w)=>fx.update(t,w),
      setLOD:n=>fx.setLOD(n),
      setDistance:d=>fx.setDistance(d),
      setTransform:(...a)=>fx.setTransform(...a),
      getLights:()=>[],
      getPostFx:()=>({whiteout:0,bloomSpike:0,exposureBoost:1}),
      dispose:()=>fx.dispose()
    }
  }

  const group=new T.Group()
  group.name=doc.name||'composition'
  const rawLayers=doc.layers??[]
  const hasSolo=rawLayers.some(l=>l.solo)
  const duration=doc.duration??Math.max(2,...rawLayers.map(l=>(l.effect??l.composition)?.duration??4))
  const repeat=doc.loop??false
  const entries=[]
  const byAs=new Map()
  const events=[]
  const anchors={origin:[0,0,0],...(doc.anchors??{})}

  for(const layer of rawLayers){
    const muted=Boolean(layer.mute)||(hasSolo&&!layer.solo)
    const subDoc=layer.effect??layer.composition
    if(!subDoc)continue
    const child=createComposition(subDoc,{
      ...opts,
      settings:{...opts.settings,colors:subDoc.palette??doc.palette??opts.settings?.colors,repeat:subDoc.loop??false}
    })
    const holder=new T.Group()
    holder.name=layer.as
    holder.add(child.group)
    applyTransform(holder,layer.transform)
    group.add(holder)
    const at=layer.at??[0,1]
    const speed=layer.speed??1
    const item={as:layer.as,at,speed,loop:Boolean(subDoc.loop),muted,anchor:layer.anchor,holder,child,basePos:holder.position.clone(),u:0,active:true}
    entries.push(item)
    byAs.set(layer.as,item)
    for(const [ak,pt] of Object.entries(child.anchors??{})){
      anchors[layer.as+'.'+ak]=pt
    }
    const span=at[1]-at[0]
    for(const ev of child.events??[]){
      const mappedAt=clamp(at[0]+(ev.at/speed)*span,0,1)
      events.push({...ev,at:mappedAt,layer:layer.as})
    }
  }
  events.sort((a,b)=>a.at-b.at)

  function update(seconds,wind=[0,0],extraCtx={}){
    const t=Math.max(0,seconds)
    const p=repeat?(t/duration)%1:clamp(t/duration,0,1)
    for(const item of entries){
      if(item.muted){item.holder.visible=false;item.active=false;continue}
      const [a,b]=item.at
      const inWin=(p>=a-1e-6&&p<=b+1e-6)
      item.active=inWin
      item.holder.visible=inWin
      if(!inWin)continue
      if(item.anchor&&!item.anchor.includes('..')){
        const resolved=opts.anchors?.get?.(item.anchor)??anchors[item.anchor]
        if(resolved)item.holder.position.set(item.basePos.x+resolved[0],item.basePos.y+resolved[1],item.basePos.z+resolved[2])
      }
      const span=Math.max(1e-5,b-a)
      let localNorm=((p-a)/span)*item.speed
      if(item.loop)localNorm%=1
      else localNorm=clamp(localNorm,0,1)
      item.u=localNorm
      const localSec=localNorm*item.child.duration
      item.child.update(localSec,wind,extraCtx)
    }
  }
  update(0)

  return {
    group,
    duration,
    repeat,
    events,
    anchors,
    get layers(){return entries.map(e=>({as:e.as,at:e.at,u:e.u,active:e.active,muted:e.muted}))},
    getLights:()=>entries.flatMap(e=>e.muted||!e.active?[]:e.child.getLights?.()??[]),
    getPostFx:()=>{
      const agg={whiteout:0,bloomSpike:0,exposureBoost:1}
      for(const e of entries)if(!e.muted&&e.active){
        const p=e.child.getPostFx?.()
        if(p){
          agg.whiteout=Math.max(agg.whiteout,p.whiteout??0)
          agg.bloomSpike=Math.max(agg.bloomSpike,p.bloomSpike??0)
          if(p.exposureBoost&&p.exposureBoost!==1)agg.exposureBoost=p.exposureBoost
        }
      }
      return agg
    },
    update,
    setLOD:n=>{for(const e of entries)e.child.setLOD(n)},
    setDistance:d=>{for(const e of entries)e.child.setDistance(d)},
    setTransform:(scale=1,height=0)=>{group.scale.setScalar(scale);group.position.y=height},
    dispose:()=>{for(const e of entries)e.child.dispose();disposeTree(group)}
  }
}
