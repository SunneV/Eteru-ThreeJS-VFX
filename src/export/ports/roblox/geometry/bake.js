import {sources} from './source.js'
import {survey} from './measure.js'
import {topology} from './topology.js'
import {gather} from './pose.js'
import {batches} from './batches.js'
import {geometryEncoder} from './codec.js'

const MAX_BYTES=48*1024*1024
const idle=()=>new Promise(resolve=>setTimeout(resolve,0))

export async function bakeGeometry(roots,spec,options={}){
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
    const limit=Math.min(spec.maxVertices??7800,Math.floor((MAX_BYTES-16*frames)/(10*frames+12)))
    const plan=topology(src.items,limit)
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
      if(bytes>MAX_BYTES)throw Error('3D cache is full. Reduce vertex count or shorten the range.')
      data.push(frame)
      progress(i+1,frames)
    }
    const layers=packed.layers.map(row=>row.spec)
    return {frames:data,spec:{...spec,...finish(),layers,bytes,vertices:plan.total,
      triangles:layers.reduce((n,a)=>n+a.triangles,0)}}
  }finally{src.dispose()}
}

export async function bakeStage(stage,spec,options){
  const batch=stage.beginCapture(256,256,true)
  try{
    const {renderer,roots}=batch.profileContext()
    return await bakeGeometry(roots,spec,{...options,renderer,camera:stage.camera,update:t=>batch.frame(t)})
  }finally{batch.close()}
}
