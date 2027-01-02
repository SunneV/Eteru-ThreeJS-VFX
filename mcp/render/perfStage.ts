import {coveragePass,paintHeatmap} from './perfCoverage.js'

const timerSource='EXT_disjoint_timer_query_webgl2'

function backendInfo(gl){
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const renderer=gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
  return {api:gl.getParameter(gl.VERSION),renderer,
    software:/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(renderer)}
}

export function gpuTimer(gl){
  const ext=gl.getExtension(timerSource)
  let reason=ext?null:timerSource+' unavailable'
  let active=null
  function begin(){
    if(reason)return
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){reason='GPU clock disjoint';return}
    if(gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){reason='A GPU timer is already active';return}
    active=gl.createQuery()
    if(active)gl.beginQuery(ext.TIME_ELAPSED_EXT,active)
    else reason='Could not create a GPU timer'
  }
  function end(){
    if(active)gl.endQuery(ext.TIME_ELAPSED_EXT)
  }
  function dispose(){
    if(active)gl.deleteQuery(active)
    active=null
  }
  async function result(){
    if(!active)return null
    const deadline=performance.now()+900
    try{
      // WebGL query results are unavailable until the browser has yielded.
      do{
        await new Promise(resolve=>setTimeout(resolve,2))
        if(gl.isContextLost()){reason='WebGL context lost';return null}
        if(gl.getParameter(ext.GPU_DISJOINT_EXT)){reason='GPU clock disjoint';return null}
        if(gl.getQueryParameter(active,gl.QUERY_RESULT_AVAILABLE)){
          const ns=gl.getQueryParameter(active,gl.QUERY_RESULT)
          if(Number.isFinite(ns)&&ns>0)return ns/1e6
          reason='Invalid elapsed time'
          return null
        }
      }while(performance.now()<deadline)
      reason='GPU timer timed out'
      return null
    }finally{dispose()}
  }
  return {begin,end,result,dispose,status:()=>{const value={source:timerSource,available:!reason,reason};return value as typeof value & {samples?:number}}}
}

export function createProfiler(stage,batch,width,height,compare){
  const context=batch.profileContext()
  const {renderer}=context,gl=renderer.getContext()
  const timer=gpuTimer(gl),backend=backendInfo(gl)
  const info=renderer.info,autoReset=info.autoReset
  const probe=new Uint8Array(4)
  const coverage=coveragePass(stage,context,width,height)
  const timings=[],overdraw=[]
  const thumbnails=[]
  const tile=document.createElement('canvas')
  tile.width=64;tile.height=36
  const ctx=compare?tile.getContext('2d',{willReadFrequently:true}):null
  const sample=canvas=>{
    ctx.clearRect(0,0,64,36)
    ctx.drawImage(canvas,0,0,64,36)
    thumbnails.push(btoa(String.fromCharCode(...ctx.getImageData(0,0,64,36).data)))
  }
  let worst=null
  function sync(){
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,probe)
    if(gl.isContextLost())throw Error('WebGL context lost during profile')
  }
  async function frame(t,mode){
    if(mode==='warm'){
      batch.frame(t)
      sync()
      return
    }
    if(mode==='coverage'){
      const measured=coverage.run(batch,t,compare?sample:null)
      overdraw.push({t,...measured})
      if(!worst||measured.fragments>worst.fragments)
        worst={t,fragments:measured.fragments,bytes:coverage.bytes.slice()}
      return
    }
    info.autoReset=false
    info.reset()
    try{
      timer.begin()
      const start=performance.now()
      try{batch.frame(t)}finally{timer.end()}
      const submitted=performance.now()
      sync()
      const completed=performance.now()
      const {calls,triangles,points,lines}=info.render
      const gpuMs=await timer.result()
      timings.push({t,cpuMs:submitted-start,syncedMs:completed-start,gpuMs,
        drawCalls:calls,triangles,points,lines})
    }finally{info.autoReset=autoReset}
  }
  function report(heatmap){
    const gpu=timer.status()
    // Never mix potentially invalid clock epochs or partial GPU samples.
    if(!gpu.available)for(const sample of timings)sample.gpuMs=null
    gpu.samples=gpu.available?timings.length:0
    return {backend,gpu,timings,overdraw,thumbnails,peakTime:worst.t,
      heatmapPng:heatmap?paintHeatmap(worst.bytes,width,height):null}
  }
  return {frame,report,dispose(){
    info.autoReset=autoReset
    timer.dispose()
    coverage.dispose()
  }}
}
