// Bundled into server.mjs at the root of the offline archive. No npm imports.
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {realpath,stat} from 'node:fs/promises'
import path from 'node:path'
import {pipeline} from 'node:stream/promises'
import {fileURLToPath} from 'node:url'
import {openLocal} from './openLocal.mjs'

const root=await realpath(fileURLToPath(new URL('./dist/',import.meta.url)))
const host='127.0.0.1'
const mime:Record<string,string>={
  '.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8',
  '.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8',
  '.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg',
  '.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml','.woff2':'font/woff2',
  '.txt':'text/plain;charset=utf-8','.zip':'application/zip'
}

// Audio seeks use byte ranges. Ignore unsupported multipart requests safely.
function interval(range:string|undefined,size:number){
  const pair=range?.match(/^bytes=(\d*)-(\d*)$/)
  if(!pair||(!pair[1]&&!pair[2]))return
  const start=pair[1]?Number(pair[1]):Math.max(0,size-Number(pair[2]))
  const end=pair[1]&&pair[2]?Math.min(Number(pair[2]),size-1):size-1
  if(start>end||start>=size)return null
  return {start,end}
}

const server=createServer(async (req,res)=>{
  try{
    if(req.method!=='GET'&&req.method!=='HEAD'){
      res.writeHead(405,{Allow:'GET, HEAD'}).end()
      return
    }
    const pathname=decodeURIComponent(new URL(req.url??'/','http://'+host).pathname)
    const name=pathname==='/'?'index.html':pathname.slice(1)
    if(/[\\:\0]/.test(name)||name.split('/').includes('..')||path.isAbsolute(name)){
      res.writeHead(400).end()
      return
    }
    const file=await realpath(path.join(root,name))
    const rel=path.relative(root,file)
    if(rel.startsWith('..')||path.isAbsolute(rel))throw Error('Outside the studio')
    const entry=await stat(file)
    if(!entry.isFile())throw Error('Expected file')
    const part=interval(req.headers.range,entry.size)
    if(part===null){
      res.writeHead(416,{'Content-Range':'bytes */'+entry.size}).end()
      return
    }
    res.setHeader('Accept-Ranges','bytes')
    res.setHeader('Cache-Control','no-cache')
    res.setHeader('Content-Type',mime[path.extname(name)]??'application/octet-stream')
    res.setHeader('Content-Length',part?part.end-part.start+1:entry.size)
    if(part){
      res.statusCode=206
      res.setHeader('Content-Range','bytes '+part.start+'-'+part.end+'/'+entry.size)
    }
    if(req.method==='HEAD'){res.end();return}
    await pipeline(createReadStream(file,part),res)
  }catch(error){
    if(res.destroyed||res.headersSent)return
    res.writeHead(error instanceof URIError?400:404).end()
  }
})

// Saves are tied to the origin. Prefer a stable port and honor explicit PORT.
let port=Number(process.env.PORT||8080)
if(!Number.isInteger(port)||port<0||port>65535)throw Error('Invalid PORT')
server.on('error',(error:NodeJS.ErrnoException)=>{
  if(error.code==='EADDRINUSE'&&!process.env.PORT&&port!==0){
    console.warn('Port '+port+' is busy. Using another port with separate browser saves.')
    port=port<8083?port+1:0
    server.listen(port,host)
    return
  }
  console.error(error.code==='EADDRINUSE'?'Port '+port+' is busy. Close the other server or set PORT.':error.message)
  process.exitCode=1
})
server.once('listening',()=>{
  const address=server.address()
  if(address&&typeof address!=='string')openLocal(address.port)
})
server.listen(port,host)
