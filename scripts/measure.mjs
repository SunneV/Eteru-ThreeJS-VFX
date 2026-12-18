// Reproducible size and speed readouts of the editor and catalog.
//   node scripts/measure.mjs --label <name> [--out <dir>] [--skip test,build,browser,programs]
// Writes <out>/measure-<label>.json (default out: build/reports) and prints a
// table against measure-baseline.json in the same folder when it exists.
import {execFile,spawn} from 'node:child_process'
import {readFile,readdir,stat,writeFile,mkdir} from 'node:fs/promises'
import {availableParallelism} from 'node:os'
import path from 'node:path'
import {performance} from 'node:perf_hooks'
import {promisify} from 'node:util'
import {Worker} from 'node:worker_threads'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import {makeTemplate,release} from './assets.mjs'
import {measure as ratchet} from './ratchet.mjs'
import {browserNumbers} from './measure/browser.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const args=process.argv.slice(2)
const option=(name,fallback=null)=>{const i=args.indexOf(name);return i<0?fallback:args[i+1]}
const skip=new Set((option('--skip')||'').split(',').filter(Boolean))
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length%2?s[s.length>>1]:(s[s.length/2-1]+s[s.length/2])/2}
const run=promisify(execFile)
const round=x=>+x.toFixed(1)

// Catalog import in fresh processes: module graph plus every preset record.
async function catalogImport(){
  const url=pathToFileURL(path.join(root,'src/catalog/collection.js')).href
  const code=`const t=performance.now();await import(${JSON.stringify(url)});console.log(performance.now()-t)`
  const times=[]
  for(let i=0;i<5;i++)times.push(+(await run(process.execPath,['--input-type=module','-e',code])).stdout)
  return {catalogImportMs:round(median(times)),catalogImportRuns:times.map(round)}
}
// npm needs a shell on Windows (npm.cmd); Node itself does not.
function timed(command,argv=[]){
  return new Promise(resolve=>{
    const t0=performance.now()
    const child=command==='npm'?spawn('npm '+argv.join(' '),{cwd:root,stdio:['ignore','pipe','pipe'],shell:true}):
      spawn(command,argv,{cwd:root,stdio:['ignore','pipe','pipe']})
    let out=''
    child.stdout.on('data',d=>{out=(out+d).slice(-20000)})
    child.stderr.on('data',d=>{out=(out+d).slice(-20000)})
    child.on('exit',code=>resolve({ms:performance.now()-t0,code,out}))
  })
}
async function testWall(){
  const r=await timed('npm',['test'])
  const count=key=>+(r.out.match(new RegExp('ℹ '+key+' (\\d+)'))?.[1]??NaN)
  return {npmTestMs:Math.round(r.ms),npmTestPass:count('pass'),npmTestFail:count('fail'),npmTestOk:r.code===0}
}
async function buildSizes(){
  const r=await timed(process.execPath,['scripts/build.mjs'])
  if(r.code)throw Error('Build failed:\n'+r.out)
  const html=await readFile(path.join(root,'dist','index.html'))
  const zip=await stat(path.join(root,'build',release+'.zip'))
  return {buildMs:Math.round(r.ms),distHtmlBytes:html.length,distHtmlGzipBytes:gzipSync(html,{level:9}).length,sourceZipBytes:zip.size}
}
async function sourceSize(){
  let bytes=0,files=0,lines=0
  const walk=async dir=>{
    for(const e of await readdir(dir,{withFileTypes:true})){
      const full=path.join(dir,e.name)
      if(e.isDirectory())await walk(full)
      else if(e.name.endsWith('.js')){
        const text=(await readFile(full,'utf8')).replaceAll('\r\n','\n')
        bytes+=Buffer.byteLength(text);files++;lines+=text.split('\n').length
      }
    }
  }
  await walk(path.join(root,'src'))
  return {srcBytes:bytes,srcFiles:files,srcLines:lines}
}
async function programs(look='cinematic',lod=0){
  const n=Math.max(1,availableParallelism()-2),keys=new Map()
  const pool=Array.from({length:n},()=>new Worker(new URL('./measure/programs.mjs',import.meta.url),{workerData:{root,look,lod}}))
  let queue=null
  await new Promise((resolve,reject)=>{
    let open=n
    for(const w of pool){
      w.on('error',reject);w.on('exit',()=>{if(--open===0)resolve()})
      const next=()=>{const ids=queue.splice(0,12);w.postMessage(ids.length?{ids}:{})}
      w.on('message',msg=>{
        if(msg.ready){queue??=msg.ready.slice();next();return}
        for(const r of msg)keys.set(r.id,r.keys)
        next()
      })
    }
  })
  const all=new Set([...keys.values()].flat()),per=[...keys.values()].map(k=>k.length)
  return {programsDistinct:all.size,programsPerPresetMax:Math.max(...per),programsPerPresetMedian:median(per),programsPresets:keys.size}
}

const label=option('--label')
if(!label){console.error('Usage: node scripts/measure.mjs --label <name> [--out <dir>] [--skip test,build,browser,programs]');process.exit(1)}
const out=path.resolve(option('--out')||path.join(root,'build','reports'))
await mkdir(out,{recursive:true})
const t0=performance.now()
const commit=(await run('git',['-C',root,'rev-parse','--short','HEAD'])).stdout.trim()
const dirty=(await run('git',['-C',root,'status','--porcelain'])).stdout.trim().length>0
const template=await makeTemplate()
const r=await ratchet()
const numbers={
  ...await catalogImport(),
  ...await sourceSize(),
  base64Bytes:r.base64Bytes,
  moduleTemplateBytes:Buffer.byteLength(template),moduleTemplateGzipBytes:gzipSync(template,{level:9}).length,
  ...skip.has('programs')?{}:await programs(),
  ...skip.has('test')?{}:await testWall(),
  ...skip.has('build')?{}:await buildSizes()
}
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
