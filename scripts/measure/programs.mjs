// Worker: approximate GPU program keys per preset at a given look and LOD.
// A key is the normalized vertex + fragment source with defines, extensions
// and compile hooks (see golden/fingerprint.mjs), plus the instancing flags
// Three adds to a program. Built-in materials count by type.
import {parentPort,workerData} from 'node:worker_threads'
import {loadEngine,configFor} from '../golden/run.mjs'
import {shaderDigest} from '../golden/fingerprint.mjs'

const {root,look,lod}=workerData
const api=await loadEngine(root)
const byId=new Map(api.effects.map(e=>[e.id,e]))
parentPort.on('message',({ids})=>{
  if(!ids){parentPort.close();return}
  const out=[]
  for(const id of ids){
    const fx=api.createVFX({...configFor(byId.get(id),look),lod})
    const keys=new Set()
    fx.group.traverse(o=>{
      if(!o.material)return
      for(const m of [].concat(o.material))keys.add(shaderDigest(m)+'|'+(o.isInstancedMesh?'i':'')+(o.instanceColor?'c':''))
    })
    fx.dispose()
    out.push({id,keys:[...keys]})
  }
  parentPort.postMessage(out)
})
parentPort.postMessage({ready:api.effects.map(e=>e.id)})
