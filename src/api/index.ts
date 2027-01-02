import type {ApiContext,Settings,InstanceOptions,ExportOptions} from './options.js'
// eteru-vfx API facade (spec §7): the one entry point for the editor, the MCP
// server, tests and exports. Runs in Node and browsers: no DOM and no node:
// modules here. Local libraries (drafts, comp:, scene:) and frame renderers
// are injected by the caller.
import {FORMAT,applyOps,legacyShape,mergePatch,publishedId,toDoc,toRecord} from '../core/document/index.js'
import {count,entryOf,lookup,publishedDoc,recordOf,search as searchCatalog} from './catalog.js'
import {kinds,modKinds,schema as schemaOf} from './schema.js'
import {validate as validateDoc,validateSettings} from './validate.js'
import {resolve as resolveDoc} from './resolve.js'
import {standaloneRecipe} from './sceneRecipe.js'
import {composeAtlas,exportState,stateOf,targets,engineOptions} from './export.js'
import {decodePng,encodePng,pngSize} from '../export/png.js'
import {slugPrefix} from '../export/mediaFiles.js'
import {kindsOfRender} from '../core/registry.js'

export {FORMAT,toDoc,toRecord,legacyShape,publishedId,entryOf,targets,engineOptions,stateOf,composeAtlas,decodePng,encodePng,pngSize,kinds,modKinds}
const error=(message,code)=>Object.assign(Error(message),{code})
const notYet=reason=>error('Not supported yet (step 7): '+reason+'. The document validates and resolves; playback of free compositions and scenes arrives with the composition runtime.','not_supported')

// ctx: {library: {get(ref) -> doc | Promise<doc>}} for comp:, scene:, draft: refs.
export function search(query='',filters:import('./catalog.js').CatalogFilters={},{limit=20,cursor}:import('./catalog.js').Pagination={}){
  return searchCatalog(query,filters??{},{limit,cursor})
}
export const catalogSize=count
export {compatibleModes,actionPlan,actionProfile,ACTION_LABELS,PREVIEW_MODES,equipmentFor,EQUIPMENT_LABELS,DEFAULT_DISTANCE,previewSettings,SCENARIOS,scenariosFor} from './actions.js'
export {combatCatalog,filterCombatCatalog} from '../combat/catalog.js'
export {combatConfig,planCombat,attacks,movements,reactions,patterns,impacts,elements,waves,maxShots,maxFurrows,maxOpponents,arenaRange,variants,powers,behaviors} from '../combat/plan.js'
export {combatLink,readCombat} from '../combat/links.js'
export {CONTEXT_FILTERS,contextTags} from '../catalog/contextFilters.js'
export {lookup} from './catalog.js'

export async function get(ref,ctx:ApiContext={}){
  if(ref&&typeof ref==='object')return structuredClone(ref)
  const text=typeof ref==='string'?ref.trim():ref
  const id=publishedId(text)
  if(id!==null){
    const record=recordOf(id)
    if(!record)throw error('No published effect #'+id+' (IDs 1–'+count()+').','not_found')
    return publishedDoc(record)
  }
  if(typeof text!=='string')throw error('A reference is a number, "fx:<id>", "key:<pack>:<slug>", "comp:<slug>", "scene:<slug>" or "draft:<slug>".','invalid')
  if(text.startsWith('key:')){
    const found=lookup(text)
    if(!found)throw error('No published effect with key '+text.slice(4)+'.','not_found')
    return publishedDoc(found)
  }
  if(text.startsWith('scene-fx:')){
    const match=/^scene-fx:([a-z0-9][a-z0-9-]{0,63})\/([a-z][a-z0-9_-]{0,47})$/.exec(text)
    if(!match)throw error('Expected scene-fx:<scene>/<actor>.','invalid')
    return extractSceneEffect('scene:'+match[1],match[2],ctx)
  }
  if(/^(comp|scene|draft):/.test(text)){
    if(!ctx.library?.get)throw error('No local library to read '+text+' from.','not_found')
    const doc=await ctx.library.get(text)
    if(!doc)throw error('No local component '+text+'.','not_found')
    return structuredClone(doc)
  }
  throw error('Unknown reference "'+text+'".','invalid')
}

export const schema=schemaOf
export const validate=doc=>validateDoc(doc)

