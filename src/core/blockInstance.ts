import * as T from 'three'
import {blockBuilderOf,createBlockContext,defaultsForBlock} from './blocks.js'
import {disposeTree,disposeChildren} from './dispose.js'
import {shadeVolume} from './volume.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))

export function instantiateBlock(doc,opts){
  const kind=doc.render.kind
  const builder=blockBuilderOf(kind)
  if(!builder)throw Error('Block runtime not registered: '+kind)
  const group=new T.Group()
  group.name=doc.name||kind
  const params={...defaultsForBlock(kind),...doc.render.params}
  let lod=opts.lod??0
  let cur=null,parked=null
  const lightOut=[],postOut:import('./frameTypes.js').FilmFrame={whiteout:0,bloomSpike:0,exposureBoost:1}
  const makeInstance=()=>{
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
  function evict(){
    if(!parked)return
    const retired=parked
    parked=null
    retired.instance?.dispose?.()
    disposeChildren(retired.root)
  }
  function moveChildren(from,to){
    if(from.children.length)to.add(...from.children)
  }
  // Keep the public root, transform and child order stable. Only automatic
  // camera changes need a second warm instance. Explicit LOD requests free
  // the previous allocation immediately, including large volume textures.
  function cameraLevel(next){
    if(next===lod||!cur)return
    const hit=parked?.lod===next?parked:null
    if(!hit)evict()
    const previous={root:new T.Group(),instance:cur,lod}
    moveChildren(group,previous.root)
    lod=next
    try{
      if(hit){
        cur=hit.instance
        moveChildren(hit.root,group)
      }else makeInstance()
      parked=previous
    }catch(error){
      disposeChildren(group)
      cur=previous.instance
      lod=previous.lod
      moveChildren(previous.root,group)
      throw error
    }
  }
  return {
    group,
    duration:doc.duration??2.5,
    repeat:doc.loop??false,
    get lod(){return lod},
    events:(doc.events??[]).slice(),
    anchors:doc.anchors??{origin:[0,0,0]},
    update(seconds,wind=[0,0],extraCtx={}){
      if(!cur)return
      lightOut.length=0
      postOut.whiteout=0;postOut.bloomSpike=0;postOut.exposureBoost=1
      cur?.update?.(seconds,{wx:wind[0]??0,wz:wind[1]??0,t:seconds,duration:doc.duration??2.5,lod,...extraCtx})
    },
    getLights:()=>lightOut,
    getPostFx:()=>postOut,
    setLOD(n){
      const next=clamp(Number(n)||0,0,3)|0
      evict()
      if(next===lod||!cur)return
      cameraLevel(next)
      evict()
    },
    setDistance(d){cameraLevel(d>=17.8?3:d>=15.95?2:d>=14.2?1:0)},
    setTransform(scale=1,height=0){if(cur){group.scale.setScalar(scale);group.position.y=height}},
    dispose(){
      if(!cur)return
      const active=cur
      cur=null
      evict()
      active.dispose?.()
      disposeTree(group)
      group.clear()
      lightOut.length=0
      opts=null
    }
  }
}
