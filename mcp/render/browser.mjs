import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdir,readFile,realpath,rm} from 'node:fs/promises'
import {createServer} from 'node:http'
import path from 'node:path'
import {randomBytes} from 'node:crypto'
import {connect} from './cdp.mjs'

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
const alive=pid=>{try{process.kill(pid,0);return true}catch{return false}}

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
  return new Promise((resolve,reject)=>{
    server.on('error',reject)
    server.listen(0,'127.0.0.1',()=>resolve(server))
  })
}

async function devtoolsPort(dir,child,timeout=30000){
  const file=path.join(dir,'DevToolsActivePort'),end=Date.now()+timeout
  while(Date.now()<end){
    // Edge on Windows may hand over to a relaunched process and exit with 0.
    if(child.exitCode)throw Error('The browser exited with code '+child.exitCode)
    const text=await readFile(file,'utf8').catch(()=>'')
    const [port,wsPath]=text.split(/\r?\n/)
    if(port&&wsPath)return 'ws://127.0.0.1:'+port+wsPath
    await sleep(100)
  }
  throw Error('The headless browser did not open DevTools in time')
}

export function createRenderer({root,profiles,log=()=>{}}){
  let session,current,queue=Promise.resolve()
  async function start(){
    const browser=findBrowser()
    if(!browser)throw Object.assign(Error('No Edge or Chrome found. Set VFX_BROWSER to a Chromium executable.'),{code:'needs_browser'})
    const rootReal=await realpath(root)
    const dir=path.join(profiles,'vfx-'+process.pid+'-'+randomBytes(4).toString('hex'))
    await mkdir(dir,{recursive:true})
    const server=await staticServer(rootReal)
    const child=spawn(browser,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run',
      '--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-sync',
      '--disable-component-update','--mute-audio','--hide-scrollbars','--enable-unsafe-swiftshader','about:blank'],
    {stdio:['ignore','ignore','ignore'],windowsHide:true})
    const s={dir,server,child,errors:[]}
    try{
      s.cdp=await connect(await devtoolsPort(dir,child))
      const info=await s.cdp.send('SystemInfo.getProcessInfo').catch(()=>null)
      s.pid=info?.processInfo?.find(p=>p.type==='browser')?.id
      current=s
      const {targetId}=await s.cdp.send('Target.createTarget',{url:'about:blank'})
      const {sessionId}=await s.cdp.send('Target.attachToTarget',{targetId,flatten:true})
      s.page=(method,params)=>s.cdp.send(method,params,sessionId)
      s.cdp.on(message=>{
        if(message.sessionId!==sessionId)return
        if(message.method==='Runtime.exceptionThrown')s.errors.push(message.params.exceptionDetails?.exception?.description??message.params.exceptionDetails?.text)
        if(message.method==='Runtime.consoleAPICalled'&&message.params.type==='error')s.errors.push(message.params.args.map(a=>a.value??a.description).join(' '))
      })
      await s.page('Runtime.enable')
      await s.page('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/mcp/render/page.html'})
      const end=Date.now()+60000
      while(!(await evaluate(s,'window.__vfx?.ready===true').catch(()=>false))){
        if(Date.now()>end||s.errors.length)throw Error('Render page failed to load: '+(s.errors.join(' | ')||'timeout'))
        await sleep(100)
      }
      log('headless renderer ready · '+path.basename(browser))
      return s
    }catch(error){await stop(s);throw error}
  }
  async function evaluate(s,expression){
    const {result,exceptionDetails}=await s.page('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(exceptionDetails)throw Error(exceptionDetails.exception?.description??exceptionDetails.text)
    return result.value
  }
  async function stop(s){
    if(!s)return
    try{await s.cdp?.send('Browser.close')}catch{}
    s.cdp?.close()
    // Let Chromium flush its profile before terminating the launcher.
    // Killing it during shutdown may leave a utility process holding a lock.
    for(let i=0;i<60&&s.child.exitCode===null&&s.child.signalCode===null;i++)await sleep(75)
    if(s.child.exitCode===null&&s.child.signalCode===null)s.child.kill()
    if(s.pid&&alive(s.pid)){
      for(let i=0;i<20&&alive(s.pid);i++)await sleep(150)
      if(alive(s.pid))process.kill(s.pid)
    }
    if(current===s)current=null
    s.server.close()
    for(let i=0;i<10;i++){
      try{await rm(s.dir,{recursive:true,force:true});break}catch(error){
        if(i===9)log('Profile cleanup delayed: '+error.code)
        else await sleep(350)
      }
    }
  }
  // request: {doc?, settings, times, width, height, transparent} -> RGBA frames
  async function draw({doc=null,settings,times,width,height,transparent,actor='off',distance,weapon,scenario,writeJpeg}){
    session??=start()
    const s=await session.catch(error=>{session=null;throw error})
    s.errors.length=0
    await evaluate(s,'__vfx.begin('+JSON.stringify(settings)+','+width+','+height+','+!!transparent+','+JSON.stringify(doc)+','+JSON.stringify(actor)+','+JSON.stringify({distance,weapon,scenario})+')')
    try{
      const frames=[]
      for(const t of times){
        const data=Buffer.from(await evaluate(s,'__vfx.frame('+Number(t)+','+!!writeJpeg+')'),'base64')
        if(writeJpeg){await writeJpeg(data);continue}
        frames.push({width,height,data:new Uint8Array(data.buffer,data.byteOffset,data.byteLength)})
      }
      if(writeJpeg&&s.errors.length)throw Error('Video rendering failed: '+s.errors[0])
      return frames
    }finally{await evaluate(s,'__vfx.end()').catch(()=>{})}
  }
  // Runs the editor's makePort() in the page (tests compare it with the facade).
  async function appPort(settings,options){
    session??=start()
    const s=await session.catch(error=>{session=null;throw error})
    return Buffer.from(await evaluate(s,'__vfx.appPort('+JSON.stringify(settings)+','+JSON.stringify(options)+')'),'base64')
  }
  async function profile({doc,settings,width,height,times,repeats,heatmap,compare=false,playbackFps}){
    session??=start()
    const s=await session.catch(error=>{session=null;throw error})
    s.errors.length=0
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
    }finally{await call('end').catch(()=>{})}
  }
  return {
    shader(request){
      const run=queue.then(async()=>{
        session??=start()
        const s=await session.catch(error=>{session=null;throw error})
        s.errors.length=0
        return evaluate(s,'__vfx.shader('+JSON.stringify(request)+')')
      })
      queue=run.catch(()=>{})
      return run
    },
    profile(request){
      const run=queue.then(()=>profile(request))
      queue=run.catch(()=>{})
      return run
    },
    appPort(settings,options){
      const run=queue.then(()=>appPort(settings,options))
      queue=run.catch(()=>{})
      return run
    },
    render(request){
      const run=queue.then(()=>draw(request))
      queue=run.catch(()=>{})
      return run
    },
    get started(){return !!session},
    async close(){
      const s=await session?.catch(()=>null)
      session=null
      await stop(s)
    },
    // Synchronous last resort on process exit.
    kill(){
      if(!current)return
      try{current.child.kill()}catch{}
      if(current.pid&&alive(current.pid))try{process.kill(current.pid)}catch{}
    }
  }
}
