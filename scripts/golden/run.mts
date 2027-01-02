import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {fingerprint,digest} from './fingerprint.mjs'

// The sampling plan is part of the golden format: change it only together
// with `version` and a full `golden:update`.
export const plan={version:1,looks:['cinematic','natural','stylized','toon'],lods:[0,2],times:[0,.17,.41,.66,.93]}
export const perPreset=plan.looks.length*plan.lods.length*plan.times.length

// Every engine tree is imported by path, so one script can compare the
// working tree with a checkout of another commit.
export async function loadEngine(root){
  const url=file=>pathToFileURL(path.join(root,file)).href
  await import(url('src/runtime.js')).catch(()=>{})
  const [{effects},{createVFX,windAt},{sampleTime}]=await Promise.all([
    import(url('src/catalog/collection.js')),import(url('src/engine/engine.js')),import(url('src/engine/clock.js'))
  ])
  return {effects,createVFX,windAt,sampleTime}
}

// Same recipe the engine tests use. The editor passes the wind sampled on
// the pose clock, so a stepped look sees stepped gusts as well.
export const configFor=(e,look)=>({
  style:look,quality:'auto',wind:2.4,direction:72,gusts:.28,density:1,turbulence:1,
  scale:1,height:0,rate:1,main:true,...e,seed:e.id,lod:0
})
function windFor(api,cfg,t){
  const clock=cfg.energy*cfg.rate
  return api.windAt(cfg,api.sampleTime(cfg,t*clock)/clock)
}
function seek(api,fx,cfg,f){
  const t=f*fx.duration
  fx.update(t,windFor(api,cfg,t))
}

// One preset in one look: LOD 0 forward through the times, a backward seek
// to the second time, then LOD 2 forward. Returns 10 hashes in that order.
export function sampleLook(api,e,look,{dump=false}={}){
  const cfg=configFor(e,look)
  const fx=api.createVFX(cfg)
  const hashes=[],shaders=[],dumps=[],issues=[]
  try{
    for(const lod of plan.lods){
      if(lod)fx.setLOD(lod)
      const set=[]
      for(const f of plan.times){
        seek(api,fx,cfg,f)
        const r=fingerprint(fx.group,{dump,shaders:{add:s=>set.push(s)}})
        hashes.push(r.hash)
        if(dump)dumps.push(r.entries)
      }
      if(!lod){
        seek(api,fx,cfg,plan.times[1])
        const back=fingerprint(fx.group).hash
        if(back!==hashes[1])issues.push('seek '+look+' lod 0: t'+plan.times.at(-1)+' then t'+plan.times[1]+' differs from the forward pass')
      }
      shaders.push(digest([...new Set(set)].join('\n')).slice(0,8))
    }
  }finally{fx.dispose()}
  return {hashes,shaders,dumps,issues}
}

// A fresh build that jumps straight to the second time must match.
export function freshAt(api,e,look){
  const cfg=configFor(e,look)
  const fx=api.createVFX(cfg)
  try{
    seek(api,fx,cfg,plan.times[1])
    return fingerprint(fx.group).hash
  }finally{fx.dispose()}
}

export function samplePreset(api,e,{dump=false,repeat=false}={}){
  const out={id:e.id,kind:e.kind,hashes:[],shaders:[],dumps:[],issues:[]}
  for(const look of plan.looks){
    const r=sampleLook(api,e,look,{dump})
    out.hashes.push(...r.hashes);out.shaders.push(...r.shaders);out.dumps.push(...r.dumps);out.issues.push(...r.issues)
    if(!repeat)continue
    const again=sampleLook(api,e,look)
    if(again.hashes.join()!==r.hashes.join())out.issues.push('rerun '+look+': a second build differs')
    if(freshAt(api,e,look)!==r.hashes[1])out.issues.push('fresh '+look+': a new build at t'+plan.times[1]+' differs')
  }
  return out
}
export const slot=(look,lod,time)=>(plan.looks.indexOf(look)*plan.lods.length+plan.lods.indexOf(lod))*plan.times.length+time
export const describe=i=>{
  const t=i%plan.times.length,l=Math.floor(i/plan.times.length)
  return {look:plan.looks[Math.floor(l/plan.lods.length)],lod:plan.lods[l%plan.lods.length],time:plan.times[t],ti:t}
}
