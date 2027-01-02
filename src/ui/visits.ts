import {t} from '../i18n/runtime.js'
// Every entry point counts toward one project path. Date-filtered counters
// are cached separately by GoatCounter, even when the totals should agree.
const account='https://sunnev.goatcounter.com'
const path='/Eteru-ThreeJS-VFX'
export const counterURL=account+'/counter/'+encodeURIComponent(path)+'.json'
const refreshMs=10000
const request={credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'} as const

function referringHost(referrer){
  if(referrer){
    try{
      const url=new URL(referrer)
      if(url.protocol==='https:'||url.protocol==='http:')return url.hostname
    }catch{ /* Ignore malformed referrers. */ }
  }
  return ''
}

// Never send a project URL, raw query, fragment or private referring host.
// A known referring site takes priority over a tag copied from another site.
function visitURL(site,referrer){
  const domain=referringHost(referrer)
  const fromX=/(^|\.)(x\.com|twitter\.com|t\.co)$/.test(domain)
  const fromGitHub=/(^|\.)github\.com$/.test(domain)
  const params=new URLSearchParams(site.search)
  const tag=(params.get('utm_source')||params.get('src')||'').toLowerCase()
  const source=fromX?'x':fromGitHub?'github':tag==='x'||tag==='twitter'?'x':
    tag==='github'?'github':domain?'other':'direct-or-unknown'
  const query=new URLSearchParams({p:path,q:'utm_campaign=studio&utm_source='+source})
  if(fromX||fromGitHub)query.set('r',fromX?'https://x.com/':'https://github.com/')
  return account+'/count?'+query
}

async function readCount(host,signal){
  try{
    const response=await host.fetch(counterURL,{...request,signal})
    if(!response.ok)return null
    const {count}=await response.json()
    const value=String(count)
    return /^\d[\d,.\s]{0,28}$/.test(value)?value:null
  }catch{return null}
}

function counterView(host,allowed){
  const {document}=host
  const now=()=>host.performance?.now()??0
  let element,pending,timer,delay=refreshMs

  function pause(){
    if(timer!=null)host.clearTimeout(timer)
    timer=null
    pending?.control.abort()
    pending=null
  }

  function stop(){
    if(!element)return
    pause()
    document?.removeEventListener('visibilitychange',refresh)
    element=null
  }

  function show(count){
    if(count===null){
      delay=Math.min(delay*2,300000)
      if(!element.hidden)element.title=t('navigation.lastKnownTotalWaitingForGoatCounter')
      return
    }
    const label=element.querySelector('strong')
    if(label.textContent!==count)label.textContent=count
    element.title=t('navigation.studioVisitsCheckedEvery10SecondsWhile')
    element.hidden=false
    delay=refreshMs
  }

  function refresh(){
    if(!element||element.isConnected===false)return stop()
    if(document?.hidden)return pause()
    if(pending)return pending.promise
    if(timer!=null)host.clearTimeout(timer)
    const control=new AbortController(),start=now()
    const job:{control:AbortController,promise?:Promise<unknown>}=pending={control}
    timer=host.setTimeout?.(()=>control.abort(),refreshMs)
    // A fetch wrapper can ignore abort or finish decoding a stale response.
    // Settle the read at the deadline even when its transport never settles.
    const reading=new Promise(resolve=>{
      control.signal.addEventListener('abort',()=>resolve(null),{once:true})
      readCount(host,control.signal).then(resolve)
    })
    job.promise=reading.then(count=>{
      if(job!==pending)return
      pending=null
      if(timer!=null)host.clearTimeout(timer)
      if(element.isConnected===false)return stop()
      show(count)
      timer=host.setTimeout?.(refresh,Math.max(0,delay-(now()-start)))
    })
    return job.promise
  }

  function display(target){
    if(!allowed||!target)return
    if(target!==element){
      stop()
      element=target
      delay=refreshMs
      document?.addEventListener('visibilitychange',refresh)
    }
    return refresh()
  }
  function localize(){
    if(!element||element.hidden)return
    element.title=delay>refreshMs?t('navigation.lastKnownTotalWaitingForGoatCounter'):t('navigation.studioVisitsCheckedEvery10SecondsWhile')
  }
  return {display,stop,localize}
}

interface VisitHost {
  location?:Pick<Location,'origin'|'pathname'|'search'|'hash'>
  navigator?:{doNotTrack?:string,globalPrivacyControl?:boolean}
  document?:{referrer?:string}
  fetch(url:string|URL,options?:RequestInit):unknown
  performance?:{now():number}
  setTimeout?:(callback:()=>void,delay:number)=>number|NodeJS.Timeout
  clearTimeout?:(id:number|NodeJS.Timeout)=>void
}
export function studioVisits(host:VisitHost=globalThis){
  const {location:site,navigator:preferences,document}=host
  const allowed=site?.origin==='https://sunnev.github.io'&&
    [path,path+'/',path+'/index.html'].includes(site.pathname)&&
    preferences?.doNotTrack!=='1'&&!preferences?.globalPrivacyControl
  // Capture the source before the editor rewrites the landing URL.
  const hit=allowed&&visitURL(site,document?.referrer)
  let recorded=false
  async function record(){
    if(!hit||recorded)return
    recorded=true
    try{
      await host.fetch(hit,{...request,mode:'cors',keepalive:true})
    }catch{ /* Analytics blockers must not interrupt the editor. */ }
  }
  return {record,...counterView(host,allowed)}
}