// Materialize a reusable draft. A Solo preview keeps the original scene rig.
export async function extractSceneEffect(scene,actorName,ctx={}){
  if(typeof scene==='string'&&!scene.startsWith('scene:'))throw error('Expected a scene document or scene:<slug>.','invalid')
  const resolved=await resolve(scene,ctx)
  if(resolved.level!=='scene')throw error('Expected a scene document.','invalid')
  const actor=resolved.actors.find(a=>a.as===actorName&&!a.rig)
  if(!actor)throw error('Unknown scene effect '+actorName+'.','not_found')
  const doc=standaloneRecipe(actor)
  const checked=validateDoc(doc)
  if(!checked.ok)throw Object.assign(error('Cannot detach '+actorName+'.','invalid'),{errors:checked.errors})
  return doc
}

// patch: RFC 7396 merge patch (object) or RFC 6902 operations (array).
// Editing a published item yields a draft: no id or key, origin "fx:<id>".
export async function edit(docOrRef,patch,ctx={}){
  const doc=await get(docOrRef,ctx)
  if(patch===null||typeof patch!=='object')throw error('patch must be a JSON object (merge patch) or an array of operations (JSON Patch).','invalid_patch')
  let next=Array.isArray(patch)?applyOps(doc,patch):mergePatch(doc,patch)
  if(!next||typeof next!=='object'||Array.isArray(next))throw error('The patch must leave a JSON object.','invalid_patch')
  for(const field of doc.derived??[])if(JSON.stringify(next[field])===JSON.stringify(doc[field]))delete next[field]
  delete next.derived
  const changed=JSON.stringify(next)!==JSON.stringify(doc)
  if(changed&&doc.id!==undefined&&next.id===doc.id){
    const {id,key,...rest}=next
    next={format:rest.format,level:rest.level,origin:rest.origin??'fx:'+id,...rest}
  }
  return {doc:next,changed,validation:validateDoc(next)}
}

const loader=ctx=>ref=>get(ref,ctx)
// Every function below also takes a reference instead of a document.
export async function resolve(docOrRef,ctx:ApiContext={}){
  const doc=await get(docOrRef,ctx)
  const checked=validateDoc(doc)
  if(!checked.ok)throw Object.assign(error('Invalid document: '+checked.errors.slice(0,5).map(e=>e.path+' '+e.message).join('; '),'invalid'),{errors:checked.errors})
  return resolveDoc(doc,loader(ctx),{look:ctx.look})
}

// Editor state of a resolved document (legacy preset, free composition, scene, or blk-* effect).
export async function settings(doc,overrides:Settings={},ctx:ApiContext={}){
  const checked=validateSettings(overrides)
  if(!checked.ok)throw Object.assign(error('Invalid settings: '+checked.errors.map(e=>e.path+' '+e.message).join('; '),'invalid'),{errors:checked.errors})
  const resolved=await resolve(doc,{...ctx,look:overrides?.style??ctx.look})
  const shape=legacyShape(resolved)
  if(shape.main){
    return {resolved,state:stateOf(toRecord(resolved),overrides)}
  }
  const {defaults,base}=await import('../core/document/state.js')
  const {applyLook}=await import('../engine/looks.js')
  const look=overrides?.style??'cinematic'
  const state={
    ...base,
    ...defaults,
    ...applyLook({},look),
    id:resolved.id??0,
    short:resolved.name||'Scene',
    name:resolved.description||resolved.name||'Scene',
    kind:resolved.render?.kind??'sparks',
    mods:[],
    colors:resolved.palette??['#201438','#ff7722','#fff4d0'],
    duration:resolved.duration??6,
    loop:Boolean(resolved.loop),
    repeat:Boolean(resolved.loop),
    seed:resolved.seed??1,
    lod:0,
    energy:1,
    size:1,
    scale:1,
    rate:1,
    height:0,
    turbulence:1,
    main:true,
    viewMode:resolved.level==='scene'?'cinema':'normal',
    ...overrides
  }
  return {resolved,state}
}

function collectKinds(node,out=new Set(['classic'])){
  if(!node||typeof node!=='object')return out
  if(node.render?.kind)for(const kind of kindsOfRender(node.render))out.add(kind)
  for(const l of node.layers??[]){
    if(l.effect)collectKinds(l.effect,out)
    if(l.composition)collectKinds(l.composition,out)
  }
  for(const a of node.actors??[]){
    if(a.effect)collectKinds(a.effect,out)
    if(a.composition)collectKinds(a.composition,out)
  }
  for(const lk of node.links??[]){
    if(lk.spawn?.effect)collectKinds(lk.spawn.effect,out)
  }
  return out
}

