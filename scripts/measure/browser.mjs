// Browser numbers of the editor itself (index.html from scripts/serve.mjs) in
// headless Edge/Chrome: start-up, opening presets from the quick list, live GL
// programs (the set behind renderer.info.programs) and the JS heap.
import path from 'node:path'
import {launch,probe,serve} from '../cdp.mjs'

// Records when the first frame replaced the loader and when the quick list
// shows its rows. Times are ms since navigation start.
const watch=`(()=>{
  const seen={}
  const check=()=>{
    const loader=document.getElementById('loader')
    if(!seen.firstFrame&&loader&&loader.hidden)seen.firstFrame=performance.now()
    if(seen.firstFrame&&!seen.library&&document.querySelector('.railItem'))seen.library=performance.now()
    if(seen.library)observer.disconnect()
  }
  const observer=new MutationObserver(check)
  observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})
  window.__vfxStart=seen
})()`
// Opens one preset like a user: search "#id" in the quick list, click the
// row, then wait for the frame that draws it (readPixels waits for the GPU).
const open=id=>`(async()=>{
  const frame=()=>new Promise(r=>requestAnimationFrame(r))
  const field=document.querySelector('#railQuery')
  field.value='#${id}';field.dispatchEvent(new Event('input',{bubbles:true}))
  let row
  for(let i=0;i<120&&!(row=document.querySelector('[data-rail-id="${id}"]'));i++)await frame()
  if(!row)throw Error('Row ${id} not found')
  await frame();await frame()
  const gl=document.querySelector('#view').getContext('webgl2'),px=new Uint8Array(4)
  const t0=performance.now()
  row.click()
  const configured=performance.now()
  await new Promise(r=>requestAnimationFrame(()=>{gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);r()}))
  return {ms:performance.now()-t0,configure:configured-t0,programs:__vfxProbe.programs()}
})()`
// Ten presets of different families; none is the start preset 4767.
export const openIds=[1,412,515,1537,2250,2737,3101,4401,4554,4785]
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s.length%2?s[s.length>>1]:(s[s.length/2-1]+s[s.length/2])/2:null}

// The first start also warms the browser's own caches, so it is reported
// separately from the median of the following starts.
export async function browserNumbers({profileRoot,starts=5}){
  const server=await serve()
  const browser=await launch({profile:path.join(profileRoot,'.browser-measure')})
  try{
    const page=await browser.page({init:probe+';'+watch})
    const heap=async()=>{await page.call('HeapProfiler.collectGarbage');return (await page.call('Runtime.getHeapUsage')).usedSize}
    const start=[]
    for(let i=0;i<starts;i++){
      await page.goto(server.origin+'/')
      let seen
      for(let k=0;k<600&&!(seen=await page.evaluate('window.__vfxStart?.library&&window.__vfxStart'));k++)await new Promise(r=>setTimeout(r,25))
      if(!seen)throw Error('The editor did not become ready: '+page.errors.join('\n'))
      start.push(seen)
    }
    const gpu=await page.evaluate(`(()=>{const gl=document.querySelector('#view').getContext('webgl2'),d=gl.getExtension('WEBGL_debug_renderer_info');return d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)})()`)
    const startProgramCount=await page.evaluate('__vfxProbe.programs()'),startHeap=await heap()
    const opens=[]
    for(const pass of ['cold','warm'])for(const id of openIds){
      const r=await page.evaluate(open(id))
      opens.push({id,pass,ms:+r.ms.toFixed(1),configureMs:+r.configure.toFixed(1),programs:r.programs,heap:pass==='warm'?null:await heap()})
    }
    const ms=pass=>opens.filter(o=>o.pass===pass).map(o=>o.ms)
    return {
      browser:browser.version.product,gpu,
      libraryReadyColdMs:+start[0].library.toFixed(1),
      firstFrameMs:+median(start.slice(1).map(s=>s.firstFrame)).toFixed(1),libraryReadyMs:+median(start.slice(1).map(s=>s.library)).toFixed(1),
      startRuns:start.map(s=>+s.library.toFixed(1)),startPrograms:startProgramCount,startHeapBytes:startHeap,
      openColdMedianMs:median(ms('cold')),openColdMaxMs:Math.max(...ms('cold')),openWarmMedianMs:median(ms('warm')),
      programsMax:Math.max(...opens.map(o=>o.programs)),heapMaxBytes:Math.max(...opens.map(o=>o.heap??0)),
      opens,errors:page.errors.slice(0,20)
    }
  }finally{
    await browser.close();server.close()
  }
}
