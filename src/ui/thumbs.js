import * as T from 'three'
import '../loaders.js'
import {ensureKinds} from '../core/registry.js'
import {packKeyOf} from '../catalog/collection.js'
import {slug} from '../core/slug.js'
import {lookOf} from '../core/registry.js'
import {reactions} from '../core/reactionSettings.js'
import {stateFor} from '../core/document/state.js'
import {createVFX,windAt} from '../engine/engine.js'
import {isFilm} from '../engine/look.js'
import {frameAt,lightAt} from '../engine/storyboard.js'
import {sampleTime} from '../engine/clock.js'
import {sourceSeconds} from '../engine/retime.js'
import {version} from '../i18n/lang.js'
import {applyLook} from './profiles.js'
import {featured,loadBakedStills,previews,stills} from './stillManifest.js'

export {loadBakedStills}

const THUMB_W=192,THUMB_H=128,FRAME_BUDGET_MS=4,MAX_MEM=256
const DB_NAME='eteru-vfx-thumbs-v1',STORE_NAME='thumbs'
export const RENDERER_VERSION=version+'-t1'

export const stillFor=e=>e&&!e.surfaceResponse?stills[e.id]?.[1]||previews[e.id]||featured[e.id]||null:null

const recipeFields=['id','kind','variant','colors','duration','loop','seed','shieldMode','main','mods',
  'density','scale','height','girth','stretch','volume','parallax','rate','turbulence',
  'count','interval','pattern','realm','depth','aperture','target','arrow','aim','cine']

export function recipeHash(e){
  const data={}
  for(const k of recipeFields)if(e[k]!==undefined)data[k]=e[k]
  const response=reactions[e.surfaceResponse]
  if(response){
    data.surfaceResponse=e.surfaceResponse
    data.preview=response.preview
    for(const k of Object.keys(response.defaults))data[k]=e[k]
  }
  const s=JSON.stringify(data)
  let h=2166136261
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}
  return (h>>>0).toString(36)
}

export function cacheKey(e,state){
  const key=e.key||((packKeyOf(e)||e.kind)+':'+slug(e.short||String(e.id)))
  const look=state?.style||e.style||'cinematic'
  return key+'|'+recipeHash(e)+'|'+look+'|'+RENDERER_VERSION
}

function openStore(){
  if(typeof indexedDB==='undefined')return Promise.resolve(null)
  return new Promise(resolve=>{
    try{
      const req=indexedDB.open(DB_NAME,1)
      req.onupgradeneeded=()=>{
        const db=req.result
        if(!db.objectStoreNames.contains(STORE_NAME))db.createObjectStore(STORE_NAME)
      }
      req.onsuccess=()=>resolve(req.result)
      req.onerror=()=>resolve(null)
    }catch{resolve(null)}
  })
}

export function createIndexedDbStore(){
  let dbPromise=null
  const db=()=>dbPromise??=openStore()
  return {
    async get(key){
      const conn=await db()
      if(!conn)return null
      return new Promise(resolve=>{
        try{
          const tx=conn.transaction(STORE_NAME,'readonly')
          const req=tx.objectStore(STORE_NAME).get(key)
          req.onsuccess=()=>resolve(req.result||null)
          req.onerror=()=>resolve(null)
        }catch{resolve(null)}
      })
    },
    async put(key,value){
      const conn=await db()
      if(!conn)return
      return new Promise(resolve=>{
        try{
          const tx=conn.transaction(STORE_NAME,'readwrite')
          tx.objectStore(STORE_NAME).put(value,key)
          tx.oncomplete=()=>resolve()
          tx.onerror=()=>resolve()
        }catch{resolve()}
      })
    },
    async clear(){
      const conn=await db()
      if(!conn)return
      return new Promise(resolve=>{
        try{
          const tx=conn.transaction(STORE_NAME,'readwrite')
          tx.objectStore(STORE_NAME).clear()
          tx.oncomplete=()=>resolve()
          tx.onerror=()=>resolve()
        }catch{resolve()}
      })
    }
  }
}

