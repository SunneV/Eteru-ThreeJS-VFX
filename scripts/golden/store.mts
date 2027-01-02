import {mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {plan,perPreset} from './run.mjs'

// tests/golden/<first>-<last>.txt holds 500 IDs a shard, one line per ID:
// `<id> <kind> <hashes> <shaders>`, where <hashes> joins 40 eight-character
// hashes ordered look, LOD, time (see run.mjs) and <shaders> joins the eight
// warning-only shader digests ordered look, LOD.
export const shardSize=500
const width=8
const shardName=id=>{
  const first=Math.floor((id-1)/shardSize)*shardSize+1
  return String(first).padStart(5,'0')+'-'+String(first+shardSize-1).padStart(5,'0')+'.txt'
}
const split=(text,n)=>Array.from({length:text.length/width},(_,i)=>text.slice(i*width,i*width+width)).slice(0,n)

export async function readGolden(dir){
  const meta=JSON.parse(await readFile(path.join(dir,'meta.json'),'utf8').catch(()=>'null'))
  const rows=new Map()
  if(!meta)return {meta,rows}
  for(const file of (await readdir(dir)).filter(f=>/^\d{5}-\d{5}\.txt$/.test(f)).sort()){
    for(const line of (await readFile(path.join(dir,file),'utf8')).split(/\r?\n/)){
      if(!line||line.startsWith('#'))continue
      const [id,kind,hashes,shaders]=line.split(' ')
      rows.set(+id,{id:+id,kind,hashes:split(hashes,perPreset),shaders:split(shaders,plan.looks.length*plan.lods.length)})
    }
  }
  return {meta,rows}
}

export async function writeGolden(dir,meta,rows){
  await mkdir(dir,{recursive:true})
  for(const file of await readdir(dir))if(/^\d{5}-\d{5}\.txt$/.test(file))await rm(path.join(dir,file))
  const shards=new Map()
  for(const r of [...rows.values()].sort((a,b)=>a.id-b.id)){
    const name=shardName(r.id)
    if(!shards.has(name))shards.set(name,['# id kind hashes(look,lod,time) shaders(look,lod) · see scripts/golden/store.mjs'])
    shards.get(name).push(r.id+' '+r.kind+' '+r.hashes.join('')+' '+r.shaders.join(''))
  }
  for(const [name,lines] of shards)await writeFile(path.join(dir,name),lines.join('\n')+'\n')
  await writeFile(path.join(dir,'meta.json'),JSON.stringify(meta,null,2)+'\n')
}
