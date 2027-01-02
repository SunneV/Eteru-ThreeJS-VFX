import {t} from '../i18n/runtime.js'
import '../loaders.js'
import {createThumbQueue} from './thumbQueue.js'
import {createWebGLThumbRenderer} from './thumbRenderer.js'
import {ensureKinds,kindsOf} from '../core/registry.js'
import {byId,packKeyOf} from '../catalog/collection.js'
import {slug} from '../core/slug.js'
import {reactions} from '../core/reactionSettings.js'
import {version} from '../i18n/lang.js'
import {featured,loadBakedStills,previews,redrawn,stills} from './stillManifest.js'

export {loadBakedStills}

const FRAME_BUDGET_MS=4,MAX_MEM=256
const DB_NAME='eteru-vfx-thumbs-v1',STORE_NAME='thumbs'
export const RENDERER_VERSION=version+'-t1'

// A further version has no baked picture. The one under its ID shows what the
// preset opens with.
export const stillFor=e=>e&&!e.surfaceResponse&&e.form===byId.get(e.id)?.form?redrawn[e.id]||stills[e.id]?.[1]||previews[e.id]||featured[e.id]||null:null

const recipeFields=['id','kind','form','variant','colors','duration','loop','seed','shieldMode','veil','wardShape','wardBreak','main','mods',
  'density','scale','height','girth','stretch','volume','parallax','rate','turbulence',
  'count','interval','pattern','realm','depth','aperture','target','arrow','aim','cine']