function createWebGLThumbRenderer(){
  let renderer=null,scene=null,camera=null,sun=null,hemi=null,glow=null,canvas=null
  function init(){
    if(renderer)return true
    if(typeof document==='undefined'||typeof WebGL2RenderingContext!=='function')return false
    canvas=document.createElement('canvas')
    canvas.width=THUMB_W;canvas.height=THUMB_H
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'})
    if(!gl||typeof gl.getContextAttributes!=='function')return false
    try{
      renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:false,preserveDrawingBuffer:true})
    }catch{renderer=null;return false}
    renderer.setPixelRatio(1)
    renderer.setSize(THUMB_W,THUMB_H,false)
    renderer.setClearColor(0x101824,1)
    scene=new T.Scene()
    scene.background=new T.Color(0x101824)
    camera=new T.PerspectiveCamera(37,THUMB_W/THUMB_H,.1,95)
    sun=new T.DirectionalLight(0xffecd4,1.65)
    sun.position.set(-5,10,5)
    hemi=new T.HemisphereLight(0x97beee,0x343b5b,.65)
    glow=new T.PointLight(0xff7c14,6,9,1.6)
    scene.add(sun,hemi,glow)
    return true
  }
  return {
    available:()=>typeof document!=='undefined'&&typeof WebGL2RenderingContext==='function',
    prepare(e,state){
      if(!init())return null
      const look=state?.style||e.style||'cinematic'
      const s={...stateFor(e),...applyLook(stateFor(e),look),lod:1}
      const fx=createVFX(s)
      const span=s.duration/(s.energy*s.rate)
      const progress=reactions[e.surfaceResponse]?.preview
      const raw=progress!=null?progress*span:e.previewAt??span*(e.cine?.hit??.42)
      const t=Math.min(span-.000015,Math.max(0,raw))
      const at=sourceSeconds(s,t),clock=s.energy*s.rate
      const w=windAt(s,sampleTime(s,at*clock)/clock)
      fx.update(at,w)
      const film=isFilm(s.style)
      camera.fov=(film?37:36)+Math.max(0,1-camera.aspect)*23
      const frame=frameAt(s,at)
      if(frame){
        camera.position.fromArray(frame.eye)
        camera.lookAt(frame.aim[0],frame.aim[1],frame.aim[2])
        camera.fov=frame.lens
      }else if(lookOf(s).close){
        camera.position.set(0,7.3,5.4);camera.lookAt(0,.5,0)
      }else if(film){
        camera.position.set(0,4.52,13.16);camera.lookAt(0,2.68,0)
      }else{
        camera.position.set(0,6.9,13);camera.lookAt(0,2.38,0)
      }
      camera.updateProjectionMatrix()
      glow.color.set(s.colors[1])
      const src=lightAt(s,at)
      if(src){
        glow.position.fromArray(src.point).multiplyScalar(s.size*s.scale)
        glow.position.y+=s.height
        glow.intensity=src.power
      }else{
        glow.position.set(0,1.2*s.size*s.scale+s.height,.12)
        glow.intensity=lookOf(s).light??6.7
      }
      scene.add(fx.group)
      return {
        async render(){
          if(renderer.compileAsync)await renderer.compileAsync(scene,camera)
          renderer.render(scene,camera)
          return new Promise(resolve=>canvas.toBlob(b=>resolve(b),'image/webp',.82))
        },
        dispose(){
          scene.remove(fx.group)
          fx.dispose()
        }
      }
    }
  }
}

function mountImage(container,src){
  if(!container)return
  if(container.tagName==='IMG'){container.src=src;return}
  let img=container.querySelector('img')
  if(!img){
    img=container.ownerDocument.createElement('img')
    img.loading='lazy'
    img.decoding='async'
    img.alt=''
    img.style.cssText='display:block;width:100%;height:100%;object-fit:cover'
    if(container.style)container.style.overflow='hidden'
    container.replaceChildren(img)
    container.classList?.remove('mark')
  }
  img.src=src
}

