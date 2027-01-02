// Reproducible size and speed readouts of the editor and catalog.
//   node scripts/measure.mjs --label <name> [--out <dir>] [--skip test,build,browser,programs]
// Writes <out>/measure-<label>.json (default out: build/reports) and prints a
// table against measure-baseline.json in the same folder when it exists.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import path from 'node:path'
import {performance} from 'node:perf_hooks'
import {gzipSync} from 'node:zlib'
import {makeTemplate,root} from './assets.mjs'
import {presetPool} from './presetPool.mjs'
import {measure as ratchet} from './ratchet.mjs'
import {browserNumbers} from './measure/browser.mjs'
import {median,round,revision,catalogImport,testWall,buildSizes,sourceSize} from './measure/node.mjs'

const args=process.argv.slice(2)
const option=(name,fallback=null)=>{const i=args.indexOf(name);return i<0?fallback:args[i+1]}
const skip=new Set((option('--skip')||'').split(',').filter(Boolean))

async function programs(look='cinematic',lod=0){
  const keys=await presetPool(new URL('./measure/programs.mjs',import.meta.url),{root,look,lod},{
    batch:12,select:ids=>ids
  })
  const all=new Set(),per=[]
  for(const row of keys.values()){
    per.push(row.keys.length)
    for(const key of row.keys)all.add(key)
  }
  return {programsDistinct:all.size,programsPerPresetMax:Math.max(...per),programsPerPresetMedian:median(per),programsPresets:keys.size}
}

const label=option('--label')
if(!label){console.error('Usage: node scripts/measure.mjs --label <name> [--out <dir>] [--skip test,build,browser,programs]');process.exit(1)}
const out=path.resolve(option('--out')||path.join(root,'build','reports'))
await mkdir(out,{recursive:true})
const t0=performance.now()
const {commit,dirty}=await revision()
const template=await makeTemplate()
const r=await ratchet()
const baseNumbers={
  ...await catalogImport(),
  ...await sourceSize(),
  base64Bytes:r.base64Bytes,
  moduleTemplateBytes:Buffer.byteLength(template),moduleTemplateGzipBytes:gzipSync(template,{level:9}).length,
  ...skip.has('programs')?{}:await programs(),
  ...skip.has('test')?{}:await testWall(),
  ...skip.has('build')?{}:await buildSizes()
}
const numbers:typeof baseNumbers & {browserDetail?:Record<string,unknown>}=baseNumbers
const browser=skip.has('browser')?null:await browserNumbers({profileRoot:out})
if(browser){
  const {opens,errors,browser:product,gpu,startRuns,...flat}=browser
  Object.assign(numbers,flat)
  numbers.browserDetail={product,gpu,startRuns,opens,errors}
}
const result={label,created:new Date().toISOString(),commit,dirty,node:process.version,seconds:round((performance.now()-t0)/1000),numbers}
const file=path.join(out,'measure-'+label+'.json')
await writeFile(file,JSON.stringify(result,null,1)+'\n')

const base=label==='baseline'?null:JSON.parse(await readFile(path.join(out,'measure-baseline.json'),'utf8').catch(()=>'null'))
const rows=Object.entries(numbers).filter(([,v])=>typeof v==='number')
const fmt=v=>v===undefined||v===null?'—':Number.isInteger(v)?v.toLocaleString('en-US'):v.toLocaleString('en-US',{maximumFractionDigits:2})
console.log(['metric'.padEnd(26),(base?'baseline':'').padStart(14),label.padStart(14),base?'change'.padStart(10):''].join(''))
for(const [k,v] of rows){
  const b=base?.numbers?.[k]
  const change=typeof b==='number'&&b?((v-b)/b*100).toFixed(1)+'%':''
  console.log([k.padEnd(26),(base?fmt(b):'').padStart(14),fmt(v).padStart(14),change.padStart(10)].join(''))
}
console.log('→ '+file+' ('+result.seconds+' s)')
