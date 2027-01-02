// Stable identity of published presets. ids.lock.json maps every public ID
// to its internal key `<pack>:<slug>` and its document level. The file is
// append-only: an ID or a key is never changed, reused or removed, so old
// URLs (?fx=4767), saved projects and exported lists keep working.
//   node scripts/ids.mjs            check the catalog against the lock
//   node scripts/ids.mjs --append   add catalog records missing from the lock
import {readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {slug} from '../src/core/slug.js'

export const root=fileURLToPath(new URL('../',import.meta.url))
export const lockFile=path.join(root,'ids.lock.json')
export type IdLock=Record<string,{key:string,level:string}>
export const readLock=():IdLock=>JSON.parse(readFileSync(lockFile,'utf8'))
// One entry per line keeps appended IDs readable in a diff.
export const formatLock=(lock:IdLock)=>'{\n'+Object.entries(lock).sort((a,b)=>Number(a[0])-Number(b[0]))
  .map(([id,v])=>JSON.stringify(id)+':'+JSON.stringify(v)).join(',\n')+'\n}\n'

export async function audit(lock:IdLock){
  const {effects,packKeyOf}=await import(pathToFileURL(path.join(root,'src/catalog/collection.js')).href)
  const problems=[],missing=[],keys=new Map()
  for(const [id,{key,level}] of Object.entries(lock)){
    if(keys.has(key))problems.push('key '+key+' is used by '+keys.get(key)+' and '+id)
    keys.set(key,id)
    if(level!=='effect')problems.push(id+': level '+level)
    if(!/^[a-z0-9-]+:[a-z0-9-]+$/.test(key))problems.push(id+': malformed key '+key)
  }
  const ids=new Set(effects.map(e=>String(e.id)))
  for(const id of Object.keys(lock))if(!ids.has(id))problems.push(id+' is locked but missing from the catalog')
  for(const e of effects)if(!lock[e.id])missing.push(e)
  return {problems,missing,packKeyOf}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const lock=readLock()
  const {problems,missing,packKeyOf}=await audit(lock)
  if(process.argv.includes('--append')&&missing.length){
    const used=new Set(Object.values(lock).map(v=>v.key))
    for(const e of missing){
      const base=packKeyOf(e)+':'+(slug(e.short||e.name||'')||'effect')
      let key=base
      for(let n=2;used.has(key);n++)key=base+'-'+n
      used.add(key);lock[e.id]={key,level:'effect'}
    }
    writeFileSync(lockFile,formatLock(lock))
    console.log('Appended '+missing.length+' IDs to ids.lock.json')
  }else if(missing.length)problems.push(missing.length+' catalog IDs are not locked (first '+missing[0].id+'): node scripts/ids.mjs --append')
  for(const p of problems)console.error(p)
  console.log(Object.keys(lock).length+' locked IDs'+(problems.length?', '+problems.length+' problems':', ok'))
  process.exitCode=problems.length?1:0
}
