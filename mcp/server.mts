#!/usr/bin/env node
// Eteru VFX MCP server: find, fetch, edit, mix and export effects.
// stdio (newline-delimited JSON-RPC 2.0) by default; --http <port> serves
// Streamable HTTP POST /mcp on 127.0.0.1 only. See docs/MCP.md.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {diagnostic,monitor} from './diagnostics.mjs'
import {acceptsLoopback,liveStream} from './liveStream.mjs'
import {finishEntry,historyEntry,thumbnail} from './liveReview.mjs'

// stdout carries the protocol; route stray logs of imported modules to stderr.
console.log=console.info=console.debug=console.error
const root=fileURLToPath(new URL('../',import.meta.url))
const pkg=JSON.parse(readFileSync(path.join(root,'package.json'),'utf8'))
const [{openWorkspace},{tools,createHandlers},{createRenderer}]=await Promise.all([
  import('./workspace.mjs'),import('./tools.mjs'),import('./render/browser.mjs')])

export const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
const maxMessage=8<<20
const log=diagnostic('MCP')
const workspace=await openWorkspace(process.env.VFX_WORKSPACE||path.join(root,'.vfx-workspace'),{publishSaves:false,log})
let renderer
const handlers=createHandlers({
  workspace,
  renderer:()=>renderer??=createRenderer({root,profiles:process.env.VFX_BROWSER_PROFILES||path.join(workspace.root,'.profiles'),log}),
  template:async kinds=>(await import('../scripts/assets.mjs')).makeTemplate(kinds)
})
const instructions='Eteru VFX: procedural Three.js VFX presets as eteru-vfx/1 documents (effect, composition, scene). '+
  'Call vfx_editor first for a shared project. Edit editor:active at its revision with vfx_edit or vfx_gizmo. Auto apply is controlled by the tab. Read back the applied revision. Keep My FX private unless separately shared. '+
  'Stage the requested action first. Use native actors, animated sockets and a single contact clock. Preserve the silhouette and read the action from multiple views. Give materials volume through depth, occlusion, parallax and secondary motion. Avoid using glow to substitute for geometry. '+
  'Use vfx_director for compatible actions, vfx_variants and vfx_compare for alternatives. Prefer instancing, bounded coverage and lower detail for distant effects. Before delivery run vfx_validate and vfx_review with final:true and purpose. Inspect the returned frames, resolve clipping and cost regressions, and rerun. State measured budgets or missing evidence. Never infer GPU speed or native engine equivalence from a thumbnail. '+
  'vfx_schema explains documents, settings and the params of every renderer kind. Drafts and exports are written to the workspace '+workspace.root+'.'

const error=(id,code,message,data?)=>({jsonrpc:'2.0',id,error:{code,message,...(data?{data}:{})}})
const result=(id,value)=>({jsonrpc:'2.0',id,result:value})
const writeStatus=monitor('Write Live state',log)
const publish=entry=>workspace.setLiveStatus(entry).then(()=>writeStatus(),writeStatus)
async function call(name,args){
  const handler=Object.hasOwn(handlers,name)&&handlers[name]
  if(!handler)return null
  const start=performance.now()
  const entry=historyEntry(name,args)
  await publish(entry)
  try{
    const out=await handler(args??{})
    const done=finishEntry(entry,out.data,out.changes,out.liveDoc)
    done.thumbnail=await thumbnail(out.images?.[0]).catch(()=>undefined)
    await publish(done)
    const content=[...(out.images??[]).map(i=>({type:'image',...i})),{type:'text',text:out.text}]
    return {content,...(out.data!==undefined?{structuredContent:out.data}:{}),isError:false}
  }catch(failure){
    log(name,'failed',failure.code||failure.name,Math.round(performance.now()-start)+' ms')
    await publish({...entry,state:'error',label:failure.message.slice(0,200)})
    const errors=failure.errors?.slice(0,20)
    return {content:[{type:'text',text:'Error: '+failure.message+(errors?'\n'+errors.map(e=>e.path+' '+e.message).join('\n'):'')}],isError:true}
  }
}
// One JSON-RPC message in, a response (or null for notifications) out.
export async function handle(message){
  if(!message||typeof message!=='object'||message.jsonrpc!=='2.0')return error(message?.id??null,-32600,'Invalid Request')
  const {id,method,params}=message
  const isNotification=id===undefined
  if(typeof method!=='string'){
    if('result' in message||'error' in message)return null
    return error(id??null,-32600,'Invalid Request')
  }
  if(isNotification)return null
  try{
    switch(method){
      case 'initialize':{
        const asked=params?.protocolVersion
        return result(id,{protocolVersion:versions.includes(asked)?asked:versions[0],
          capabilities:{tools:{listChanged:false}},serverInfo:{name:'eteru-threejs-vfx',title:'Eteru VFX',version:pkg.version},instructions})
      }
      case 'ping':return result(id,{})
      case 'tools/list':return result(id,{tools})
      case 'tools/call':{
        if(typeof params?.name!=='string')return error(id,-32602,'tools/call needs params.name')
        if(params.arguments!==undefined&&(typeof params.arguments!=='object'||Array.isArray(params.arguments)))return error(id,-32602,'arguments must be an object')
        const out=await call(params.name,params.arguments)
        return out?result(id,out):error(id,-32602,'Unknown tool: '+params.name)
      }
      default:return error(id,-32601,'Method not found: '+method)
    }
  }catch(failure){
    log('Internal error',failure.code||failure.name,failure.stack?.split('\n')[1]??'')
    return error(id,-32603,'Internal error: '+failure.message)
  }
}
async function respond(text){
  let message
  try{message=JSON.parse(text)}catch{return error(null,-32700,'Parse error')}
  if(Array.isArray(message)){
    if(!message.length)return error(null,-32600,'Invalid Request')
    const out=(await Promise.all(message.map(handle))).filter(Boolean)
    return out.length?out:null
  }
  return handle(message)
}

