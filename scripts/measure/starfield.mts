// Run the actual game entry, input and rendering pipeline in a private
// browser. Only this process wraps WebGL calls or requests GPU timers.
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'
import {launch,serve} from '../cdp.mjs'

const {values}=parseArgs({options:{
  frames:{type:'string',default:'540'},width:{type:'string',default:'1920'},height:{type:'string',default:'1080'},
  'no-gpu':{type:'boolean'},squadrons:{type:'boolean'},ship:{type:'string',default:'meridian'},
  quality:{type:'string',default:'auto'},software:{type:'boolean'}
}})
const frames=Number(values.frames),width=Number(values.width),height=Number(values.height)
if(![frames,width,height].every(n=>Number.isSafeInteger(n)&&n>=60&&n<=8192))throw Error('Use 60–8192 frames or pixels')

async function measure(key,total,timers,graphics,squadrons){
  const {startStarfield}=await import('/src/starfield/studio.js')
  const {campaign,load,persist}=await import('/src/starfield/campaign.js')
  const {yard}=await import('/src/starfield/catalog.js')
  if(!yard.some(row=>row.key===key))throw Error('Unknown hull '+key)
  const save=Object.assign(load(),campaign({graphics,ship:key,ships:[key],cleared:7,core:'stellar',cores:['stellar'],
    tech:{drive:3,field:3,armor:3}}))
  if(squadrons){
    const {bayLimit}=await import('/src/starfield/shipyard.js')
    save.bays=save.hangar=bayLimit(yard.find(s=>s.key===key))
    save.flak=save.defenses=3
  }
  if(save.graphics!==graphics)throw Error('Unknown graphics mode '+graphics)
  if(!persist(save))throw Error('Private fixture storage unavailable')
  const stageEl=document.createElement('main')
  stageEl.style.cssText='position:fixed;inset:0;z-index:10000'
  document.body.append(stageEl)
  const game=startStarfield({stageEl})
  const root=stageEl.querySelector<HTMLElement>('#starfieldStudio')
  const gl=stageEl.querySelector<HTMLCanvasElement>('.sf-space').getContext('webgl2')
  const ext=timers&&gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const renderer=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  const queries=[],cpu=[],gpu=[],calls=[],triangles=[],intervals=[]
  const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
  const stats=list=>{
    if(!list.length)return null
    list.sort((a,b)=>a-b)
    const at=q=>Number(list[Math.floor((list.length-1)*q)].toFixed(2))
    return {p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)}
  }
  const act=(name,value?)=>stageEl.querySelector<HTMLElement>('[data-sf='+name+']'+(value?'[data-value='+value+']':'')).click()
  function flush(){
    if(!ext)return
    const invalid=gl.getParameter(ext.GPU_DISJOINT_EXT)
    while(queries.length&&(invalid||gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE))){
      const query=queries.shift()
      if(!invalid)gpu.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6)
      gl.deleteQuery(query)
    }
  }
  let draws=0,faces=0
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const fn=gl[name].bind(gl)
    const at=name.startsWith('drawArrays')?2:1,instanced=name.endsWith('Instanced')
    gl[name]=function(...args){
      draws++
      if(args[0]===gl.TRIANGLES)faces+=args[at]/3*(instanced?args.at(-1):1)
      return fn(...args)
    }
  }
  try{
    const start=performance.now()
    act('proceed')
    // Undock, travel through the jump and approach to firing range.
    // Avoid measuring the port or a fast machine's longer setup margin.
    let ms=100
    while(!stageEl.querySelector('.sf-combat[data-phase=combat]')){
      if(performance.now()-start>180000)throw Error('Did not reach combat')
      await frame()
      if(stageEl.querySelector('[data-view=orbit]'))act('proceed')
      if(stageEl.querySelector('[data-view=map]'))act('launch')
      game.frame(ms+=1000/12,false)
    }
    const setupMs=Math.round(performance.now()-start)
    act('track');act('systems');act('alert','red');act('systems')
    // Fixed simulation steps put different machines in the same engagement.
    for(let i=0;i<60;i++){
      await frame()
      game.frame(ms+=1000/60,false)
    }
    const changes=[],stalls=[]
    let previous=await frame()
    for(let i=0;i<total;i++){
      flush()
      const query=ext&&queries.length<24?gl.createQuery():null
      if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
      draws=faces=0
      const t=performance.now()
      game.frame(ms+=1000/60,false)
      cpu.push(performance.now()-t)
      if(query){
        gl.endQuery(ext.TIME_ELAPSED_EXT)
        queries.push(query)
      }
      calls.push(draws)
      triangles.push(Math.round(faces))
      const now=await frame()
      const level=root.dataset.detail
      if(changes.at(-1)?.level!==level){
        changes.push({frame:i,level,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight})
      }
      if(now-previous>=100&&stalls.length<18)stalls.push({frame:i,ms:Math.round(now-previous),calls:draws})
      intervals.push(now-previous)
      previous=now
      if(!draws)throw Error('Battle stopped at frame '+i)
    }
    for(let i=0;queries.length&&i<32;i++){await frame();flush()}
    const fps=1000*total/intervals.reduce((a,b)=>a+b,0)
    return {renderer,key,setupMs,frames:total,quality:graphics,level:root.dataset.detail,changes,stalls,
      viewport:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      fps:+fps.toFixed(1),wallMs:stats(intervals),cpuMs:stats(cpu),gpuMs:stats(gpu),gpuSamples:gpu.length,
      calls:stats(calls),triangles:stats(triangles)}
  }finally{
    for(const query of queries)gl.deleteQuery(query)
    game.dispose()
    stageEl.remove()
  }
}

const server=await serve()
let browser
try{
  const argsGL=values.software?['--use-angle=swiftshader']:[]
  browser=await launch({profile:resolve('build/starfield-flight/measure'),args:argsGL})
  const page=await browser.page()
  await page.call('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1})
  await page.goto(server.origin+'/?games=1')
  await page.evaluate('document.title="Eteru Starfield Command · Helion performance"')
  const args=JSON.stringify([values.ship,frames,!values['no-gpu'],values.quality,values.squadrons])
  const result=await page.evaluate('('+measure.toString()+')(...'+args+')')
  if(page.errors.length)throw Error(page.errors.join('\n'))
  console.log(JSON.stringify({browser:browser.version.product,squadrons:values.squadrons,...result},null,2))
}finally{
  await browser?.close()
  server.close()
}
