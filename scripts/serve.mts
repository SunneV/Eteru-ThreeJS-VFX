import {createServer} from 'node:http'
import {openLocal} from './openLocal.mjs'
import {mkdir,open,readFile,realpath,stat} from 'node:fs/promises'
import {inOrder,publishFile} from '../mcp/publishFile.mjs'
import {acceptsLoopback,liveStream} from '../mcp/liveStream.mjs'
import {diagnostic,monitor} from '../mcp/diagnostics.mjs'
import {editorLease} from '../mcp/liveReview.mjs'
import {libraryBroker} from '../mcp/library.mjs'
import {ratingsEndpoint} from '../mcp/ratings.mjs'
import path from 'node:path'
import {root,makeArchive,makeTemplate,publicPath} from './assets.mjs'
import {buildCatalogIndex} from './index.mjs'

const log=diagnostic('Studio')
const port=Number(process.env.PORT||8080)
if(!Number.isInteger(port)||port<0||port>65535){
  log('PORT must be an integer from 0 to 65535. Use 0 for a free port.')
  process.exit(2)
}
const host='127.0.0.1'
const dirArg=process.argv.indexOf('--dir')
const serveDir=dirArg>=0?path.resolve(root,process.argv[dirArg+1]):process.env.SERVE_DIR?path.resolve(root,process.env.SERVE_DIR):null
const baseDir=serveDir||root
const rootReal=await realpath(baseDir)
const workspaceRoot=path.resolve(process.env.VFX_WORKSPACE||path.join(root,'.vfx-workspace'))
const liveFile=path.join(workspaceRoot,'.live.json')
const editor=editorLease(workspaceRoot)
const library=libraryBroker(workspaceRoot),ratings=ratingsEndpoint(workspaceRoot)
const leaseStatus=monitor('Expire editor lease'),readStatus=monitor('Read latest state')
setInterval(()=>editor.expire().then(()=>leaseStatus(),leaseStatus),5000).unref()
async function updateEditor(req,res){
  if(req.method!=='POST'||req.headers['x-eteru-studio']!=='editor'||
    req.headers.origin!=='http://'+req.headers.host)return res.writeHead(403).end()
  const chunks=[]
  let length=0
  try{
    for await(const chunk of req){
      length+=chunk.length
      if(length>1<<20)return res.writeHead(413).end()
      chunks.push(chunk)
    }
    await editor.write(JSON.parse(Buffer.concat(chunks).toString('utf8')))
    res.writeHead(204).end()
  }catch(error){res.writeHead(409).end(error.message)}
}
async function readLive(){
  try{
    const data=await readFile(liveFile,'utf8')
    readStatus()
    return data
  }catch(error){
    readStatus(error.code==='ENOENT'?undefined:error)
    return JSON.stringify({state:'idle',updatedAt:0})
  }
}
async function writeLive(payload){
  const text=JSON.stringify({...payload,updatedAt:payload.updatedAt??Date.now()},null,2)+'\n'
  return inOrder(liveFile,async()=>{
    await mkdir(workspaceRoot,{recursive:true})
    await publishFile(liveFile,text)
    return text
  })
}
// A single stat per polling interval covers every connected Studio tab.
let version,snapshot
const versionOf=info=>[info.mtimeMs,info.ctimeMs,info.ino,info.size].join('-')
const subscribe=liveStream(async()=>{
  const info=await stat(liveFile).catch(error=>{
    if(error.code==='ENOENT')return null
    throw error
  })
  if(!info){
    if(version!=='idle')snapshot={state:'idle',updatedAt:0}
    version='idle'
  }else if(version!==versionOf(info)){
    // A snapshot can be replaced atomically between the stat and open.
    // Read the payload and its identity from the same handle.
    const handle=await open(liveFile,'r')
    try{
      const current=await handle.stat()
      snapshot=JSON.parse(await handle.readFile('utf8'))
      version=versionOf(current)
    }finally{await handle.close()}
  }
  return snapshot
})
let indexCache=null
const catalogFiles=()=>indexCache??=buildCatalogIndex().then(r=>r.files)
const mime={
  '.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8',
  '.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8',
  '.json':'application/json','.woff2':'font/woff2','.woff':'font/woff',
  '.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg',
  '.md':'text/plain;charset=utf-8','.txt':'text/plain;charset=utf-8','.gif':'image/gif'
}
async function resolve(name,searchParams){
  if(name==='__eteru_vfx/live/latest')return [await readLive(),mime['.json']]
  if(!serveDir){
    if(name==='__eteru_vfx/source.zip')return [await makeArchive(),'application/zip']
    if(name==='__eteru_vfx/effect.mjs'){
      const raw=searchParams?.get('kinds')
      const kinds=raw?raw.split(',').map(s=>s.trim()).filter(Boolean):null
      return [await makeTemplate(kinds),mime['.mjs']]
    }
    if(name.startsWith('index/')){
      const data=(await catalogFiles()).get(name.slice(6))
      if(data!==undefined)return [data,mime['.json']]
    }
    if(!publicPath(name))return null
  }
  if(name.includes('\\')||name.includes('\0')||name.split('/').some(s=>s.startsWith('.')))return null
  const file=await realpath(path.resolve(baseDir,name))
  const rel=path.relative(rootReal,file)
  if(rel.startsWith('..')||path.isAbsolute(rel))return null
  return [await readFile(file),mime[path.extname(name)]||'application/octet-stream']
}
const server=createServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  let url,pathname
  try{
    url=new URL(req.url,'http://'+host)
    pathname=decodeURIComponent(url.pathname)
  }catch{return res.writeHead(400).end()}
  const localHost=acceptsLoopback({host:req.headers.host})
  if(pathname.startsWith('/__eteru_vfx/live')){
    if(!localHost||req.headers.origin&&req.headers.origin!=='http://'+req.headers.host||
      !['none','same-origin',undefined].includes(req.headers['sec-fetch-site']))return res.writeHead(403).end()
    if(pathname==='/__eteru_vfx/live/editor')return updateEditor(req,res)
    if(pathname==='/__eteru_vfx/live/ratings')return ratings(req,res)
    if(pathname==='/__eteru_vfx/live/library')return library(req,res,(server.address() as import('node:net').AddressInfo).port)
    if(pathname==='/__eteru_vfx/live/config'){
      if(req.method!=='GET'||req.headers['x-eteru-studio']!=='setup')return res.writeHead(403).end()
      const localConfig={mcpServers:{'eteru-vfx':{command:'node',args:[path.join(root,'mcp','server.mjs')],env:{VFX_WORKSPACE:workspaceRoot}}}}
      return res.writeHead(200,{'Content-Type':mime['.json']}).end(JSON.stringify(localConfig))
    }
  }
  if(pathname==='/__eteru_vfx/live'&&req.method==='GET')return subscribe(res)
  if(pathname==='/__eteru_vfx/live'&&req.method==='POST'){
    const chunks=[]
    let bytes=0
    try{
      for await(const chunk of req){
        bytes+=chunk.length
        if(bytes>1<<20)return res.writeHead(413).end()
        chunks.push(chunk)
      }
      const written=await writeLive(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      res.writeHead(200,{'Content-Type':'application/json'}).end(written)
    }catch(error){res.writeHead(400).end(error.message)}
    return
  }
  try{
    const result=await resolve(pathname==='/'?'index.html':pathname.slice(1),url.searchParams)
    if(!result)return res.writeHead(404).end()
    const [content,type]=result
    const data=localHost&&type===mime['.html']&&(pathname==='/'||pathname==='/index.html')
      ?Buffer.from(content.toString().replace('</head>','<meta name="eteru-live" content="local"></head>'))
      :content
    res.writeHead(200,{'Content-Type':type,'Content-Length':Buffer.byteLength(data)})
    res.end(req.method==='HEAD'?undefined:data)
  }catch(error){
    if(error instanceof URIError)return res.writeHead(400).end()
    if(['ENOENT','EISDIR','ENOTDIR'].includes(error.code))return res.writeHead(404).end()
    log('Request failed',req.method,JSON.stringify(pathname),error.code||error.name,error.message)
    res.writeHead(500).end('Build error. See the terminal.')
  }
})
server.on('error',(error:NodeJS.ErrnoException)=>{
  log('Listen failed',error.code,error.code==='EADDRINUSE'?'Port '+port+' is busy. Close the other server or set PORT=0 for a free port.':error.message)
  process.exitCode=1
})
server.listen(port,host,()=>{
  const address=server.address() as import('node:net').AddressInfo
  if(process.argv.includes('--open'))openLocal(address.port)
  else console.log('Eteru VFX · http://'+host+':'+address.port+' · Ctrl+C to stop')
  log(serveDir?'Static preview':'Development server','· workspace',workspaceRoot)
})