let closing=false
async function shutdown(code=0,signal=false){
  // A second signal requests immediate termination. The exit handler can
  // still stop the owned child if the render queue cannot drain in time.
  if(closing){
    if(signal)process.exit(code)
    return
  }
  closing=true
  setTimeout(()=>{
    log('Renderer shutdown timed out')
    process.exit(code||1)
  },15000).unref()
  try{await renderer?.close()}catch(error){log('Renderer shutdown failed:',error.message)}
  process.exit(code)
}
process.on('exit',()=>renderer?.kill())
process.on('SIGINT',()=>shutdown(0,true))
process.on('SIGTERM',()=>shutdown(0,true))

function serveStdio(){
  const lines=createInterface({input:process.stdin,crlfDelay:Infinity})
  let pending=0,ended=false
  const write=message=>{if(message)process.stdout.write(JSON.stringify(message)+'\n')}
  lines.on('line',async line=>{
    if(!line.trim())return
    if(line.length>maxMessage)return write(error(null,-32600,'Message too large'))
    pending++
    try{write(await respond(line))}finally{if(--pending===0&&ended)shutdown(0)}
  })
  lines.on('close',()=>{ended=true;if(!pending)shutdown(0)})
  log('stdio ready · workspace '+workspace.root)
}

function serveHttp(port){
  const subscribe=liveStream(()=>workspace.getLiveStatus?.())
  const server=createServer((req,res)=>{
    if(!acceptsLoopback(req.headers))return res.writeHead(403).end('Forbidden host or origin')
    let urlPath
    try{urlPath=new URL(req.url,'http://127.0.0.1').pathname}
    catch{return res.writeHead(400).end('Invalid URL')}
    if(urlPath==='/live'&&req.method==='GET')return subscribe(res)
    if(urlPath!=='/mcp')return res.writeHead(404).end()
    if(req.method!=='POST')return res.writeHead(405,{Allow:'POST'}).end()
    const chunks=[];let size=0
    req.on('data',chunk=>{
      size+=chunk.length
      if(size>maxMessage){res.writeHead(413).end();req.destroy()}
      else chunks.push(chunk)
    })
    req.on('end',async ()=>{
      if(res.writableEnded)return
      const out=await respond(Buffer.concat(chunks).toString('utf8'))
      if(!out)return res.writeHead(202).end()
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(out))
    })
  })
  server.listen(port,'127.0.0.1',()=>log('http://127.0.0.1:'+(server.address() as import('node:net').AddressInfo).port+'/mcp · workspace '+workspace.root))
  server.on('error',failure=>{log(failure.message);shutdown(1)})
}

const flag=process.argv.indexOf('--http')
if(flag>=0){
  const port=Number(process.argv[flag+1]??0)
  if(!Number.isInteger(port)||port<0||port>65535){log('--http needs a port number');process.exit(2)}
  serveHttp(port)
}else serveStdio()
