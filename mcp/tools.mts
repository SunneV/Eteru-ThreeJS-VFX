import * as api from '../src/api/index.js'
import {slug} from './workspace.mjs'
import {changeList} from '../src/core/changeList.js'
import {readMyFx,myFxRef} from './library.mjs'
import {ratingLines,readRatings} from './ratings.mjs'
import {redrawnIds,versionsOf} from '../src/catalog/versions.js'
import {byId} from '../src/catalog/collection.js'
import {createAuthorHandlers} from './author.mjs'
import {renderHandlers} from './renderTools.mjs'
import {tools,combatSchema} from './toolDefinitions.mjs'
import {catalogHandlers} from './catalogHandlers.mjs'
import {deliveryHandlers} from './deliveryHandlers.mjs'

interface Outline {
  description?:string
  palette?:string[]
  layers?:unknown[]
  actors?:unknown[]
}


// MCP tools over the API facade. Each handler returns {text, data?, images?};
// thrown errors become MCP tool errors with their message.
export {tools}

const json=value=>JSON.stringify(value,null,2)
const fail=(message,code='invalid')=>{throw Object.assign(Error(message),{code})}
type Workspace=Awaited<ReturnType<typeof import('./workspace.mjs').openWorkspace>>
interface HandlerOptions {
  workspace?:Partial<Workspace>
  template?:(kinds:string[])=>Promise<string>
  renderer?:()=>Pick<ReturnType<typeof import('./render/browser.mjs').createRenderer>,'render'>
  limits?:{inline?:number}
}
export function createHandlers({workspace,template,renderer,limits={}}:HandlerOptions){
  const ctx={library:{get:ref=>workspace.loadDraft(ref)}}
  const frames=request=>renderer().render(request)
  // The browser has no access to the MCP draft directory. Only expand
  // references for delivery, keeping the saved document editable.
  async function forStudio(data){
    if(!(data.saved||data.proposal)||!data.instantiable)return
    const doc=data.doc
    if((doc.layers??doc.actors??[]).some(row=>row.use)||doc.links?.some(row=>row.spawn?.use))
      return api.resolve(doc,ctx)
  }
  async function source(args){
    if(args.direct&&args.ref!=='editor:active')fail('Direct handles require the active shared project')
    if(args.doc!==undefined&&args.ref!==undefined)fail('Give either ref or doc, not both.')
    if(args.doc!==undefined)return structuredClone(args.doc)
    if(args.ref===undefined)fail('Give ref or doc.')
    if(args.ref==='editor:active'){
      const current=await workspace.editorSnapshot()
      if(args.direct&&!current.allowHandles)fail('Direct handles are disabled. Use a proposal or enable Auto apply in Live.')
      if(!args.revision||args.revision!==current.revision)fail('Project changed or missing revision. Read vfx_editor again and rebase the patch.')
      args.selectedLayer=current.selectedLayer
      return current.doc
    }
    if(String(args.ref).startsWith('myfx:'))return myFxRef(workspace,args.ref)
    return api.get(args.ref,ctx)
  }
  async function playable(doc){
    try{await api.settings(doc,{},ctx);return {instantiable:true}}
    catch(error){return {instantiable:false,reason:error.message}}
  }
  async function propose(args,doc,extra={}){
    const original=await source(args)
    const validation=api.validate(doc)
    if(!validation.ok)fail('Invalid proposal: '+validation.errors[0].path+' '+validation.errors[0].message)
    await api.settings(doc,{},ctx)
    const revision=args.ref==='editor:active'?args.revision:undefined
    const baseData={...extra,doc,validation,revision,proposal:true,instantiable:true}
    const data:typeof baseData & {variants?:{doc:typeof doc,changes?:ReturnType<typeof changeList>}[],saved?:unknown}=baseData
    if(data.variants){
      for(const variant of data.variants){
        variant.changes=changeList(original,variant.doc)
        const delivered=await forStudio({...data,doc:variant.doc})
        if(delivered)variant.doc=delivered
      }
      if(Buffer.byteLength(JSON.stringify(data.variants))>2<<20)
        fail('Variants exceed 2 MiB. Request fewer styles or a smaller source.')
    }
    const liveDoc=await forStudio(data)
    if(args.save_as)data.saved=(await workspace.saveDraft(args.save_as,doc)).ref
    return {text:json(data),data,liveDoc,changes:changeList(original,doc)}
  }
  const deps={source,ctx,propose,renderer,workspace}
  return {
    ...createAuthorHandlers(deps),
    ...renderHandlers(deps),
    async vfx_playback({revision,action,time}){
      const doc=await source({ref:'editor:active',revision,direct:true})
      if(!['play','pause','restart','seek'].includes(action))fail('Unknown playback command')
      if(action==='seek'?(!Number.isFinite(time)||time<0||time>doc.duration):time!==undefined)fail('Provide time inside the take for seek only')
      const data={revision,playback:{action,time},queued:true}
      return {data,text:json(data)}
    },
    async vfx_library(args){
      const data=await readMyFx(workspace.root,args)
      return {text:json(data),data}
    },
    async vfx_ratings(args){
      const data=await readRatings(workspace.root,redrawnIds,id=>({id,name:byId.get(id)?.short??'',versions:versionsOf(id)}),args)
      return {text:ratingLines(data),data}
    },
    ...catalogHandlers({workspace,ctx,source,playable,tools,combatSchema,json,fail}),
    async vfx_editor(){
      const data=await workspace.editorSnapshot()
      return {text:json(data),data}
    },
    async vfx_edit(args){
      const shared=args.ref==='editor:active'
      const doc=await source(args)
      const {doc:next,changed,validation}=await api.edit(doc,args.patch,ctx)
      const baseData={doc:next,changed,validation}
    const data:typeof baseData & {proposal?:boolean,saved?:unknown}=baseData
      if(shared&&validation.ok)Object.assign(data,{proposal:true,revision:args.revision})
      if(String(args.ref).startsWith('myfx:')&&validation.ok)data.proposal=true
      const target=args.save_as??(typeof args.ref==='string'&&args.ref.startsWith('draft:')?args.ref:null)
      if(target){
        if(!validation.ok)fail('Not saved: the edited document is invalid: '+validation.errors.slice(0,5).map(e=>e.path+' '+e.message).join('; '))
        data.saved=(await workspace.saveDraft(target,next)).ref
      }
      if(validation.ok)Object.assign(data,await playable(next))
      return {text:json(data),data,changes:changeList(doc,next),liveDoc:await forStudio(data)}
    },
    async vfx_compose(args){
      const level=args.level??'composition'
      const baseDoc={format:api.FORMAT,level,name:args.name}
    const doc:typeof baseDoc & Outline=baseDoc
      if(args.description)doc.description=args.description
      if(args.palette)doc.palette=args.palette
      for(const k of ['inputs','anchors','duration','loop','colorDirector','beats','timeWarp','postFx'])if(args[k]!==undefined)doc[k]=args[k]
      if(level==='composition'){
        if(!args.layers?.length)fail('A composition needs layers.')
        const used=new Set()
        doc.layers=[]
        for(const [i,l] of args.layers.entries()){
          const {kind,params,use,effect,as,mod,...rest}=l
          const ref=use===undefined?undefined:typeof use==='number'||/^#?\d+$/.test(use)?'fx:'+String(use).replace('#',''):use
          const named=ref&&!as?await api.get(ref,ctx):null
          const base=as??kind??named?.render?.kind??named?.layers?.[0]?.effect?.render?.kind??named?.name??effect?.render?.kind??'layer'
          let name=slug(base).replace(/^[^a-z]+/,'').slice(0,40)||'layer'+i
          while(used.has(name))name+='-'+i
          used.add(name)
          const layer={as:name,...rest}
          if(ref!==undefined)layer.use=ref
          else if(effect)layer.effect=effect
          else if(kind){
            const stacked=mod??(i>0&&api.modKinds.includes(kind)&&!rest.at&&!rest.transform&&!rest.anchor&&!rest.with)
            layer.effect={level:'effect',render:{kind,params:stacked?{}:params??{}}}
            if(stacked)layer.mod=true
          }else fail('Layer '+i+' needs use, kind or effect.')
          if(mod===true)layer.mod=true
          doc.layers.push(layer)
        }
      }else{
        if(!args.actors?.length)fail('A scene needs actors.')
        doc.actors=args.actors
        for(const k of ['links','outcome','camera'])if(args[k])doc[k]=args[k]
      }
      const validation=api.validate(doc)
      const baseData={doc,validation}
    const data:typeof baseData & {saved?:unknown}=baseData
      if(validation.ok){
        try{await api.resolve(doc,ctx)}catch(error){fail('Not saved: '+error.message)}
        Object.assign(data,await playable(doc))
        data.saved=(await workspace.saveDraft(args.save_as??args.name,doc)).ref
      }
      return {text:json(data),data,liveDoc:await forStudio(data)}
    },
    ...deliveryHandlers({workspace,source,ctx,frames,template,limits,fail})
  }
}
