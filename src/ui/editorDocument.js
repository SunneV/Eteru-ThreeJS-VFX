import {byId,idOfKey,packKeyOf} from '../catalog/collection.js'
import {slug} from '../core/slug.js'
import {toDoc} from '../core/document/adapter.js'
import {validate} from '../core/document/validate.js'
import {resolve} from '../core/document/resolve.js'
import {ensureKinds} from '../core/registry.js'

export function collectDocKinds(node,out=new Set(['classic'])){
  if(!node||typeof node!=='object')return out
  if(node.render?.kind)out.add(node.render.kind)
  for(const x of [...(node.layers??[]),...(node.actors??[])]){
    if(x.effect)collectDocKinds(x.effect,out)
    if(x.composition)collectDocKinds(x.composition,out)
  }
  for(const lk of node.links??[])if(lk.spawn?.effect)collectDocKinds(lk.spawn.effect,out)
  return out
}

export function catalogReference(ref){
  const match=String(ref).match(/^(fx:|key:)?(.+)$/)
  if(!match)return null
  const [,type,key]=match
  if(type==='key:'){
    const id=idOfKey(key),record=id?byId.get(id):null
    return record?toDoc(record,{key}):null
  }
  if(type!=='fx:'&&!/^\d+$/.test(ref))return null
  const record=byId.get(Number(key))
  return record?toDoc(record,{key:packKeyOf(record)+':'+slug(record.short)}):null
}

export async function prepareEditorDocument(doc,look,localLibrary){
  const check=validate(doc)
  if(!check.ok)throw Error('Invalid document: '+check.errors[0].path+' '+check.errors[0].message)
  const load=async ref=>{
    if(/^(?:fx:|key:|\d+$)/.test(ref))return catalogReference(ref)
    const match=String(ref).match(/^(comp:|scene:|draft:)?(.+)$/)
    if(!match)return null
    if(localLibrary){
      const local=await localLibrary.get(ref)
      if(local)return local
    }
    const scene=match[1]==='scene:'
    const res=await fetch((scene?'./scenes/':'./examples/')+match[2]+(scene?'.scene.json':'.composition.json'))
    return res.ok?res.json():null
  }
  const resolved=await resolve(doc,load,{look})
  await ensureKinds([...collectDocKinds(resolved)])
  return resolved
}

export function documentSettings(state,resolved,{creativeMode,editing,view}){
  const scene=resolved.level==='scene'
  return {
    ...state,rate:1,energy:1,clipSeconds:undefined,phaseTiming:null,
    short:resolved.name||'Scene',name:resolved.description||resolved.name||'Scene',
    duration:resolved.duration??6,loop:Boolean(resolved.loop),
    repeat:creativeMode&&!scene?(!editing||state.repeat):Boolean(resolved.loop),
    colors:resolved.palette??state.colors,
    viewMode:scene?(['normal','side'].includes(view)?'normal':'cinema'):state.viewMode
  }
}
