import {mkdir,readFile,readdir,realpath,rm,stat,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {inOrder,publishFile} from './publishFile.mjs'
import {activityLog,editorLease} from './liveReview.mjs'

// Drafts and exports live in one folder. Every write is confined to it:
// names are slugs, paths are checked after resolving links, sizes are capped.
export const limits={draft:1<<20,file:64<<20,export:256<<20}
const fail=(message,code='invalid')=>{throw Object.assign(Error(message),{code})}
export const slug=text=>String(text??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64).replace(/-+$/,'')
const segment=/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/

export async function openWorkspace(folder,{publishSaves=true,log=()=>{}}:{publishSaves?:boolean,log?:(...message:string[])=>void}={}){
  const root=path.resolve(folder)
  await mkdir(path.join(root,'drafts'),{recursive:true})
  await mkdir(path.join(root,'exports'),{recursive:true})
  const real=await realpath(root)
  async function inside(target){
    const parent=await realpath(path.dirname(target))
    const rel=path.relative(real,path.join(parent,path.basename(target)))
    if(!rel||rel.startsWith('..')||path.isAbsolute(rel))fail('Path escapes the workspace','forbidden')
    return path.join(parent,path.basename(target))
  }
  const draftName=name=>{
    const s=slug(String(name).replace(/^(draft|comp|scene):/,''))
    if(!s)fail('A draft name needs letters or digits')
    return s
  }
  const draftFile=name=>path.join(real,'drafts',draftName(name)+'.vfx.json')
  const liveFile=path.join(real,'.live.json')
  const editor=editorLease(real),publish=activityLog(liveFile)
  let lastLive:{state:string,updatedAt:number,id?:number}={state:'idle',updatedAt:0}
  async function writeLive(payload){
    const next={...payload,updatedAt:payload.updatedAt??Date.now()}
    await publish(next)
    lastLive=next
    return next
  }
  return {
    root:real,
    draftName,
    liveFile,
    editorSnapshot:editor.snapshot,
    getLiveStatus:()=>lastLive,
    setLiveStatus:writeLive,
    async saveDraft(name,doc){
      const data=JSON.stringify(doc,null,2)+'\n'
      if(Buffer.byteLength(data)>limits.draft)fail('A draft is limited to '+(limits.draft>>10)+' KiB')
      const desired=draftFile(name)
      return inOrder(desired,async()=>{
        const file=await inside(desired)
        await publishFile(file,data)
        const ref='draft:'+draftName(name)
        if(publishSaves)await writeLive({state:'ready',tool:'save',label:'Ready · '+(doc.name||ref),ref,level:doc.level,name:doc.name,doc})
        return {ref,path:file}
      })
    },
    // comp:<slug> and scene:<slug> are drafts of that level.
    async loadDraft(ref){
      const [, prefix='draft',name]=String(ref).match(/^(?:(draft|comp|scene):)?(.+)$/)??[]
      const file=draftFile(name)
      let doc
      try{doc=JSON.parse(await readFile(file,'utf8'))}
      catch(error){
        if(error instanceof SyntaxError)fail('Invalid JSON in draft '+name)
        if(error.code!=='ENOENT')throw error
        const ext=prefix==='scene'?'.scene.json':'.composition.json'
        const folder=prefix==='scene'?'scenes':'examples'
        const exPath=path.join(path.dirname(real),folder,draftName(name)+ext)
        doc=JSON.parse(await readFile(exPath,'utf8').catch(()=>fail('No draft '+ref,'not_found')))
      }
      if(prefix==='comp'&&doc.level!=='composition'||prefix==='scene'&&doc.level!=='scene')fail(ref+' is a '+doc.level+', not a '+(prefix==='comp'?'composition':'scene'),'not_found')
      return doc
    },
    async listDrafts(){
      const names=(await readdir(path.join(real,'drafts'))).filter(n=>n.endsWith('.vfx.json')).sort()
      const out=[]
      for(const name of names){
        try{
          const doc=JSON.parse(await readFile(path.join(real,'drafts',name),'utf8'))
          out.push({ref:'draft:'+name.slice(0,-9),level:doc.level,name:doc.name,description:doc.description,origin:doc.origin,
            palette:doc.palette,layers:doc.layers?.map(l=>l.as),actors:doc.actors?.map(a=>a.as)})
        }catch(error){
          if(error.code!=='ENOENT')log('Skipped unreadable draft',name,error.code??error.name)
        }
      }
      return out
    },
    // files: [{name: 'a/b.ext', data}] -> written below exports/<folder>/
    async writeExport(folder,files){
      const dir=path.join(real,'exports',slug(folder)||'export')
      let total=0
      const plan=files.map(({name,data})=>{
        const parts=String(name).split('/')
        if(!parts.every(p=>segment.test(p)&&p!=='..'&&!p.endsWith('.')))fail('Unsafe export file name '+name,'forbidden')
        const bytes=typeof data==='string'?Buffer.from(data,'utf8'):Buffer.from(data.buffer,data.byteOffset,data.byteLength)
        if(bytes.length>limits.file)fail(name+' exceeds '+(limits.file>>20)+' MiB')
        total+=bytes.length
        return {parts,bytes}
      })
      if(total>limits.export)fail('Export exceeds '+(limits.export>>20)+' MiB')
      await rm(await inside(dir),{recursive:true,force:true})
      const written=[]
      for(const {parts,bytes} of plan){
        const file=path.join(dir,...parts)
        await mkdir(path.dirname(file),{recursive:true})
        const target=await inside(file)
        await writeFile(target,bytes)
        written.push({path:target,bytes:bytes.length})
      }
      return {dir,files:written}
    },
    async size(file){return (await stat(file)).size}
  }
}
