// Minimal Chrome DevTools Protocol client for headless Edge or Chrome, plus
// the local dev server. Uses only Node built-ins (global WebSocket, fetch).
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdir,readFile,rm} from 'node:fs/promises'
import path from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const browsers=[
  process.env.VFX_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean)

// Starts scripts/serve.mjs on a free port and returns its origin.
export async function serve(){
  const child=spawn(process.execPath,[path.join(root,'scripts','serve.mjs')],{cwd:root,env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']})
  const origin=await new Promise((resolve,reject)=>{
    let text=''
    child.stdout.on('data',d=>{
      text+=d
      const m=text.match(/http:\/\/127\.0\.0\.1:(\d+)/)
      if(m)resolve(m[0])
    })
    child.on('exit',code=>reject(Error('serve.mjs exited with '+code+': '+text)))
  })
  return {origin,close:()=>child.kill()}
}

// Counts live GL programs (the same set Three keeps in renderer.info.programs)
// and the first rendered frame after a mark. Injected before page scripts.
export const probe=`(()=>{
  const live=new Set()
  const P=WebGL2RenderingContext.prototype,create=P.createProgram,remove=P.deleteProgram
  P.createProgram=function(){const p=create.call(this);live.add(p);return p}
  P.deleteProgram=function(p){live.delete(p);return remove.call(this,p)}
  window.__vfxProbe={programs:()=>live.size}
})()`

export async function launch({profile,args=[]}={}){
  const exe=browsers.find(file=>existsSync(file))
  if(!exe)throw Error('No Edge or Chrome found. Set VFX_BROWSER.')
  await rm(profile,{recursive:true,force:true})
  await mkdir(profile,{recursive:true})
  const proc=spawn(exe,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run',
    '--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-sync',
    '--hide-scrollbars','--mute-audio','--force-device-scale-factor=1','--window-size=1280,800',
    '--ignore-gpu-blocklist','--enable-unsafe-swiftshader',...args,'about:blank'],{stdio:['ignore','ignore','pipe']})
  let stderr=''
  proc.stderr.on('data',d=>{stderr=(stderr+d).slice(-4000)})
  const portFile=path.join(profile,'DevToolsActivePort')
  for(let i=0;i<200&&!existsSync(portFile);i++)await sleep(50)
  if(!existsSync(portFile)){proc.kill();throw Error('Browser did not start: '+stderr)}
  let lines=[]
  for(let i=0;i<40&&lines.length<2;i++){lines=(await readFile(portFile,'utf8')).trim().split(/\r?\n/);if(lines.length<2)await sleep(50)}
  const ws=new WebSocket('ws://127.0.0.1:'+lines[0]+lines[1])
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=()=>reject(Error('CDP connection failed'))})
  let next=0
  const pending=new Map(),listeners=new Set()
  ws.onmessage=event=>{
    const msg=JSON.parse(event.data)
    if(msg.id&&pending.has(msg.id)){
      const {resolve,reject}=pending.get(msg.id)
      pending.delete(msg.id)
      msg.error?reject(Error(msg.error.message+' '+(msg.error.data||''))):resolve(msg.result)
    }else for(const f of listeners)f(msg)
  }
  const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
    const id=++next
    pending.set(id,{resolve,reject})
    ws.send(JSON.stringify({id,method,params,sessionId}))
  })
  const version=await send('Browser.getVersion')
  async function page({init=probe}={}){
    const {targetId}=await send('Target.createTarget',{url:'about:blank'})
    const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
    const call=(method,params)=>send(method,params,sessionId)
    const waitFor=(method,timeout=120000)=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{listeners.delete(f);reject(Error('Timed out waiting for '+method))},timeout)
      const f=msg=>{if(msg.sessionId===sessionId&&msg.method===method){clearTimeout(timer);listeners.delete(f);resolve(msg.params)}}
      listeners.add(f)
    })
    const errors=[]
    listeners.add(msg=>{
      if(msg.sessionId!==sessionId)return
      if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails?.exception?.description||msg.params.exceptionDetails?.text)
      if(msg.method==='Runtime.consoleAPICalled'&&msg.params.type==='error')errors.push(msg.params.args.map(a=>a.value??a.description).join(' '))
    })
    await call('Page.enable');await call('Runtime.enable');await call('Performance.enable')
    if(init)await call('Page.addScriptToEvaluateOnNewDocument',{source:init})
    return {
      call,errors,targetId,
      async goto(url){
        const loaded=waitFor('Page.loadEventFired')
        await call('Page.navigate',{url})
        await loaded
      },
      async evaluate(expression,timeout=600000){
        const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,timeout})
        if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
        return r.result.value
      },
      close:()=>send('Target.closeTarget',{targetId})
    }
  }
  async function close(){
    try{await send('Browser.close')}catch{}
    ws.close()
    for(let i=0;i<40&&proc.exitCode===null;i++)await sleep(50)
    if(proc.exitCode===null)proc.kill()
    for(let i=0;i<10;i++){
      try{await rm(profile,{recursive:true,force:true});break}catch{await sleep(200)}
    }
  }
  return {page,close,version,executable:exe}
}
