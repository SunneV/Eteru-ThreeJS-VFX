// General composition runtime (spec §1–§5) + Step 7 component mixing + Creative authoring
// (spatial arrays/cloners, analytic 3D motion trajectories, envelopes, Smart Color Director,
// and composition-level TimeWarp / PostFX).
// Legacy `mods` presets route through createVFX unchanged (0 golden diffs).
import * as T from 'three'
import {legacyShape,toRecord} from './document/adapter.js'
import {stateFor} from './document/state.js'
import {applyLook} from '../engine/looks.js'
import {createVFX,disposeTree,windAt} from '../engine/engine.js'
import {shadeVolume} from './volume.js'
import {blockBuilderOf,createBlockContext,defaultsForBlock,hasBlock} from './blocks.js'
import {evolvePaletteAt,inferColorRole,resolveRolePalette} from './creativeColor.js'
import {bendsAlongPath,evalEnvelope,evalMotionAt,resolveArrayInstances,sampleMotionCurve} from './creativeMotion.js'
import {bendEmitter} from './pathBend.js'
import {warpClock} from './warpClock.js'
import {partPool} from './renderParts.js'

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

function baseScaleVec(tr){
  if(!tr||tr.scale==null)return [1,1,1]
  if(Array.isArray(tr.scale))return [tr.scale[0]??1,tr.scale[1]??1,tr.scale[2]??1]
  const s=Number(tr.scale)||1
  return [s,s,s]
}

export function buildCompWarp(warps,duration){
  const list=(warps??[]).filter(w=>!w.mute).sort((a,b)=>a.at[0]-b.at[0])
  if(!list.length){
    return {displayToSim:t=>Math.max(0,t),rateAt:()=>1}
  }
  const cuts=new Set([0,1])
  for(const w of list){cuts.add(clamp(w.at[0],0,1));cuts.add(clamp(w.at[1],0,1))}
  const sorted=[...cuts].sort((a,b)=>a-b)
  const segments=[],ramps=[]
  let simAcc=0
  for(let i=0;i<sorted.length-1;i++){
    const a=sorted[i],b=sorted[i+1],mid=(a+b)*.5
    if(b-a<1e-6)continue
    const active=list.find(w=>mid>=w.at[0]&&mid<=w.at[1])
    const rate=active?active.rate:1
    const dtSim=(b-a)*duration*rate
    segments.push({a,b,rate,simA:simAcc,simB:simAcc+dtSim})
    ramps.push(active?.rampSeconds??0)
    simAcc+=dtSim
  }
  return warpClock(segments,ramps,duration)
}

