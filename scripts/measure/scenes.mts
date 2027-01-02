// Run the same scene links on a fresh browser profile, then on repeat visits.
// The GPU readback happens only here, never in the editor's playback loop.
import {randomUUID} from 'node:crypto'
import path from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {SCENE_BY_ID,SCENES} from '../../src/catalog/scenes.js'
import {launch,probe,serve} from '../cdp.mjs'

const watch=probe+';'+`(()=>{
  performance.setResourceTimingBufferSize(2000)
  const observer=new MutationObserver(()=>{
    if(!document.body?.classList.contains('sceneView')||!document.querySelector('#loader')?.hidden)return
    observer.disconnect()
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const gl=document.querySelector('#view').getContext('webgl2')
      if(!gl){window.sceneResult={error:'WebGL 2 unavailable'};return}
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      const readyMs=Math.round(performance.now())
      const files=performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.scene.json'))
      window.sceneResult={readyMs,programs:__vfxProbe.programs(),documents:files.length,
        fetchMs:Math.round(files[0]?.duration??0)}
    }))
  })
  observer.observe(document,{subtree:true,attributes:true,attributeFilter:['class','hidden']})
})()`

async function measure(page,url){
  await page.goto(url)
  for(let i=0;i<1200;i++){
    if(page.errors.length)throw Error(page.errors.join('\n'))
    const result=await page.evaluate('window.sceneResult')
    if(result?.error)throw Error(result.error)
    if(result)return result
    await sleep(50)
  }
  throw Error('Scene did not become ready: '+url)
}

const ids=process.argv.slice(2)
if(!ids.length)ids.push(...SCENES.slice(0,2).map(s=>s.id))
for(const id of ids)if(!Object.hasOwn(SCENE_BY_ID,id))throw Error('Unknown scene: '+id)
const server=await serve()
let browser
try{
  browser=await launch({profile:path.resolve('build','scene-measure-'+randomUUID())})
  const page=await browser.page({init:watch})
  console.log(browser.version.product)
  const runs=[]
  for(let pass=1;pass<=4;pass++){
    for(const id of ids){
      const result=await measure(page,server.origin+'/?scene='+encodeURIComponent(id))
      runs.push({pass,id,...result})
    }
  }
  console.table(runs)
  for(const id of ids){
    const times=runs.filter(r=>r.id===id&&r.pass>1).map(r=>r.readyMs).sort((a,b)=>a-b)
    console.log(id+' · median repeat visit '+times[1]+' ms')
  }
}finally{
  await browser?.close()
  server.close()
}
