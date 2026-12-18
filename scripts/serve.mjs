import {createServer} from 'node:http'
import {mkdir,readFile,realpath,rename,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {root,makeArchive,makeTemplate,publicPath} from './assets.mjs'
import {buildCatalogIndex} from './index.mjs'

const port=Number(process.env.PORT||8080)
const host='127.0.0.1'
const dirArg=process.argv.indexOf('--dir')
const serveDir=dirArg>=0?path.resolve(root,process.argv[dirArg+1]):process.env.SERVE_DIR?path.resolve(root,process.env.SERVE_DIR):null
const baseDir=serveDir||root
const rootReal=await realpath(baseDir)
const workspaceRoot=path.resolve(process.env.VFX_WORKSPACE||path.join(root,'.vfx-workspace'))
const liveFile=path.join(workspaceRoot,'.live.json')
async function readLive(){
  try{return await readFile(liveFile,'utf8')}catch{return JSON.stringify({state:'idle',updatedAt:0})}
}
async function writeLive(payload){
  await mkdir(workspaceRoot,{recursive:true})
  const text=JSON.stringify({...payload,updatedAt:payload.updatedAt??Date.now()},null,2)+'\n'
  const tmp=liveFile+'.tmp'
  await writeFile(tmp,text,'utf8');await rename(tmp,liveFile)
  return text
}
let indexCache=null
const catalogFiles=()=>indexCache??=buildCatalogIndex().then(r=>r.files)
const mime={
  '.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8',
  '.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8',
  '.json':'application/json','.woff2':'font/woff2','.woff':'font/woff',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg',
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
  const url=new URL(req.url,'http://'+host)
  const pathname=decodeURIComponent(url.pathname)
  if(pathname==='/__eteru_vfx/live'&&req.method==='GET'){
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'})
    let last=''
    const tick=async()=>{
      const raw=await readLive()
      if(raw!==last){last=raw;res.write('event: live\ndata: '+raw.trim().replace(/\r?\n/g,' ')+'\n\n')}
    }
    await tick()
    const timer=setInterval(()=>tick().catch(()=>{}),120)
    const ping=setInterval(()=>res.write(': ping\n\n'),15000)
    req.on('close',()=>{clearInterval(timer);clearInterval(ping)})
    return
  }
  if(pathname==='/__eteru_vfx/live'&&req.method==='POST'){
    const chunks=[];let bytes=0
    req.on('data',c=>{bytes+=c.length;if(bytes<=1<<20)chunks.push(c)})
    req.on('end',async()=>{
      try{
        const payload=JSON.parse(Buffer.concat(chunks).toString('utf8'))
        const written=await writeLive(payload)
        res.writeHead(200,{'Content-Type':'application/json'}).end(written)
      }catch(err){res.writeHead(400).end(err.message)}
    })
    return
  }
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405,{Allow:'GET, HEAD'}).end()
  try{
    const result=await resolve(pathname==='/'?'index.html':pathname.slice(1),url.searchParams)
    if(!result)return res.writeHead(404).end()
    const [data,type]=result
    res.writeHead(200,{'Content-Type':type,'Content-Length':Buffer.byteLength(data)})
    res.end(req.method==='HEAD'?undefined:data)
  }catch(error){
    if(error instanceof URIError)return res.writeHead(400).end()
    if(['ENOENT','EISDIR','ENOTDIR'].includes(error.code))return res.writeHead(404).end()
    console.error(error)
    res.writeHead(500).end('Build error. See the terminal.')
  }
})
server.on('error',error=>{
  console.error(error.code==='EADDRINUSE'?'Port '+port+' is busy. Set PORT=8081 and retry.':error.message)
  process.exitCode=1
})
server.listen(port,host,()=>console.log('Eteru-ThreeJS-VFX · http://'+host+':'+server.address().port+' · Ctrl+C'))