export function createThumbEngine({
  renderer=createWebGLThumbRenderer(),
  store=createIndexedDbStore(),
  budgetMs=FRAME_BUDGET_MS,
  now=()=>performance.now(),
  schedule=cb=>(typeof requestAnimationFrame==='function'?requestAnimationFrame(cb):setTimeout(()=>cb(now()),16)),
  Observe=globalThis.IntersectionObserver,
  toUrl=blob=>typeof URL!=='undefined'&&URL.createObjectURL?URL.createObjectURL(blob):null
}={}){
  const mem=new Map()
  const queue=[]
  const byKey=new Map()
  const stats={rendered:0,cacheHits:0,idbHits:0,dropped:0,ticks:0}
  let scheduled=false,staged=null,io=null
  const ready=job=>job.visible.size>0

  function remember(key,url){
    if(mem.has(key))mem.delete(key)
    mem.set(key,url)
    if(mem.size>MAX_MEM){
      const oldest=mem.keys().next().value
      const oldUrl=mem.get(oldest)
      mem.delete(oldest)
      if(typeof oldUrl==='string'&&oldUrl.startsWith('blob:')&&typeof URL!=='undefined')URL.revokeObjectURL?.(oldUrl)
    }
  }

  function ensureObserver(){
    if(io||typeof Observe!=='function')return io
    io=new Observe(entries=>{
      let woke=false
      for(const entry of entries){
        for(const job of queue){
          if(job.targets.has(entry.target)){
            if(entry.isIntersecting){job.visible.add(entry.target);woke=true}
            else job.visible.delete(entry.target)
          }
        }
      }
      if(woke)kick()
    },{threshold:.01})
    return io
  }

  function prune(){
    for(let i=queue.length-1;i>=0;i--){
      const job=queue[i]
      for(const node of job.targets){
        if(node.isConnected!==false&&node.dataset?.thumbKey===job.key)continue
        if(node.dataset?.thumbKey===job.key)io?.unobserve?.(node)
        job.targets.delete(node)
        job.visible.delete(node)
      }
      if(!job.targets.size){
        byKey.delete(job.key)
        queue.splice(i,1)
        stats.dropped++
      }
    }
  }

  function nextJob(){
    prune()
    const idx=queue.findIndex(ready)
    if(idx<0)return null
    const [job]=queue.splice(idx,1)
    job.started=true
    for(const node of job.targets)io?.unobserve?.(node)
    return job
  }

  function kick(){
    if(scheduled||(!staged&&!queue.some(ready)))return
    scheduled=true
    schedule(step)
  }

  async function step(){
    // The rail and the library share a canvas. Never start a second render
    // while a pack import, shader compile or WebP encode is pending.
    scheduled=true
    try{await renderNext()}finally{scheduled=false;kick()}
  }

  async function renderNext(){
    stats.ticks++
    const t0=now()
    while(now()-t0<budgetMs){
      if(!staged){
        const job=nextJob()
        if(!job)break
        await ensureKinds([job.e.kind,...(job.e.mods||[]),'classic'])
        const prep=renderer.prepare(job.e,job.state)
        if(!prep){byKey.delete(job.key);continue}
        staged={job,prep}
        if(now()-t0>=budgetMs)break
      }
      const current=staged
      staged=null
      let blob=null
      try{blob=await current.prep.render()}finally{current.prep.dispose()}
      stats.rendered++
      const {job}=current
      byKey.delete(job.key)
      if(blob){
        await store.put(job.key,blob).catch(()=>{})
        const url=typeof blob==='string'?blob:toUrl(blob)
        if(url){
          remember(job.key,url)
          for(const node of job.targets)if(node.isConnected!==false&&node.dataset?.thumbKey===job.key)mountImage(node,url)
        }
      }
      break
    }
  }

  function attachThumb(container,e,state){
    if(!container||!e)return ()=>{}
    const baked=stillFor(e)
    if(baked){mountImage(container,baked);return ()=>{}}
    const key=cacheKey(e,state)
    if(container.dataset)container.dataset.thumbKey=key
    if(mem.has(key)){
      stats.cacheHits++
      mountImage(container,mem.get(key))
      return ()=>{}
    }
    let cancelled=false
    store.get(key).then(blob=>{
      if(cancelled||!container.isConnected||container.dataset?.thumbKey!==key)return
      if(blob){
        stats.idbHits++
        const url=typeof blob==='string'?blob:toUrl(blob)
        if(url){remember(key,url);mountImage(container,url);return}
      }
      if(mem.has(key)){mountImage(container,mem.get(key));return}
      if(renderer.available&&!renderer.available())return
      let job=byKey.get(key)
      if(!job){
        job={key,e,state,targets:new Set(),visible:new Set(),started:false}
        byKey.set(key,job)
        queue.push(job)
      }
      job.targets.add(container)
      if(job.started)return
      if(ensureObserver())io.observe(container)
      else job.visible.add(container)
      kick()
    }).catch(()=>{})
    return ()=>{
      cancelled=true
      const job=byKey.get(key)
      if(job){
        job.targets.delete(container)
        job.visible.delete(container)
        if(!job.started&&!job.targets.size){
          byKey.delete(key)
          queue.splice(queue.indexOf(job),1)
        }
      }
      if(container.dataset?.thumbKey===key)io?.unobserve?.(container)
    }
  }

  return {
    attachThumb,
    stillFor,
    cacheKey,
    step,
    stats:()=>({...stats,queued:queue.length,mem:mem.size}),
    clearCache:async()=>{
      mem.clear();queue.length=0;byKey.clear()
      await store.clear()
    }
  }
}

const defaultEngine=createThumbEngine()
export const attachThumb=defaultEngine.attachThumb
export const thumbStats=defaultEngine.stats
export const clearThumbCache=defaultEngine.clearCache
