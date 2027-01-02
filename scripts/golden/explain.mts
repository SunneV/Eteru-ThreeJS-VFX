import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {decode} from './fingerprint.mjs'
import {plan,describe} from './run.mjs'
import {readGolden} from './store.mjs'

// Entries ending in these suffixes hold exact integers, booleans and
// strings. Every other number in an entry is a quantized float code.
const exact=key=>/\|(node|geometry)$|\.meta$/.test(key)
const show=v=>typeof v==='number'?+decode(v).toPrecision(6):Array.isArray(v)?v.map(show):
  v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,show(x)])):v
const text=(key,v)=>{
  const s=JSON.stringify(exact(key)?v:show(v))
  return s.length>160?s.slice(0,157)+'…':s
}
// Lists the first fields where two dumps of one sample differ.
export function diffEntries(a,b,limit){
  const lines=[]
  let count=0
  const keys=[...new Set([...a.keys(),...b.keys()])]
  for(const key of keys){
    const x=a.get(key),y=b.get(key)
    if(ArrayBuffer.isView(x)&&ArrayBuffer.isView(y)){
      const float=/Float/.test(a.get(key+'.meta')?.[1]??b.get(key+'.meta')?.[1]??'')
      const n=Math.max((x as import('three').TypedArray).length,(y as import('three').TypedArray).length)
      let d=0,first=-1
      for(let i=0;i<n;i++)if(x[i]!==y[i]){d++;if(first<0)first=i}
      if(!d)continue
      count++
      if(lines.length<limit){
        const v=(arr,i)=>i>=arr.length?'∅':float?+decode(arr[i]).toPrecision(6):arr[i]
        lines.push(key+': '+d+' of '+n+' values differ; first ['+first+'] '+v(x,first)+' → '+v(y,first))
      }
      continue
    }
    const sx=x===undefined?'∅':text(key,x),sy=y===undefined?'∅':text(key,y)
    if(sx===sy)continue
    count++
    if(lines.length<limit)lines.push(key+': '+sx+' → '+sy)
  }
  return {count,lines}
}

function mainRoot(root){
  return path.dirname(path.resolve(root,execFileSync('git',['-C',root,'rev-parse','--git-common-dir'],{encoding:'utf8'}).trim()))
}
// Checks the reference commit out into a temporary worktree, dumps the
// preset in both trees and prints the differing objects and fields.
export async function explain({root,store,id,ref,look,lod,time,limit,runAll}){
  if(!Number.isInteger(id)){console.error('Usage: node scripts/golden.mjs --explain <id> [--ref <git-ref>]');return 1}
  const {meta,rows}=await readGolden(store)
  ref??=meta?.source&&!meta.source.dirtySrc?meta.source.commit:'HEAD'
  const base=mainRoot(root)
  const dir=path.join(base,'.worktrees','golden-ref-'+process.pid)
  const git=(...a)=>execFileSync('git',['-C',base,...a],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
  console.log('#'+id+' · reference '+ref+' (left) → working tree (right)')
  git('worktree','add','--detach',dir,ref)
  try{
    const [before,after]=await Promise.all([dir,root].map(tree=>runAll(tree,{ids:[id],workers:1,dump:true})))
    const a=before.results.get(id),b=after.results.get(id),stored=rows.get(id)
    if(a?.missing||b?.missing){console.log('The preset exists only in the '+(a?.missing?'working tree':'reference')+'.');return 1}
    for(const r of [a,b])if(r.error){console.log(r.error);return 1}
    // Samples with the same differing fields print once.
    const groups=new Map()
    for(let i=0;i<b.hashes.length;i++){
      const d=describe(i)
      if(look&&d.look!==look||lod!==null&&lod!==undefined&&d.lod!==Number(lod)||time&&d.time!==Number(time))continue
      if(a.hashes[i]===b.hashes[i])continue
      const golden=stored?stored.hashes[i]===a.hashes[i]?'reference':stored.hashes[i]===b.hashes[i]?'working tree':'neither':'none'
      const {count,lines}=diffEntries(a.dumps[i],b.dumps[i],limit)
      if(count>lines.length)lines.push('… '+(count-lines.length)+' more')
      const key=count+'\n'+lines.join('\n')
      if(!groups.has(key))groups.set(key,{count,lines,samples:[],golden:new Set()})
      groups.get(key).samples.push(d.look+' lod'+d.lod+' t'+d.time)
      groups.get(key).golden.add(golden)
    }
    for(const g of groups.values()){
      console.log('\n'+g.samples.join(', ')+'\n'+g.count+' fields differ · stored golden equals '+[...g.golden].join(' / '))
      for(const line of g.lines)console.log('  '+line)
    }
    const differing=groups.size
    const shaders=b.shaders.flatMap((h,i)=>h===a.shaders[i]?[]:[plan.looks[Math.floor(i/plan.lods.length)]+' lod'+plan.lods[i%plan.lods.length]])
    if(shaders.length)console.log('\nShader text differs (warning only): '+shaders.join(', '))
    if(!differing)console.log('\nNo fingerprint differs between the two trees for the selected samples.')
    return 0
  }finally{
    if(existsSync(dir))git('worktree','remove','--force',dir)
  }
}
