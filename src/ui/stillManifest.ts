import {t} from '../i18n/runtime.js'
// Lazy manifest loader for baked WebP stills.
// In Node (tests/ratchet), hydrates synchronously from assets/stills/manifest.json.
// In the browser, fetches assets/stills/manifest.json once and resolves loadBakedStills().
export const impactFrames={}
export const reviewFrames={}
export const previous={}
export const upgrades={}
export const breakerFrames={}
export const vaultFrames={}
export const featured={}
export const previews={}
// Presets whose redraw took the place of the original.
export const redrawn={}
export const stills={}

const pairTargets:[string,Record<string,[number,string]>][]=[
  ['impact',impactFrames],
  ['review',reviewFrames],
  ['core',null],
  ['upgrade',upgrades],
  ['breaker',breakerFrames],
  ['vault',vaultFrames]
]
const urlTargets:[string,Record<string,string>][]=[
  ['previous',previous],
  ['featured',featured],
  ['previews',previews],
  ['redraw',redrawn]
]

let hydrated=false
let pending=null

export function hydrateStills(manifest,base='./'){
  if(!manifest?.sets)return
  for(const [name,target] of pairTargets){
    const entries=manifest.sets[name]||{}
    for(const [id,item] of Object.entries<{file:string,time:number,width?:number,height?:number}>(entries)){
      const pair:[number,string]=[item.time,base+item.file]
      if(target)target[id]=pair
      stills[id]=pair
    }
  }
  for(const [name,target] of urlTargets){
    const entries=manifest.sets[name]||{}
    for(const [id,item] of Object.entries<{file:string,width?:number,height?:number}>(entries))target[id]=base+item.file
  }
  hydrated=true
}

function loadSync(){
  const fs=globalThis.process?.getBuiltinModule?.('node:fs')
  const path=globalThis.process?.getBuiltinModule?.('node:path')
  if(!fs||!path)return false
  let dir=globalThis.process.cwd()
  for(let i=0;i<5;i++){
    const file=path.join(dir,'assets/stills/manifest.json')
    if(fs.existsSync(file)){
      hydrateStills(JSON.parse(fs.readFileSync(file,'utf8')))
      return true
    }
    const parent=path.dirname(dir)
    if(parent===dir)break
    dir=parent
  }
  return false
}

loadSync()

export function loadBakedStills(){
  if(hydrated)return Promise.resolve(stills)
  if(pending)return pending
  if(typeof fetch!=='function')return Promise.resolve(stills)
  pending=fetch('./assets/stills/manifest.json').then(r=>{
    if(!r.ok)throw Error(`${t('navigation.failedToLoadStillsManifest')} `+r.status)
    return r.json()
  }).then(data=>{
    hydrateStills(data)
    return stills
  }).catch(err=>{
    pending=null
    throw err
  })
  return pending
}

if(!hydrated&&typeof fetch==='function'&&typeof document!=='undefined'){
  loadBakedStills().catch(()=>{})
}
