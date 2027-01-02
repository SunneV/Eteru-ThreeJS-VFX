import {execFile,spawn} from 'node:child_process'
import {readFile,readdir,stat} from 'node:fs/promises'
import path from 'node:path'
import {performance} from 'node:perf_hooks'
import {promisify} from 'node:util'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import {root,release} from '../assets.mjs'

export const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length%2?s[s.length>>1]:(s[s.length/2-1]+s[s.length/2])/2}
const run=promisify(execFile)
export const round=x=>+x.toFixed(1)

// Catalog import in fresh processes: module graph plus every preset record.
export async function catalogImport(){
  const url=pathToFileURL(path.join(root,'src/catalog/collection.js')).href
  const code=`const t=performance.now();await import(${JSON.stringify(url)});console.log(performance.now()-t)`
  const times=[]
  for(let i=0;i<5;i++)times.push(+(await run(process.execPath,['--input-type=module','-e',code])).stdout)
  return {catalogImportMs:round(median(times)),catalogImportRuns:times.map(round)}
}
// npm needs a shell on Windows (npm.cmd); Node itself does not.
function timed(command,argv=[]){
  return new Promise<{ms:number,code:number|string,out:string}>((resolve,reject)=>{
    const t0=performance.now()
    const child=command==='npm'?spawn('npm '+argv.join(' '),{cwd:root,stdio:['ignore','pipe','pipe'],shell:true}):
      spawn(command,argv,{cwd:root,stdio:['ignore','pipe','pipe']})
    let out=''
    child.stdout.on('data',d=>{out=(out+d).slice(-20000)})
    child.stderr.on('data',d=>{out=(out+d).slice(-20000)})
    child.once('error',reject)
    child.once('close',(code,signal)=>resolve({ms:performance.now()-t0,code:code??signal,out}))
  })
}
export async function testWall(){
  const r=await timed('npm',['test'])
  const count=key=>+(r.out.match(new RegExp('ℹ '+key+' (\\d+)'))?.[1]??NaN)
  return {npmTestMs:Math.round(r.ms),npmTestPass:count('pass'),npmTestFail:count('fail'),npmTestOk:r.code===0}
}
export async function buildSizes(){
  const r=await timed(process.execPath,['scripts/build.mjs'])
  if(r.code)throw Error('Build failed:\n'+r.out)
  const html=await readFile(path.join(root,'dist','index.html'))
  const zip=await stat(path.join(root,'build',release+'.zip'))
  return {buildMs:Math.round(r.ms),distHtmlBytes:html.length,distHtmlGzipBytes:gzipSync(html,{level:9}).length,sourceZipBytes:zip.size}
}
export async function sourceSize(){
  let bytes=0,lines=0
  const paths=[]
  const walk=async dir=>{
    for(const e of await readdir(dir,{withFileTypes:true})){
      const full=path.join(dir,e.name)
      if(e.isDirectory())await walk(full)
      else if(e.name.endsWith('.js'))paths.push(full)
    }
  }
  await walk(path.join(root,'src'))
  // Bound I/O while keeping the filesystem workers busy on large trees.
  for(let i=0;i<paths.length;i+=16){
    const files=await Promise.all(paths.slice(i,i+16).map(full=>readFile(full,'utf8')))
    for(const source of files){
      const text=source.replaceAll('\r\n','\n')
      bytes+=Buffer.byteLength(text)
      lines+=text.split('\n').length
    }
  }
  return {srcBytes:bytes,srcFiles:paths.length,srcLines:lines}
}

export async function revision(){
  const git=async args=>(await run('git',['-C',root,...args])).stdout.trim()
  const commit=await git(['rev-parse','--short','HEAD'])
  const dirty=!!await git(['status','--porcelain'])
  return {commit,dirty}
}
