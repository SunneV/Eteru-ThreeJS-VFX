import {editCue,moveMarker} from './creativeCues.js'

export const layerLimit=64
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const round=x=>+x.toFixed(7)
export const spanOf=layer=>layer.at??[0,1]

// The snap radius is measured in screen pixels. For a move, compare both
// edges to every target, never compare a snapped edge with an unsnapped zero.
function snapDelta(doc,edges,delta,op){
  if(op.free)return delta
  const targets=[0,1,op.playhead]
  for(const beat of doc.beats??[])if(beat.id!==op.beat)targets.push(beat.at)
  for(const layer of doc.layers){
    if(layer.as===op.name||(op.beat&&layer.beatAnchor===op.beat))continue
    targets.push(...spanOf(layer))
  }
  let best=6/op.width,result=delta
  for(const edge of edges)for(const t of targets){
    const shift=t-edge,d=Math.abs(shift-delta)
    if(d<best){result=shift;best=d}
  }
  return result
}

function shiftWindow(layer,delta){
  const [a,b]=spanOf(layer)
  return {...layer,at:[round(a+delta),round(b+delta)]}
}

export function moveBeat(doc,op,delta){
  const original=doc.beats.find(b=>b.id===op.beat)
  return moveMarker(doc,op.beat,snapDelta(doc,[original.at],delta,op))
}

export function moveClip(doc,op,delta){
  const layers=doc.layers.slice(),i=op.index,layer=layers[i]
  const [a,b]=spanOf(layer),span=b-a
  const minSpan=Math.min(.01/op.duration,span)
  if(op.operation==='move'){
    const shift=clamp(snapDelta(doc,[a,b],delta,op),-a,1-b)
    layers[i]=shiftWindow(layer,shift)
  }else if(op.operation==='trimL'||op.operation==='trimR'){
    const left=op.operation==='trimL',edge=left?a:b
    const t=edge+snapDelta(doc,[edge],delta,op)
    const at=left?[round(clamp(t,0,b-minSpan)),b]:[a,round(clamp(t,a+minSpan,1))]
    if(at[1]<=at[0])return doc
    layers[i]={...layer,at}
    if(op.alt)layers[i].speed=round(clamp((layer.speed??1)*span/(at[1]-at[0]),.001,16))
  }else{
    const sign=op.operation==='fadeIn'?1:-1
    const envelope={...layer.envelope}
    envelope[op.operation]=round(clamp((envelope[op.operation]??0)+sign*delta/span,0,.95))
    layers[i]={...layer,envelope}
  }
  return {...doc,layers}
}

export function reorder(doc,from,insertAt){
  const layers=doc.layers.slice()
  const [layer]=layers.splice(from,1)
  layers.splice(insertAt>from?insertAt-1:insertAt,0,layer)
  if(layers[0].mod||layers[from]===layer)return doc
  return {...doc,layers}
}

export function moveCue(doc,op,delta){
  const {key,index}=op.cue
  const list=doc[key].slice()
  const clip=list[index]
  const [a,b]=clip.at
  const edge=op.operation==='trimL'?a:b
  const shift=snapDelta(doc,op.operation==='move'?[a,b]:[edge],delta,op)
  const min=Math.min(.01/op.duration,b-a)
  if(op.operation==='move')list[index]=shiftWindow(clip,clamp(shift,-a,1-b))
  else list[index]={...clip,at:op.operation==='trimL'?[round(clamp(a+shift,0,b-min)),b]:[a,round(clamp(b+shift,a+min,1))]}
  return {...doc,[key]:list}
}

export function cueEdit(doc,{key,index},action){
  const clips=doc[key]?.slice()
  if(!clips?.[index])return null
  clips[index]={...clips[index]}
  const next={...doc,[key]:clips}
  return editCue(next,key,index,action)?next:null
}
