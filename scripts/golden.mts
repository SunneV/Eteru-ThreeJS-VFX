import '../src/runtime.js'
// Golden fingerprints of every preset: geometry, transforms, materials and
// uniforms after deterministic updates (see scripts/golden/run.mjs).
//   node scripts/golden.mjs                 check the working tree (npm run golden:check)
//   node scripts/golden.mjs --update        record new IDs; refuses changed ones
//   node scripts/golden.mjs --update --accept   also overwrite changed IDs
//   node scripts/golden.mjs --explain <id> [--ref <git-ref>] [--look toon] [--lod 2] [--time .41] [--limit 12]
// Options: --workers <n>, --ids <a>-<b>
import {execFileSync} from 'node:child_process'
import {performance} from 'node:perf_hooks'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {plan,perPreset,describe} from './golden/run.mjs'
import {readGolden,writeGolden} from './golden/store.mjs'
import {explain} from './golden/explain.mjs'
import {runAll,repeatSample} from './golden/pool.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const store=path.join(root,'tests','golden')
const args=process.argv.slice(2)
const option=(name,fallback=null)=>{const i=args.indexOf(name);return i<0?fallback:args[i+1]}
const flag=name=>args.includes(name)
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim()

function compare(golden,results,catalog,subset){
  const report={changed:[],missing:[],added:[],errors:[],issues:[],shaders:[]}
  for(const [id,r] of results){
    if(r.error){report.errors.push(r);continue}
    if(r.missing)continue
    report.issues.push(...r.issues.map(x=>'#'+id+' '+r.kind+' '+x))
    const g=golden.get(id)
    if(!g){report.added.push(id);continue}
    const slots=r.hashes.flatMap((h,i)=>h===g.hashes[i]?[]:[i])
    if(slots.length)report.changed.push({id,kind:r.kind,slots})
    const shader=r.shaders.flatMap((h,i)=>h===g.shaders[i]?[]:[i])
    if(shader.length)report.shaders.push({id,kind:r.kind,slots:shader})
  }
  if(!subset)for(const id of golden.keys())if(!catalog.has(id))report.missing.push(id)
  return report
}
const slotText=slots=>{
  const groups=new Map()
  for(const i of slots){
    const d=describe(i),key=d.look+' lod'+d.lod
    groups.set(key,[...(groups.get(key)||[]),d.time])
  }
  return [...groups].map(([k,t])=>k+' t'+t.join('/')).join(', ')
}
function printReport(report,limit=40){
  const byKind=new Map()
  for(const c of report.changed)byKind.set(c.kind,(byKind.get(c.kind)||0)+1)
  if(report.changed.length){
    console.log('\nChanged presets: '+report.changed.length+' ('+[...byKind].map(([k,n])=>k+' '+n).join(', ')+')')
    for(const c of report.changed.slice(0,limit))console.log('  #'+c.id+' '+c.kind+': '+slotText(c.slots))
    if(report.changed.length>limit)console.log('  … '+(report.changed.length-limit)+' more')
    console.log('Explain one: node scripts/golden.mjs --explain '+report.changed[0].id)
  }
  if(report.missing.length)console.log('\nIDs in the golden set but not in the catalog: '+report.missing.slice(0,40).join(' '))
  for(const e of report.errors.slice(0,10))console.log('\nError in #'+e.id+' '+e.kind+':\n'+e.error)
  if(report.issues.length){
    console.log('\nDeterminism: '+report.issues.length+' failures')
    for(const x of report.issues.slice(0,limit))console.log('  '+x)
  }
  if(report.shaders.length){
    console.log('\nWarning: shader text changed in '+report.shaders.length+' presets (not part of pass/fail)')
    for(const c of report.shaders.slice(0,10))console.log('  #'+c.id+' '+c.kind)
  }
  if(report.added.length)console.log('\nNote: '+report.added.length+' presets have no golden yet (npm run golden:update records them)')
}
function parseIds(text){
  if(!text)return null
  const [a,b=a]=text.split('-').map(Number)
  return Array.from({length:b-a+1},(_,i)=>a+i)
}

async function main(){
  const t0=performance.now()
  const workers=Number(option('--workers'))||undefined
  if(flag('--explain')){
    const code=await explain({root,store,id:Number(option('--explain')),ref:option('--ref'),look:option('--look'),
      lod:option('--lod'),time:option('--time'),limit:Number(option('--limit'))||12,runAll})
    process.exitCode=code
    return
  }
  const update=flag('--update'),ids=parseIds(option('--ids'))
  const {meta,rows}=await readGolden(store)
  if(!update&&!meta){
    console.error('No golden set in tests/golden. Record one with: npm run golden:update')
    process.exitCode=1;return
  }
  if(meta&&JSON.stringify(meta.plan)!==JSON.stringify(plan)){
    console.error('The sampling plan changed. Record a new set with: node scripts/golden.mjs --update --accept')
    if(!update){process.exitCode=1;return}
  }
  let last=0
  const {results,catalog}=await runAll(root,{ids,workers,onProgress:(done,total)=>{
    if(process.stdout.isTTY&&done-last>=100){last=done;process.stdout.write('\r'+done+' / '+total)}
  }})
  if(process.stdout.isTTY)process.stdout.write('\r')
  const report=compare(rows,results,catalog,!!ids)
  const seconds=(performance.now()-t0)/1000
  const fingerprints=results.size*perPreset
  printReport(report)
  const failed=report.changed.length||report.missing.length||report.errors.length||report.issues.length
  if(!update){
    console.log('\ngolden:check '+(failed?'FAILED':'passed')+' · '+results.size+' presets · '+fingerprints+' fingerprints · '+
      [...results.keys()].filter(repeatSample).length+' presets rebuilt in '+plan.looks.length+' looks · '+seconds.toFixed(1)+' s')
    process.exitCode=failed?1:0
    return
  }
  if(report.errors.length||report.issues.length||(report.changed.length&&!flag('--accept'))||report.missing.length&&!flag('--accept')){
    console.error('\ngolden:update refused. Changed or broken presets need a review; never update goldens to hide a diff.'+
      (report.errors.length||report.issues.length?'':' Use --accept only for an intended, described change.'))
    process.exitCode=1;return
  }
  const next=new Map(ids?rows:[])
  for(const [id,r] of results)if(!r.missing)next.set(id,{id,kind:r.kind,hashes:r.hashes,shaders:r.shaders})
  const dirty=git('status','--porcelain','--','src').length>0
  await writeGolden(store,{format:1,plan,
    quantization:'float32 rounded to 20 mantissa bits, |x| < 2^-30 is 0, one NaN code',
    hash:'sha1 of the entry stream, first 48 bits in base64url',
    source:{commit:git('rev-parse','--short','HEAD'),dirtySrc:dirty},presets:next.size},next)
  console.log('golden:update wrote '+next.size+' presets ('+report.added.length+' new, '+report.changed.length+' changed) in '+seconds.toFixed(1)+' s')
}
await main()
