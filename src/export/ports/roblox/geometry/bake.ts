import {clipSurfaces} from './coverage.js'
import {sources} from './source.js'
import {survey} from './measure.js'
import {topology} from './topology.js'
import {gather} from './pose.js'
import {batches} from './batches.js'
import {geometryEncoder} from './codec.js'
import {MAX_BYTES,motionCost,occupancy} from './motion.js'

const idle=()=>new Promise(resolve=>setTimeout(resolve,0))

// Bound raw exporter storage to two dense equivalents. On long clips,
// measure the actual mesh islands alive together before cutting detail.
// A fresh topology resets the particle pool after the trial seeks.
async function planFor(src,spec,dense,sample){
  const frames=spec.frames
  const cost=10*frames+12+motionCost(frames)
  const safe=Math.floor((MAX_BYTES-20*frames)/cost)
  const upper=Math.min(spec.maxVertices??7800,dense?safe:2*safe)
  if(upper<=safe)return topology(src.items,upper)
  const trial=topology(src.items,upper)
  if(trial.total<=safe)return trial
  const measure=occupancy(batches(trial))
  const positions=new Float32Array(trial.total*3),rgba=new Uint8Array(trial.total*4)
  const steps=29
  let sum=0
  for(let i=0;i<steps;i++){
    await sample((i+.5)/steps)
    src.read()
    gather(trial,positions,rgba)
    sum+=measure(rgba)
  }
  const estimate=Math.floor(.93*safe*trial.total*steps/Math.max(1,sum))
  return topology(src.items,Math.min(upper,Math.max(safe,estimate)))
}

export async function bakeGeometry(roots,spec,options={}){
  const first=await attempt(roots,spec,options,false)
  // Very short beats can fall between discovery samples. A dense fallback
  // keeps every time sample and releases the first pass before rebuilding.
  return first??attempt(roots,spec,options,true)
}

async function attempt(roots,spec,options,dense){
  const {update,renderer,camera,progress=()=>{},signal,yieldToUI=idle}=options
  const {frames,start,duration,loop}=spec
  const check=()=>signal?.throwIfAborted()
  async function pose(t){
    check()
    await update?.(t)
    check()
  }
  check()
  progress(0,frames)
  await pose(start)
  const src=sources(roots,{renderer,camera})
  try{
    // Discover layers across the timeline before assigning a fixed topology.
    const probes=frames===1?1:Math.min(frames,Math.max(17,Math.ceil(duration/1.5)))
    for(let i=0;i<probes;i++){
      await pose(start+duration*i/(loop?probes:Math.max(1,probes-1)))
      survey(src.read())
      if(i%3===0)await yieldToUI()
    }
    const plan=await planFor(src,spec,dense,async f=>{
      await pose(start+duration*f)
      await yieldToUI()
    })
    const packed=batches(plan)
    const {encode,finish}=geometryEncoder(packed),data=[]
    const positions=new Float32Array(plan.total*3),rgba=new Uint8Array(plan.total*4)
    let bytes=0
    for(let i=0;i<frames;i++){
      if(i%3===0)await yieldToUI()
      await pose(start+duration*i/(loop?frames:Math.max(1,frames-1)))
      src.read()
      gather(plan,positions,rgba)
      const frame=encode(positions,rgba,i===0)
      bytes+=frame.byteLength
      if(bytes>2*MAX_BYTES)throw Error('3D cache is full. Reduce vertex count or shorten the range.')
      data.push(frame)
      progress(i+1,frames)
    }
    const layers=packed.layers.map(row=>row.spec)
    const bake={frames:data,spec:{...spec,...finish(),layers,bytes,vertices:plan.total,
      triangles:layers.reduce((n,a)=>n+a.triangles,0)}}
    if(!dense&&bytes>.94*MAX_BYTES&&clipSurfaces(bake,true)>MAX_BYTES)return null
    return bake
  }finally{src.dispose()}
}

export async function bakeStage(stage,spec,options){
  const batch=stage.beginCapture(256,256,true)
  try{
    const {renderer,roots}=batch.profileContext()
    return await bakeGeometry(roots,spec,{...options,renderer,camera:stage.camera,update:t=>batch.frame(t)})
  }finally{batch.close()}
}
