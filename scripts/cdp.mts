// Minimal Chrome DevTools Protocol client for headless Edge or Chrome, plus
// the local dev server. Uses only Node built-ins (global WebSocket, fetch).
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdir,mkdtemp,readFile} from 'node:fs/promises'
import path from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
import {connect} from '../mcp/render/cdp.mjs'
import {browserPid,closeBrowser,removePrivateProfile} from '../mcp/render/browserProcess.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const browsers=[
  process.env.VFX_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean)

// Starts scripts/serve.mjs on a free port and returns its origin.
export async function serve({directory,workspace}:{directory?:string,workspace?:string}={}){
  const env:NodeJS.ProcessEnv={...process.env,PORT:'0'}
  if(directory)env.SERVE_DIR=directory
  if(workspace)env.VFX_WORKSPACE=workspace
  const child=spawn(process.execPath,[path.join(root,'scripts','serve.mjs')],{cwd:root,env,stdio:['ignore','pipe','pipe'],windowsHide:true})
  let errors=''
  child.stderr.on('data',d=>{errors=(errors+d).slice(-2000)})
  const origin=await new Promise<string>((resolve,reject)=>{
    let text=''
    const timer=setTimeout(()=>{
      child.kill()
      reject(Error('Local VFX server startup timed out: '+errors))
    },30000)
    function ready(d){
      text=(text+d).slice(-2000)
      const m=text.match(/http:\/\/127\.0\.0\.1:(\d+)/)
      if(!m)return
      clearTimeout(timer)
      child.stdout.off('data',ready)
      resolve(m[0])
    }
    child.stdout.on('data',ready)
    child.once('error',error=>{clearTimeout(timer);reject(error)})
    child.once('exit',code=>{
      clearTimeout(timer)
      reject(Error('serve.mjs exited with '+code+': '+text+errors))
    })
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

export async function launch({profile,args=[]}:{profile?:string,args?:string[]}={}){
  const exe=browsers.find(file=>existsSync(file))
  if(!exe)throw Error('No Edge or Chrome found. Set VFX_BROWSER.')
  // Use a private profile even for concurrent runs with the same prefix.
  await mkdir(path.dirname(profile),{recursive:true})
  const dir=await mkdtemp(path.resolve(profile)+'-')
  const proc=spawn(exe,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run',
    '--no-default-browser-check','--disable-extensions','--disable-background-mode','--disable-background-networking','--disable-sync',
    '--hide-scrollbars','--mute-audio','--force-device-scale-factor=1','--window-size=1280,800',
    '--ignore-gpu-blocklist','--enable-unsafe-swiftshader',...args,'about:blank'],{stdio:['ignore','ignore','pipe'],windowsHide:true})
  let stderr=''
  proc.stderr.on('data',d=>{stderr=(stderr+d).slice(-4000)})
  let cdp,failure,closing,pid,endpoint
  proc.on('error',error=>{failure=error})
  const portFile=path.join(dir,'DevToolsActivePort')
  const send=(...args)=>cdp.send(...args)
  try{
    for(let i=0;i<200&&!failure&&!existsSync(portFile);i++)await sleep(50)
    if(failure)throw failure
    if(!existsSync(portFile))throw Error('Browser did not start: '+stderr)
    let lines=[]
    for(let i=0;i<40&&lines.length<2;i++){
      lines=(await readFile(portFile,'utf8')).trim().split(/\r?\n/)
      if(lines.length<2)await sleep(50)
    }
    if(lines.length<2)throw Error('Missing DevTools endpoint')
    endpoint='ws://127.0.0.1:'+lines[0]+lines[1]
    cdp=await connect(endpoint)
    pid=await browserPid(cdp)
    const version=await send('Browser.getVersion')
    return {page:(options?)=>openPage(cdp,options),close,version,executable:exe}
  }catch(error){
    await close()
    throw error
  }
  function close(){return closing??=stop()}
  async function stop(){
    if(!await closeBrowser({child:proc,cdp,pid,endpoint},console.error))return
    await removePrivateProfile(dir,console.error)
  }
}

export async function openPage(cdp,{init=probe}={}){
  const send=(...args)=>cdp.send(...args)
  const {targetId}=await send('Target.createTarget',{url:'about:blank'})
  let off,closing
  function close(){
    off?.()
    return closing??=send('Target.closeTarget',{targetId})
  }
  try{
    const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
    const call=(method,params?)=>send(method,params,sessionId,
      method==='Runtime.evaluate'&&params?.timeout?params.timeout+5000:undefined)
    const errors=[]
    off=cdp.on(msg=>{
      if(msg.sessionId!==sessionId)return
      if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails?.exception?.description||msg.params.exceptionDetails?.text)
      if(msg.method==='Runtime.consoleAPICalled'&&msg.params.type==='error')errors.push(msg.params.args.map(a=>a.value??a.description).join(' '))
    })
    await call('Page.enable');await call('Runtime.enable');await call('Performance.enable')
    if(init)await call('Page.addScriptToEvaluateOnNewDocument',{source:init})
    return {
      call,errors,targetId,
      async goto(url){
        const controller=new AbortController()
        try{
          const loaded=cdp.waitFor('Page.loadEventFired',sessionId,{signal:controller.signal})
          const nav=call('Page.navigate',{url}).then(({errorText})=>{
            if(errorText)throw Error('Navigation failed: '+errorText)
          })
          await Promise.all([nav,loaded])
        }finally{controller.abort()}
      },
      async evaluate(expression,timeout=600000){
        const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,timeout})
        if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
        return r.result.value
      },
      close
    }
  }catch(error){
    await close().catch(()=>{})
    throw error
  }
}