export function recipeHash(e){
  const data:{surfaceResponse?:unknown,preview?:string}={}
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
    close(){
      dbPromise?.then(conn=>conn?.close())
      dbPromise=null
    },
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
      return new Promise<void>(resolve=>{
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
      return new Promise<void>(resolve=>{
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

interface ThumbnailOptions {
  renderer?:{
    available?():boolean
    prepare(entry:unknown,state:unknown):{render():unknown,dispose():void}|null
    dispose?():void
  }
  store?:{
    get(key:string):unknown
    put?(key:string,blob:Blob):unknown
    close?():void
    clear?():unknown
  }
  budgetMs?:number
  now?:()=>number
  schedule?:(callback:FrameRequestCallback)=>void
  Observe?:new(callback:IntersectionObserverCallback)=>Pick<IntersectionObserver,'observe'|'unobserve'|'disconnect'>
  onError?:(error:unknown)=>void
  toUrl?:(blob:Blob)=>string|null
}
export function createThumbEngine({
  renderer=createWebGLThumbRenderer(),
  store=createIndexedDbStore(),
  budgetMs=FRAME_BUDGET_MS,
  now=()=>performance.now(),
  schedule=cb=>(typeof requestAnimationFrame==='function'?requestAnimationFrame(cb):setTimeout(()=>cb(now()),16)),
  Observe=globalThis.IntersectionObserver,
  onError=error=>console.warn(t('navigation.thumbnailPreview'),error),
  toUrl=blob=>typeof URL!=='undefined'&&URL.createObjectURL?URL.createObjectURL(blob):null
}:ThumbnailOptions={}){
  const mem=new Map()
  const attachments=new WeakMap()
  const stats={rendered:0,cacheHits:0,idbHits:0,dropped:0,ticks:0}
  const queue=createThumbQueue({Observe,kick,stats})
  let scheduled=false,staged=null,running=false,disposed=false,generation=0,deferred=false

  function revoke(url){
    if(typeof url==='string'&&url.startsWith('blob:'))globalThis.URL?.revokeObjectURL?.(url)
  }

  function remember(key,url){
    if(mem.has(key)){
      const previous=mem.get(key)
      if(previous!==url)revoke(previous)
      mem.delete(key)
    }
    mem.set(key,url)
    if(mem.size>MAX_MEM){
      const oldest=mem.keys().next().value
      const oldUrl=mem.get(oldest)
      mem.delete(oldest)
      revoke(oldUrl)
    }
  }

  // A second WebGL context can stall the player while compiling a rail
  // thumbnail. Keep cache hits live and park only the render queue.
  function defer(value){
    if(deferred===value)return
    deferred=value
    if(!value)kick()
  }

  function kick(){
    if(disposed||deferred||scheduled||(!staged&&!queue.firstVisible()))return
    scheduled=true
    schedule(step)
  }

  async function step(){
    // The rail and the library share a canvas. Never start a second render
    // while a pack import, shader compile or WebP encode is pending.
    if(disposed||running)return
    if(deferred){scheduled=false;return}
    running=scheduled=true
    try{await renderNext()}finally{
      running=scheduled=false
      if(disposed)renderer.dispose?.()
      else kick()
    }
  }

  async function renderNext(){
    stats.ticks++
    const t0=now()
    while(now()-t0<budgetMs){
      const job=staged?.job??queue.nextJob()
      if(!job)return
      try{
        if(!staged?.prep){
          staged=null
          await ensureKinds([...kindsOf(job.e),'classic'])
          if(!queue.owns(job))return
          if(!job.targets.size)continue
          if(deferred){staged={job};return}
          const prep=renderer.prepare(job.e,job.state)
          if(!prep)continue
          staged={job,prep}
          if(now()-t0>=budgetMs)return
        }
        const {prep}=staged
        staged=null
        let blob
        try{blob=await prep.render()}finally{prep.dispose()}
        stats.rendered++
        if(blob&&queue.owns(job)){
          // Storage may be disabled or over quota. The current frame is still usable.
          try{await store.put(job.key,blob)}catch{}
          if(!queue.owns(job))return
          const url=typeof blob==='string'?blob:toUrl(blob)
          if(url){
            remember(job.key,url)
            for(const node of job.targets)if(node.isConnected!==false&&node.dataset?.thumbKey===job.key)mountImage(node,url)
          }
        }
      }catch(error){
        if(queue.owns(job)){stats.dropped++;onError(error)}
      }finally{
        if(staged?.job!==job)queue.finish(job)
      }
      return
    }
  }

  async function load(container,key,e,state,ticket,detach){
    let blob
    try{blob=await store.get(key)}catch{}
    if(ticket!==generation||attachments.get(container)!==detach||!container.isConnected||container.dataset?.thumbKey!==key)return
    if(mem.has(key)){mountImage(container,mem.get(key));return}
    if(blob){
      let url
      try{url=typeof blob==='string'?blob:toUrl(blob)}catch{}
      if(url){
        stats.idbHits++
        remember(key,url)
        mountImage(container,url)
        return
      }
    }
    if(renderer.available&&!renderer.available())return
    queue.attach(container,key,e,state)
  }

  function attachThumb(container,e,state){
    if(disposed||!container||!e)return ()=>{}
    attachments.get(container)?.()
    const ticket=generation
    const baked=stillFor(e)
    if(baked){
      if(container.dataset)delete container.dataset.thumbKey
      mountImage(container,baked)
      return ()=>{}
    }
    const key=cacheKey(e,state)
    if(container.dataset)container.dataset.thumbKey=key
    if(mem.has(key)){
      stats.cacheHits++
      mountImage(container,mem.get(key))
      return ()=>{}
    }
    function detach(){
      if(attachments.get(container)!==detach)return
      attachments.delete(container)
      if(ticket===generation)queue.detach(container,key)
    }
    attachments.set(container,detach)
    load(container,key,e,state,ticket,detach).catch(onError)
    return detach
  }

  function reset(){
    generation++
    queue.reset()
    staged?.prep?.dispose()
    staged=null
    for(const url of mem.values())revoke(url)
    mem.clear()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    reset()
    if(!running)renderer.dispose?.()
    store.close?.()
  }
  return {
    attachThumb,
    defer,
    dispose,
    stillFor,
    cacheKey,
    step,
    stats:()=>({...stats,queued:queue.size,mem:mem.size}),
    clearCache:async()=>{
      reset()
      await store.clear()
    }
  }
}

const defaultEngine=createThumbEngine()
export const attachThumb=defaultEngine.attachThumb
export const deferThumbs=defaultEngine.defer
export const thumbStats=defaultEngine.stats
export const clearThumbCache=defaultEngine.clearCache
export const disposeThumbs=defaultEngine.dispose
