// Lazy manifest loader for offline 2D preview plates under assets/plates/.
export const plates:Record<string,string>={}

let hydrated=false
let pending=null

export function hydratePlates(manifest,base='./'){
  if(!manifest)return
  for(const [key,item] of Object.entries<{file:string}>(manifest))plates[key]=base+item.file
  hydrated=true
}

function loadSync(){
  const fs=globalThis.process?.getBuiltinModule?.('node:fs')
  const path=globalThis.process?.getBuiltinModule?.('node:path')
  if(!fs||!path)return false
  let dir=globalThis.process.cwd()
  for(let i=0;i<5;i++){
    const file=path.join(dir,'assets/plates/manifest.json')
    if(fs.existsSync(file)){
      hydratePlates(JSON.parse(fs.readFileSync(file,'utf8')))
      return true
    }
    const parent=path.dirname(dir)
    if(parent===dir)break
    dir=parent
  }
  return false
}

loadSync()

export function loadPlates(){
  if(hydrated)return Promise.resolve(plates)
  if(pending)return pending
  if(typeof fetch!=='function')return Promise.resolve(plates)
  pending=fetch('./assets/plates/manifest.json').then(r=>{
    if(!r.ok)throw Error('Failed to load plates manifest: '+r.status)
    return r.json()
  }).then(data=>{
    hydratePlates(data)
    return plates
  }).catch(err=>{
    pending=null
    throw err
  })
  return pending
}