export async function loadAll(){
  const [{loadAllRuntimes}]=await Promise.all([import('../core/registry.js'),import('../loaders.js')])
  return loadAllRuntimes()
}

export async function load(docOrRef,ctx={}){
  const [{ensureKinds}]=await Promise.all([import('../core/registry.js'),import('../loaders.js')])
  const resolved=await resolve(docOrRef,ctx)
  const kinds=[...collectKinds(resolved)]
  await ensureKinds(kinds)
  return {resolved,kinds}
}

export async function compileScene(docOrRef,ctx={}){
  const {resolved}=await load(docOrRef,ctx)
  if(resolved.level!=='scene')throw error('compileScene() requires a scene document (level: "scene").','invalid')
  const [{compileScene:compile},{actorSolver}]=await Promise.all([import('../core/scene.js'),import('../actors/index.js')])
  return compile(resolved,{actorSolver,...ctx})
}

export type Instance=import('../core/capabilities.js').Capabilities<Awaited<ReturnType<typeof instantiate>>>
const createInstance:(...args:Parameters<typeof instantiate>)=>Promise<Instance>=instantiate
export {createInstance as instantiate}
async function instantiate(doc,opts:InstanceOptions={},ctx:ApiContext={}){
  const checked=validateSettings(opts.settings)
  if(!checked.ok)throw Object.assign(error('Invalid settings: '+checked.errors.map(e=>e.path+' '+e.message).join('; '),'invalid'),{errors:checked.errors})
  const {resolved}=await load(doc,{...ctx,look:opts.settings?.style??ctx.look})
  const shape=legacyShape(resolved)
  if(shape.main){
    const state=stateOf(toRecord(resolved),opts.settings)
    const {createVFX}=await import('../engine/engine.js')
    const fx=createVFX(state)
    return {group:fx.group,update:fx.update,get duration(){return fx.duration},events:resolved.events??[],
      setLOD:fx.setLOD,setDistance:fx.setDistance,setTransform:fx.setTransform,dispose:fx.dispose,settings:state}
  }
  if(resolved.level==='scene'){
    const [{compileScene:compile,instantiateScene},{createActor,actorSolver},{createStage:createStagePreset}]=await Promise.all([
      import('../core/scene.js'),
      import('../actors/index.js'),
      import('../stage/index.js')
    ])
    const schedule=compile(resolved,{actorSolver,...opts})
    const inst=instantiateScene(schedule,{createActor,createStage:createStagePreset,...opts,lod:opts.lod??0,style:opts.settings?.style??'cinematic'})
    return {...inst,events:schedule.events,setTransform:(s=1,h=0)=>{inst.group.scale.setScalar(s);inst.group.position.y=h}}
  }
  const {createComposition}=await import('../core/compose.js')
  return createComposition(resolved,{...opts,lod:opts.lod??0,style:opts.settings?.style??'cinematic'})
}

// -> {files: [{name, data: string | Uint8Array}], notes: string[]}
export async function exportDoc(doc,target,opts:ExportOptions={},ctx={}){
  if(target==='index-js'&&doc==null)return exportState({id:0},target,opts)
  const {resolved,state}=await settings(doc,opts.settings,ctx)
  if(target==='threejs-module'&&!legacyShape(resolved).main){
    const used=[...collectKinds(resolved)]
    if(resolved.level==='scene'){
      if(resolved.actors?.some(a=>a.rig))used.push('__actors__')
      if(resolved.stage?.preset&&resolved.stage.preset!=='none')used.push('__stage__')
    }
    const template=opts.template??await opts.loadTemplate?.(used)
    if(!template)throw error('threejs-module needs opts.template or opts.loadTemplate','needs_template')
    const {renderModule}=await import('../export/module.js')
    const safeName=(resolved.name||'scene').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'scene'
    return {files:[{name:slugPrefix+safeName+'.mjs',data:renderModule(template,resolved)}],notes:['Bundled '+resolved.level+' with '+used.length+' renderer kind(s).']}
  }
  return exportState(state,target,{...opts,doc:resolved})
}
export {FORMAT as format}

// Convert a live Three.js object without a catalog document.
export async function convertThree(object,options?){
  const port=await import('../export/ports/roblox/geometry/index.js')
  return port.convertThree(object,options)
}
