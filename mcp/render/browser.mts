import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdir,mkdtemp,readFile,realpath} from 'node:fs/promises'
import {createServer} from 'node:http'
import path from 'node:path'
import {connect} from './cdp.mjs'
import {browserPid,closeBrowser,removePrivateProfile,terminateBrowser} from './browserProcess.mjs'

// Frame renderer for Node: one headless Edge or Chrome per session, a
// read-only static server on 127.0.0.1 and the page in this folder.
const candidates=[
  process.env.VFX_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/microsoft-edge','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
]
export const findBrowser=()=>candidates.find(file=>file&&existsSync(file))
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8',
  '.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}
const served=['src/','vendor/','mcp/render/']
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))

function staticServer(root){
  const server=createServer(async (req,res)=>{
    res.setHeader('Cache-Control','no-store')
    if(req.method!=='GET')return res.writeHead(405).end()
    try{
      const name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).slice(1)
      if((name!=='ids.lock.json'&&!served.some(prefix=>name.startsWith(prefix)))||name.includes('\\')||name.includes('\0')||name.split('/').some(s=>s===''||s.startsWith('.')))
        return res.writeHead(404).end()
      const file=await realpath(path.join(root,name))
      if(path.relative(root,file).startsWith('..'))return res.writeHead(404).end()
      const data=await readFile(file)
      res.writeHead(200,{'Content-Type':mime[path.extname(name)]||'application/octet-stream'}).end(data)
    }catch{res.writeHead(404).end()}
  })
  return new Promise<typeof server>((resolve,reject)=>{
    server.on('error',reject)
    server.listen(0,'127.0.0.1',()=>resolve(server))
  })
}

// A busy computer needs longer to start a browser; one that fails is noticed at once.
async function devtoolsPort(dir,child,session,timeout=90000){
  const file=path.join(dir,'DevToolsActivePort'),end=Date.now()+timeout
  while(Date.now()<end){
    if(session.launchError)throw session.launchError
    // Edge on Windows may hand over to a relaunched process and exit with 0.
    if(child.signalCode||child.exitCode)throw Error('The browser exited: '+(child.signalCode||child.exitCode))
    const text=await readFile(file,'utf8').catch(()=>'')
    const [port,wsPath]=text.split(/\r?\n/)
    if(port&&wsPath)return 'ws://127.0.0.1:'+port+wsPath
    await sleep(100)
  }
  throw Error('The headless browser did not open DevTools in time')
}

// Preserve a plain Uint8Array in the public frame, including on Node versions
// without direct base64 decoding. The compatibility view shares the bytes.
export function decodeFrame(text,width,height){
  let data
  const bytesType=Uint8Array as typeof Uint8Array & {fromBase64?:(s:string)=>Uint8Array}
  if(bytesType.fromBase64)data=bytesType.fromBase64(text)
  else{
    const bytes=Buffer.from(text,'base64')
    data=new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  }
  if(data.length!==4*width*height)throw Error('Incomplete RGBA frame from the render page')
  return {width,height,data}
}

