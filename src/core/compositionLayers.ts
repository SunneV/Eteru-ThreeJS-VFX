import * as T from 'three'
import {bindEnvelopeTree} from './layerEnvelope.js'
import {inferColorRole,resolveRolePalette} from './creativeColor.js'
import {bendsAlongPath,resolveArrayInstances} from './creativeMotion.js'
import {bendEmitter} from './pathBend.js'
import {partPool} from './renderParts.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))

export function baseScaleVec(tr){
  if(!tr||tr.scale==null)return [1,1,1]
  if(Array.isArray(tr.scale))return [tr.scale[0]??1,tr.scale[1]??1,tr.scale[2]??1]
  const s=Number(tr.scale)||1
  return [s,s,s]
}

// Build the recursive layer tree once. The caller supplies the constructor
// so layers and their composition runtime do not depend on each other.
export function compositionLayers(doc,opts,createComposition){
  const group=new T.Group()
  group.name=doc.name||'composition'
  const rawLayers=doc.layers??[]
  const part=partPool()
  const hasSolo=rawLayers.some(l=>l.solo)
  const duration=doc.duration??Math.max(2,...rawLayers.map(l=>(l.effect??l.composition)?.duration??4))
  const repeat=doc.loop??false
  const entries=[]
  const events=[]
  const anchors={origin:[0,0,0],...(doc.anchors??{})}

  // Handle legacy mod layers when a composition mixes a primary preset with mod layers + creative layers
  const firstSub=rawLayers[0]?.effect??rawLayers[0]?.composition
  for(const [layerIdx,layer] of rawLayers.entries()){
    const muted=Boolean(layer.mute)||(hasSolo&&!layer.solo)
    let subDoc=layer.effect??layer.composition
    if(!subDoc)continue
    if(layer.mod&&firstSub?.level==='effect'){
      const modKind=subDoc.render?.kind
      subDoc={
        ...firstSub,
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
  return {group,entries,events,anchors,duration,repeat}
}
