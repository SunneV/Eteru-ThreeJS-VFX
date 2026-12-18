import {mkdir,readFile,readdir,realpath,rename,rm,stat,writeFile} from 'node:fs/promises'
import path from 'node:path'

// Drafts and exports live in one folder. Every write is confined to it:
// names are slugs, paths are checked after resolving links, sizes are capped.
export const limits={draft:1<<20,file:64<<20,export:256<<20}
const fail=(message,code='invalid')=>{throw Object.assign(Error(message),{code})}
export const slug=text=>String(text??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64).replace(/-+$/,'')
const segment=/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/

export async function openWorkspace(folder){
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
  return {
    root:real,
    draftName,
    async saveDraft(name,doc){
      const data=JSON.stringify(doc,null,2)+'\n'
      if(Buffer.byteLength(data)>limits.draft)fail('A draft is limited to '+(limits.draft>>10)+' KiB')
      const file=await inside(draftFile(name)),temp=file+'.tmp'
      await writeFile(temp,data,'utf8');await rename(temp,file)
      return {ref:'draft:'+draftName(name),path:file}
    },
    // comp:<slug> and scene:<slug> are drafts of that level.
    async loadDraft(ref){
      const [, prefix='draft',name]=String(ref).match(/^(?:(draft|comp|scene):)?(.+)$/)??[]
      const file=draftFile(name)
      const doc=JSON.parse(await readFile(file,'utf8').catch(()=>fail('No draft '+ref,'not_found')))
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
        }catch{}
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
