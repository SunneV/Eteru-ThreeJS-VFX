#!/usr/bin/env node
// Eteru-ThreeJS-VFX MCP server: find, fetch, edit, mix and export effects.
// stdio (newline-delimited JSON-RPC 2.0) by default; --http <port> serves
// Streamable HTTP POST /mcp on 127.0.0.1 only. See docs/MCP.md.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'

// stdout carries the protocol; route stray logs of imported modules to stderr.
console.log=console.info=console.debug=console.error
const root=fileURLToPath(new URL('../',import.meta.url))
const pkg=JSON.parse(readFileSync(path.join(root,'package.json'),'utf8'))
const [{openWorkspace},{tools,createHandlers},{createRenderer}]=await Promise.all([
  import('./workspace.mjs'),import('./tools.mjs'),import('./render/browser.mjs')])

export const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
const maxMessage=8<<20
const log=(...a)=>process.stderr.write('[eteru-vfx] '+a.join(' ')+'\n')
const workspace=await openWorkspace(process.env.VFX_WORKSPACE||path.join(root,'.vfx-workspace'))
let renderer
const handlers=createHandlers({
  workspace,
  renderer:()=>renderer??=createRenderer({root,profiles:process.env.VFX_BROWSER_PROFILES||path.join(workspace.root,'.profiles'),log}),
  template:async kinds=>(await import('../scripts/assets.mjs')).makeTemplate(kinds)
})
const instructions='Eteru-ThreeJS-VFX: 4812 procedural Three.js VFX presets as eteru-vfx/1 documents (effect, composition, scene). '+
  'Typical flow: vfx_search → vfx_get → vfx_edit (merge patch, e.g. palette) → vfx_compose (stack mod layers or mix components) → vfx_preview → vfx_export (threejs-module, json-project, bevy, bevy-018, godot, unity, unreal, gif, png …). '+
  'vfx_schema explains documents, settings and the params of every renderer kind. Drafts and exports are written to the workspace '+workspace.root+'.'

const error=(id,code,message,data)=>({jsonrpc:'2.0',id,error:{code,message,...(data?{data}:{})}})
const result=(id,value)=>({jsonrpc:'2.0',id,result:value})
const cookTools=new Set(['vfx_compose','vfx_edit','vfx_preview','vfx_export','vfx_storyboard_render','vfx_validate'])
async function call(name,args){
  const handler=Object.hasOwn(handlers,name)&&handlers[name]
  if(!handler)return null
  const emit=cookTools.has(name)
  if(emit)await workspace.setLiveStatus?.({state:'cooking',tool:name,label:'AI Cooking… · '+name,name:args?.name||args?.ref||''}).catch(()=>{})
  try{
    const out=await handler(args??{})
    if(emit){
      const cur=workspace.getLiveStatus?.()
      if(cur?.state==='cooking'){
        await workspace.setLiveStatus?.({state:'ready',tool:name,label:'Done · '+name,ref:cur.ref,level:cur.level,name:cur.name,doc:cur.doc}).catch(()=>{})
      }
    }
    const content=[...(out.images??[]).map(i=>({type:'image',...i})),{type:'text',text:out.text}]
    return {content,...(out.data!==undefined?{structuredContent:out.data}:{}),isError:false}
  }catch(failure){
    if(emit)await workspace.setLiveStatus?.({state:'error',tool:name,label:failure.message}).catch(()=>{})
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
          capabilities:{tools:{listChanged:false}},serverInfo:{name:'eteru-threejs-vfx',title:'Eteru-ThreeJS-VFX',version:pkg.version},instructions})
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
    log('internal error',failure.stack??failure)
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
async function shutdown(code=0){
  if(closing)return
  closing=true
  try{await renderer?.close()}catch{}
  process.exit(code)
}
process.on('exit',()=>renderer?.kill())
process.on('SIGINT',()=>shutdown(0))
process.on('SIGTERM',()=>shutdown(0))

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
  const local=/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/
  const server=createServer((req,res)=>{
    const origin=req.headers.origin
    if(origin&&!local.test(origin))return res.writeHead(403).end('Forbidden origin')
    const urlPath=new URL(req.url,'http://127.0.0.1').pathname
    if(urlPath==='/live'&&req.method==='GET'){
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'})
      let last=''
      const push=()=>{
        const text=JSON.stringify(workspace.getLiveStatus?.()??{state:'idle'})
        if(text!==last){last=text;res.write('event: live\ndata: '+text+'\n\n')}
      }
      push()
      const timer=setInterval(push,120)
      const ping=setInterval(()=>res.write(': ping\n\n'),15000)
      req.on('close',()=>{clearInterval(timer);clearInterval(ping)})
      return
    }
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
  server.listen(port,'127.0.0.1',()=>log('http://127.0.0.1:'+server.address().port+'/mcp · workspace '+workspace.root))
  server.on('error',failure=>{log(failure.message);shutdown(1)})
}

const flag=process.argv.indexOf('--http')
if(flag>=0){
  const port=Number(process.argv[flag+1]??0)
  if(!Number.isInteger(port)||port<0||port>65535){log('--http needs a port number');process.exit(2)}
  serveHttp(port)
}else serveStdio()