function bindEnvelopeTree(rootGroup,basePalette){
  const powerUniform={value:1}
  const basicMats=[]
  const opaque=new Set()
  const seen=new Set()
  const colorBindings=[]
  const baseCols=(basePalette??[]).map(h=>new T.Color(h))

  rootGroup.traverse(obj=>{
    if(!obj.material)return
    for(const mat of [].concat(obj.material)){
      if(!mat||seen.has(mat))continue
      seen.add(mat)
      if(!mat.transparent)opaque.add(mat)
      if(mat.isShaderMaterial){
        // Keep the emitter's own uPlayEnvelope independent of clip edges.
        // Nested compositions multiply the inherited transition as well.
        const old=mat.uniforms.uLayerOpacity
        mat.uniforms={...mat.uniforms,uLayerOpacity:old?{get value(){return old.value*powerUniform.value}}:powerUniform}
        if(!old){
          const output=mat.premultipliedAlpha?'gl_FragColor':'gl_FragColor.a'
          mat.fragmentShader='uniform float uLayerOpacity;\n'+
            mat.fragmentShader.replace(/void\s+main\s*\(\s*(?:void)?\s*\)/,'void drawLayerSurface()')+
            '\nvoid main(){drawLayerSurface();'+output+'*=uLayerOpacity;}'
          mat.needsUpdate=true
        }
        if(mat.uniforms){
          for(const u of Object.values(mat.uniforms)){
            const val=u?.value
            if(val?.isColor&&baseCols.length===3){
              let bestIdx=-1,bestDist=0.06
              for(let ci=0;ci<3;ci++){
                const bc=baseCols[ci]
                const d=Math.hypot(val.r-bc.r,val.g-bc.g,val.b-bc.b)
                if(d<bestDist){bestDist=d;bestIdx=ci}
              }
              if(bestIdx>=0)colorBindings.push({color:val,index:bestIdx})
            }
          }
        }
      }else{
        if(mat.userData.__baseOpacity===undefined)mat.userData.__baseOpacity=mat.opacity??1
        if(mat.userData.__wasTransparent===undefined)mat.userData.__wasTransparent=Boolean(mat.transparent)
        basicMats.push(mat)
        if(mat.color?.isColor&&baseCols.length===3){
          let bestIdx=-1,bestDist=0.06
          for(let ci=0;ci<3;ci++){
            const bc=baseCols[ci]
            const d=Math.hypot(mat.color.r-bc.r,mat.color.g-bc.g,mat.color.b-bc.b)
            if(d<bestDist){bestDist=d;bestIdx=ci}
          }
          if(bestIdx>=0)colorBindings.push({color:mat.color,index:bestIdx})
        }
      }
    }
  })

  let lastPower=1
  let lastPaletteKey=''
  return {
    setAlpha(alpha){
      const a=clamp(alpha,0,1)
      if(Math.abs(a-lastPower)<1e-4)return
      lastPower=a
      powerUniform.value=a
      for(const mat of opaque){
        const blend=a<.999
        if(mat.transparent!==blend){mat.transparent=blend;mat.needsUpdate=true}
      }
      for(const mat of basicMats){
        if(a<0.999)mat.transparent=true
        else mat.transparent=mat.userData.__wasTransparent
        mat.opacity=mat.userData.__baseOpacity*a
      }
    },
    setPalette(cols){
      if(!colorBindings.length||!Array.isArray(cols)||cols.length<3)return
      const key=cols.join(',')
      if(key===lastPaletteKey)return
      lastPaletteKey=key
      for(const b of colorBindings){
        b.color.set(cols[b.index])
      }
    }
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
    // Keep the layer root attached when rebuilding its detail level.
    for(const child of [...group.children])disposeTree(child)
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
    ctx.pathMotion=opts.pathMotion
    ctx.bendPath=opts.bendPath
    cur=!builder.handlesMedium&&params.medium&&params.medium!=='none'?shadeVolume(ctx,params,builder):builder(ctx,params)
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
    if(opts.splitParts)cfg.splitParts=true
    if(opts.trackClock)cfg.holdMs=0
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
  const part=partPool()
  const hasSolo=rawLayers.some(l=>l.solo)
  const duration=doc.duration??Math.max(2,...rawLayers.map(l=>(l.effect??l.composition)?.duration??4))
  const repeat=doc.loop??false
  let warp=buildCompWarp(doc.timeWarp,duration)
  let authoredPost=doc.postFx??[]
  const entries=[]
  const events=[]
  const anchors={origin:[0,0,0],...(doc.anchors??{})}
  let curNorm=0

  // Handle legacy mod layers when a composition mixes a primary preset with mod layers + creative layers
  const firstSub=rawLayers[0]?.effect??rawLayers[0]?.composition
  for(const [layerIdx,layer] of rawLayers.entries()){
    const muted=Boolean(layer.mute)||(hasSolo&&!layer.solo)
    let subDoc=layer.effect??layer.composition
    if(!subDoc)continue
    if(layer.mod&&firstSub?.level==='effect'){
      const modKind=subDoc.render?.kind
      subDoc={
        ...structuredClone(firstSub),
        name:layer.as,
        seed:((firstSub.seed??doc.seed??1)+127*(layerIdx+1))>>>0,
        render:{kind:modKind,params:{...(firstSub.render?.params??{})}}
      }
    }
    const rendererName=subDoc.render?.kind??subDoc.name??'layer'
    const baseRole=layer.colorRole||'auto'
    const effectiveRole=baseRole==='auto'?inferColorRole(rendererName,layer.as):baseRole
    const layerPalette=(doc.colorDirector&&doc.colorDirector.enabled!==false)
      ?resolveRolePalette(doc.colorDirector,baseRole,subDoc.palette??doc.palette??opts.settings?.colors,rendererName,layer.as)
      :(subDoc.palette??doc.palette??opts.settings?.colors??['#201438','#ff7722','#fff4d0'])

    const basePos=layer.transform?.position?.slice()??[0,0,0]
    const baseRot=layer.transform?.rotation?.slice()??[0,0,0]
    const baseScl=baseScaleVec(layer.transform)
    const bend=bendsAlongPath(layer)
    const pathMotion=!!layer.motion?.mode&&layer.motion.mode!=='static'
    const arraySpecs=resolveArrayInstances(layer.array,subDoc.seed??doc.seed??1)

    const holder=new T.Group()
    holder.name=layer.as
    holder.userData.layerAs=layer.as
    group.add(holder)

    const clones=[]
    for(const instSpec of arraySpecs){
      const instDoc={
        ...subDoc,
        palette:layerPalette,
        seed:((subDoc.seed??doc.seed??1)+instSpec.index*131)>>>0
      }
      const build=()=>createComposition(instDoc,{
        ...opts,
        splitParts:!!layer.part,
        pathMotion,bendPath:bend,
        trackClock:opts.trackClock||!!doc.cameraTrack,
        settings:{...opts.settings,colors:layerPalette,repeat:subDoc.loop??false}
      })
      const child=layer.part?part(layer,instDoc,build):build()
      child.update?.(0)
      const cloneNode=new T.Group()
      cloneNode.name=layer.as+'#'+instSpec.index
      cloneNode.userData.layerAs=layer.as
      cloneNode.add(child.group)
      holder.add(cloneNode)
      const envBinder=(layer.envelope||doc.colorDirector)?bindEnvelopeTree(child.group,layerPalette):null
      const curve=bend?bendEmitter(cloneNode,layer.motion):null
      clones.push({spec:instSpec,node:cloneNode,child,envBinder,curve,trailLength:subDoc.render?.params?.length??0})
    }

    const at=layer.at??[0,1]
    const speed=layer.speed??1
    const item={
      as:layer.as,
      index:layerIdx,
      kind:rendererName,
      colorRole:effectiveRole,
      rawRole:baseRole,
      palette:layerPalette,
      at,
      speed,
      loop:Boolean(subDoc.loop),
      muted,
      solo:Boolean(layer.solo),
      anchor:layer.anchor??null,
      beatAnchor:layer.beatAnchor??null,
      basePos,
      baseRot,
      baseScl,
      array:layer.array??null,
      motion:layer.motion??null,
      envelope:layer.envelope??null,
      holder,
      clones,
      livePos:basePos.slice(),
      liveRot:baseRot.slice(),
      u:0,
      active:false,
      wasActive:false
    }
    entries.push(item)

    const primaryChild=clones[0]?.child
    for(const [ak,pt] of Object.entries(primaryChild?.anchors??{})){
      anchors[layer.as+'.'+ak]=[basePos[0]+pt[0],basePos[1]+pt[1],basePos[2]+pt[2]]
    }
    const span=at[1]-at[0]
    for(const ev of primaryChild?.events??[]){
      const mappedAt=clamp(at[0]+(ev.at/speed)*span,0,1)
      events.push({...ev,at:mappedAt,layer:layer.as})
    }
  }
  events.sort((a,b)=>a.at-b.at)

  function resolveAnchorAt(anchorRef){
    if(!anchorRef||anchorRef.includes('..'))return null
    return opts.anchors?.get?.(anchorRef)??anchors[anchorRef]??null
  }

  // Display layout edits on the existing meshes during pointer capture.
  // Topology, child recipes and the event schedule change on commit only.
  function previewLayers(layers,draft){
    if(!layers||layers.length!==entries.length||entries.some((e,i)=>layers[i]?.as!==e.as))return false
    if(draft){
      authoredPost=draft.postFx??[]
      if(draft.timeWarp?.length||doc.timeWarp?.length)warp=buildCompWarp(draft.timeWarp,duration)
    }
    for(const item of entries){
      const layer=layers[item.index]
      item.basePos=layer.transform?.position?.slice()??[0,0,0]
      item.baseRot=layer.transform?.rotation?.slice()??[0,0,0]
      item.baseScl=baseScaleVec(layer.transform)
      item.motion=layer.motion??null
      item.envelope=layer.envelope??null
      item.at=layer.at??[0,1]
      item.speed=layer.speed??1
      item.anchor=layer.anchor??null
      if(layer.array){
        const sub=layer.effect??layer.composition
        const specs=resolveArrayInstances(layer.array,sub?.seed??doc.seed??1)
        if(specs.length===item.clones.length)item.clones.forEach((clone,i)=>{clone.spec=specs[i]})
      }
    }
    return true
  }

  function update(seconds,wind=[0,0],extraCtx={}){
    const rawT=Math.max(0,seconds)
    const warpedT=doc.timeWarp?.length?warp.displayToSim(rawT):rawT
    const p=repeat?(warpedT/duration)%1:clamp(warpedT/duration,0,1)
    // Post-processing clips are positioned on the editor's display clock.
    curNorm=repeat?(rawT/duration)%1:clamp(rawT/duration,0,1)
    for(const item of entries){
      if(item.muted){
        item.holder.visible=false
        item.active=false
        item.u=0
        continue
      }
      const [a,b]=item.at
      const inWin=(p>=a-1e-6&&p<=b+1e-6)
      item.active=inWin
      item.holder.visible=inWin
      if(!inWin){
        item.u=0
        if(item.wasActive){
          item.wasActive=false
          for(const cl of item.clones){
            cl.node.visible=true
            cl.child.update?.(0,wind,extraCtx)
          }
        }
        continue
      }
      item.wasActive=true

      const span=Math.max(1e-5,b-a)
      const windowFrac=clamp((p-a)/span,0,1)
      const anchorOffset=item.anchor?resolveAnchorAt(item.anchor):null

      // Evaluate lead trajectory for readouts & gizmos
      const leadMotion=evalMotionAt(item.motion,item.basePos,item.baseRot,windowFrac)
      const anchorGain=(anchorOffset&&(!item.motion?.detachAt||!leadMotion.detached))?anchorOffset:[0,0,0]
      item.anchorOffset=anchorGain
      item.livePos=[
        leadMotion.position[0]+anchorGain[0],
        leadMotion.position[1]+anchorGain[1],
        leadMotion.position[2]+anchorGain[2]
      ]
      item.liveRot=leadMotion.rotation

      for(const cl of item.clones){
        const {spec,node,child,envBinder}=cl
        const delayedFrac=windowFrac-spec.delayNorm
        if(delayedFrac<-1e-6){
          node.visible=false
          continue
        }
        node.visible=true
        const activeSpan=Math.max(1e-4,1-spec.delayNorm)
        const uRaw=(delayedFrac/activeSpan)*item.speed
        const uLocal=item.loop?(uRaw%1):clamp(uRaw,0,1)
        if(spec.index===0)item.u=uLocal

        const mot=evalMotionAt(item.motion,item.basePos,item.baseRot,clamp(delayedFrac/activeSpan,0,1))
        const aOff=(anchorOffset&&(!item.motion?.detachAt||!mot.detached))?anchorOffset:[0,0,0]
        const env=evalEnvelope(item.envelope,uLocal,clamp(delayedFrac/activeSpan,0,1))
        cl.alpha=env.alpha
        node.visible=env.alpha>0

        // Rotate array offset by base yaw so patterns orient with the layer
        const cy=Math.cos(mot.rotation[1]),sy=Math.sin(mot.rotation[1])
        const ox=spec.offset[0]*cy+spec.offset[2]*sy
        const oz=-spec.offset[0]*sy+spec.offset[2]*cy

        node.position.set(
          mot.position[0]+aOff[0]+ox,
          mot.position[1]+aOff[1]+spec.offset[1]+env.lift,
          mot.position[2]+aOff[2]+oz
        )
        node.rotation.set(
          mot.rotation[0]+spec.rotationOffset[0],
          mot.rotation[1]+spec.rotationOffset[1]+env.turn,
          mot.rotation[2]+spec.rotationOffset[2]
        )
        const sMul=spec.scaleMul*env.scale
        node.scale.set(
          item.baseScl[0]*sMul,
          item.baseScl[1]*sMul,
          item.baseScl[2]*sMul
        )

        if(envBinder){
          envBinder.setAlpha(clamp(env.alpha*env.intensity*spec.intensityMul,0,1.5))
          if(Math.abs(env.decayShift)>1e-3){
            envBinder.setPalette(evolvePaletteAt(item.palette,uLocal,env.decayShift))
          }else{
            envBinder.setPalette(item.palette)
          }
        }

        const localSec=uLocal*child.duration
        child.update(localSec,wind,extraCtx)
        cl.curve?.update(item.motion,mot,cl.trailLength)
      }
      anchors[item.as+'.origin']=item.livePos.slice()
    }
  }
  update(0)

  function detail(method,value){
    for(const e of entries)for(const c of e.clones){
      const previous=c.child.lod
      c.child[method](value)
      if(previous===c.child.lod)continue
      if(c.envBinder)c.envBinder=bindEnvelopeTree(c.child.group,e.palette)
      c.curve?.refresh()
    }
  }
  return {
    group,
    duration,
    repeat,
    events,
    anchors,
    get layers(){return entries.map(e=>({as:e.as,kind:e.kind,at:e.at,u:e.u,active:e.active,muted:e.muted,solo:e.solo,colorRole:e.colorRole,palette:e.palette,position:e.livePos,basePosition:e.basePos,rotation:e.liveRot}))},
    previewLayers,
    getLayerStates(){
      return entries.map(e=>({
        as:e.as,
        index:e.index,
        kind:e.kind,
        at:e.at,
        u:e.u,
        active:e.active,
        muted:e.muted,
        solo:e.solo,
        colorRole:e.colorRole,
        palette:e.palette,
        basePosition:e.basePos.slice(),
        anchorOffset:e.anchorOffset?.slice()??[0,0,0],
        livePosition:e.livePos.slice(),
        baseRotation:e.baseRot.slice(),
        liveRotation:e.liveRot.slice(),
        baseScale:e.baseScl.slice(),
        clonePositions:e.clones.map(c=>[c.node.position.x,c.node.position.y,c.node.position.z]),
        motionCurve:sampleMotionCurve(e.motion,e.basePos,e.baseRot,28,10)
      }))
    },
    getLights:()=>entries.flatMap(e=>e.muted||!e.active?[]:e.clones.flatMap(c=>c.node.visible?
      (c.child.getLights?.()??[]).map(l=>{
        const position=new T.Vector3().fromArray(l.position??[0,0,0]).multiply(c.node.scale)
          .applyQuaternion(c.node.quaternion).add(c.node.position).toArray()
        return {...l,position,intensity:(l.intensity??4)*c.alpha}
      }):[])),
    getPostFx:()=>{
      const agg={whiteout:0,bloomSpike:0,exposureBoost:1,impactInk:0,fadeBlack:0,rush:0,impact:0}
      for(const pf of authoredPost){
        if(!pf.mute&&curNorm>=pf.at[0]&&curNorm<=pf.at[1]){
          const mid=(pf.at[0]+pf.at[1])*0.5,half=Math.max(1e-4,(pf.at[1]-pf.at[0])*0.5)
          const env=1-Math.min(1,Math.abs(curNorm-mid)/half)
          agg.whiteout=Math.max(agg.whiteout,(pf.whiteout??0)*env)
          agg.bloomSpike=Math.max(agg.bloomSpike,(pf.bloomSpike??0)*env)
          if(pf.exposure)agg.exposureBoost=1+(pf.exposure-1)*env
          agg.impactInk=Math.max(agg.impactInk,(pf.impactInk??0)*env)
          agg.fadeBlack=Math.max(agg.fadeBlack,(pf.fadeBlack??0)*env)
          agg.rush=Math.max(agg.rush,(pf.rush??0)*env)
          agg.impact=Math.max(agg.impact,(pf.impact??0)*env)
        }
      }
      for(const e of entries)if(!e.muted&&e.active){
        for(const c of e.clones)if(c.node.visible){
          const p=c.child.getPostFx?.()
          if(p){
            agg.whiteout=Math.max(agg.whiteout,(p.whiteout??0)*c.alpha)
            agg.bloomSpike=Math.max(agg.bloomSpike,(p.bloomSpike??0)*c.alpha)
            if(p.exposureBoost&&p.exposureBoost!==1)agg.exposureBoost=1+(p.exposureBoost-1)*c.alpha
          }
        }
      }
      return agg
    },
    recolorLive(directorSpec){
      for(const e of entries){
        if(e.rawRole==='locked')continue
        e.palette=resolveRolePalette(directorSpec,e.rawRole,e.palette,e.kind,e.as)
        for(const c of e.clones)c.envBinder?.setPalette(e.palette)
      }
    },
    update,
    setLOD:n=>detail('setLOD',n),
    setDistance:d=>detail('setDistance',d),
    setTransform:(scale=1,height=0)=>{group.scale.setScalar(scale);group.position.y=height},
    dispose:()=>{for(const e of entries)for(const c of e.clones){c.curve?.dispose();c.child.dispose()}disposeTree(group)}
  }
}