export function createRenderer({root,profiles,log=()=>{}}:{root:string,profiles:string,log?:(message:string)=>void}){
  let current
  async function start(){
    const browser=findBrowser()
    if(!browser)throw Object.assign(Error('No Edge or Chrome found. Set VFX_BROWSER to a Chromium executable.'),{code:'needs_browser'})
    const rootReal=await realpath(root)
    await mkdir(profiles,{recursive:true})
    const dir=await mkdtemp(path.resolve(profiles,'vfx-'+process.pid+'-'))
    const s:{
      dir:string
      errors:string[]
      server?:Awaited<ReturnType<typeof staticServer>>
      child?:ReturnType<typeof spawn>
      launchError?:Error
      endpoint?:string
      cdp?:Awaited<ReturnType<typeof connect>>
      pid?:number
      page?:(method:string,params?:object,limit?:number)=>Promise<Record<string,unknown>>
    }={dir,errors:[]}
    try{
      s.server=await staticServer(rootReal)
      s.child=spawn(browser,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run',
        '--no-default-browser-check','--disable-extensions','--disable-background-mode','--disable-background-networking','--disable-sync',
        '--disable-component-update','--mute-audio','--hide-scrollbars','--enable-unsafe-swiftshader','about:blank'],
      {stdio:'ignore',windowsHide:true})
      current=s
      s.child.once('error',error=>{s.launchError=error})
      s.endpoint=await devtoolsPort(dir,s.child,s)
      s.cdp=await connect(s.endpoint)
      s.pid=await browserPid(s.cdp)
      const {targetId}=await s.cdp.send('Target.createTarget',{url:'about:blank'})
      const {sessionId}=await s.cdp.send('Target.attachToTarget',{targetId,flatten:true})
      s.page=(method,params,limit)=>s.cdp.send(method,params,sessionId,limit)
      s.cdp.on(message=>{
        if(message.sessionId!==sessionId||s.errors.length>=32)return
        if(message.method==='Runtime.exceptionThrown')s.errors.push(message.params.exceptionDetails?.exception?.description??message.params.exceptionDetails?.text)
        if(message.method==='Runtime.consoleAPICalled'&&message.params.type==='error')s.errors.push(message.params.args.map(a=>a.value??a.description).join(' '))
      })
      await s.page('Runtime.enable')
      const address=s.server.address()
      if(!address||typeof address==='string')throw Error('Missing local renderer address')
      const {errorText}=await s.page('Page.navigate',{url:'http://127.0.0.1:'+address.port+'/mcp/render/page.html'})
      if(errorText)throw Error('Render page navigation failed: '+errorText)
      await waitForPage(s)
      log('headless renderer ready · '+path.basename(browser))
      return s
    }catch(error){await stop(s);throw error}
  }
  async function waitForPage(s){
    const deadline=setTimeout(()=>s.cdp.close(),60000)
    try{
      while(!s.cdp.closed){
        if(s.errors.length)throw Error('Render page failed to load: '+s.errors.join(' | '))
        // Navigation can discard a context between Page.navigate and evaluate.
        try{if(await evaluate(s,'window.__vfx?.ready===true')&&!s.errors.length)return}
        catch(error){if(!/context.*destroyed|cannot find context/i.test(error.message))throw error}
        await sleep(100)
      }
      throw Error('Render page closed or timed out')
    }finally{clearTimeout(deadline)}
  }
  async function evaluate(s,expression,limit?){
    const {result,exceptionDetails}=await s.page('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},limit)
    if(exceptionDetails)throw Error(exceptionDetails.exception?.description??exceptionDetails.text)
    return result.value
  }
  async function stop(s){
    if(!s)return
    const closed=await closeBrowser(s,log)
    if(current===s)current=null
    s.server?.close()
    s.server?.closeAllConnections()
    if(closed)await removePrivateProfile(s.dir,log)
  }
  // request: {doc?, settings, times, width, height, transparent} -> RGBA frames.
  // matte and window serve the flipbooks of Roblox, whose frames know their view.
  async function draw(s,{doc=null,settings,times,width,height,transparent,actor='off',distance,weapon,scenario,matte,window,shutter,writeJpeg,geometry}){
    try{
      if(geometry){
        const args=JSON.stringify([settings,doc,geometry])
        const spec=await evaluate(s,'__vfx.geometry(...'+args+')',600000)
        const frames:Buffer[]=[]
        while(frames.length<spec.frames){
          const chunk=await evaluate(s,'__vfx.geometryChunk('+frames.length+')')
          if(!chunk.length)throw Error('Missing geometry frames')
          for(const data of chunk)frames.push(Buffer.from(data,'base64'))
        }
        if(s.errors.length)throw Error('Geometry capture failed: '+s.errors[0])
        return {frames,spec}
      }
      if(shutter&&(transparent||matte||window||!writeJpeg))throw Error('Shutter requires full-frame opaque video')
      const args=[settings,width,height,!!transparent,doc,actor,{distance,weapon,scenario,matte,window,shutter}]
      await evaluate(s,'__vfx.begin(...'+JSON.stringify(args)+')')
      const frames:ReturnType<typeof decodeFrame>[] & {view?:unknown}=[]
      for(const t of times){
        const encoded=await evaluate(s,'__vfx.frame('+Number(t)+','+!!writeJpeg+')')
        if(writeJpeg)await writeJpeg(Buffer.from(encoded,'base64'))
        else frames.push(decodeFrame(encoded,width,height))
      }
      if(s.errors.length)throw Error((writeJpeg?'Video':'Frame')+' rendering failed: '+s.errors[0])
      if(matte)frames.view=await evaluate(s,'__vfx.view()')
      return frames
    }finally{await evaluate(s,'__vfx.end()').catch(()=>s.cdp.close())}
  }
  // Runs the editor's makePort() in the page (tests compare it with the facade).
  async function appPort(s,settings,options){
    return Buffer.from(await evaluate(s,'__vfx.appPort('+JSON.stringify(settings)+','+JSON.stringify(options)+')'),'base64')
  }
  async function profile(s,{doc,settings,width,height,times,repeats,heatmap,compare=false,playbackFps}){
    const call=(name,...args)=>evaluate(s,'__vfx.'+name+'(...'+JSON.stringify(args)+')')
    try{
      await call('begin',settings,width,height,false,doc)
      await call('startProfile',compare)
      // Separate CDP calls keep long runs within each message's timeout.
      for(const t of times)await call('profileFrame',t,'warm')
      for(let i=0;i<repeats;i++)for(const t of times){
        if(playbackFps)await call('profileFrame',Math.max(0,t-1/playbackFps),'warm')
        await call('profileFrame',t,'measure')
      }
      for(const t of times)await call('profileFrame',t,'coverage')
      const report=await call('report',heatmap)
      if(s.errors.length)throw Error('WebGL profile failed: '+s.errors.join(' | ').slice(0,1800))
      return report
    }finally{await call('end').catch(()=>s.cdp.close())}
  }
  // Console errors come back with the numbers: a broken effect is a finding.
  // The time runs from the first line drawn, not from the start of the browser.
  async function look(s,{limit=150000,...request}){
    const result=await evaluate(s,'__vfx.look('+JSON.stringify(request)+')',limit).catch(error=>{
      throw /timed out/.test(error.message)?Object.assign(Error('No answer in '+limit/1000+' s'),{hang:true}):error
    })
    return {...result,sheet:result.sheet&&Buffer.from(result.sheet,'base64'),errors:s.errors.slice(0,4)}
  }
  const queue=renderQueue(start,stop)
  return {
    shader:request=>queue.run(s=>evaluate(s,'__vfx.shader('+JSON.stringify(request)+')')),
    profile:request=>queue.run(profile,request),
    look:request=>queue.run(look,request),
    appPort:(settings,options)=>queue.run(appPort,settings,options),
    render:request=>queue.run(draw,request),
    get started(){return queue.started},
    close:queue.close,
    // Synchronous last resort on process exit.
    kill(){
      if(!current)return
      terminateBrowser(current,log)
    }
  }
}

// Keep the next job off a failed or partially initialized page. Never replay
// an export automatically, as its writer may have received some frames.
export function renderQueue(start,stop,limit=32){
  let tail=Promise.resolve(),session=null,pending=0,closing
  async function retire(){
    const old=session
    session=null
    if(old)await stop(old)
  }
  async function render(job,args){
    if(session?.cdp.closed)await retire()
    session??=await start()
    session.errors.length=0
    try{return await job(session,...args)}
    catch(error){await retire();throw error}
  }
  return {
    get started(){return !!session},
    run(job,...args){
      if(closing||pending>=limit)return Promise.reject(Error(closing?'Renderer closing':'Render queue full'))
      pending++
      const result=tail.then(()=>render(job,args)).finally(()=>{pending--})
      tail=result.catch(()=>{}) // Each caller receives its own rejection.
      return result
    },
    close(){
      closing??=tail.then(retire).finally(()=>{closing=null})
      return closing
    }
  }
}
