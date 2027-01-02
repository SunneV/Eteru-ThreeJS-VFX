const loopbackHosts=new Set(['127.0.0.1','localhost','[::1]'])
export const LIVE_NS=['','_eteru_vfx','live'].join('/').replace('/_','/__')

function bytesToBase64Url(bytes){
  let bin=''
  for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i])
  const b64=typeof btoa==='function'?btoa(bin):Buffer.from(bytes).toString('base64')
  return b64.replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}

function base64UrlToBytes(str){
  const pad=str.length%4===0?'':'===='.slice(str.length%4)
  const b64=(str+pad).replaceAll('-','+').replaceAll('_','/')
  if(typeof atob==='function'){
    const bin=atob(b64)
    const out=new Uint8Array(bin.length)
    for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i)
    return out
  }
  return new Uint8Array(Buffer.from(b64,'base64'))
}

export function encodeDocHash(doc){
  const json=JSON.stringify(doc)
  const bytes=new TextEncoder().encode(json)
  return '#doc='+bytesToBase64Url(bytes)
}

export function decodeDocHash(hash){
  if(!hash||typeof hash!=='string')return null
  const clean=hash.startsWith('#')?hash.slice(1):hash
  const match=clean.match(/(?:^|&)(?:doc|import)=([^&]+)/)
  if(!match)return null
  const raw=match[1]
  try{
    if(raw.startsWith('%7B')||raw.startsWith('{')){
      return JSON.parse(decodeURIComponent(raw))
    }
    const bytes=base64UrlToBytes(decodeURIComponent(raw))
    return JSON.parse(new TextDecoder().decode(bytes))
  }catch{
    return null
  }
}

export function parseLiveEvent(rawData,eventType='live'){
  let payload:Record<string,unknown>={}
  if(typeof rawData==='string'){
    const trimmed=rawData.trim()
    if(!trimmed)return {state:eventType==='hello'?'idle':eventType,updatedAt:0}
    try{payload=JSON.parse(trimmed)}
    catch{payload={label:trimmed}}
  }else if(rawData&&typeof rawData==='object'){
    payload={...rawData}
  }
  let state=payload.state
  if(!state){
    if(eventType==='cooking'||eventType==='ready'||eventType==='error')state=eventType
    else if(eventType==='hello')state='idle'
    else state='idle'
  }
  return {
    state,
    history:Array.isArray(payload.history)?payload.history:null,
    id:payload.id,
    tool:payload.tool||'',
    label:payload.label||payload.message||payload.name||'',
    name:payload.name||'',
    ref:payload.ref||'',
    level:payload.level||'',
    doc:payload.doc||null,
    updatedAt:Number(payload.updatedAt||0),
    message:payload.message||payload.label||''
  }
}

export function localLiveHost(location,document){
  return /^https?:$/.test(location?.protocol)&&loopbackHosts.has(location.hostname)
    &&!!document?.querySelector('meta[name="eteru-live"][content="local"]')
}

export async function liveClientConfig(){
  if(!localLiveHost(globalThis.location,globalThis.document))return null
  const response=await fetch(LIVE_NS+'/config',{cache:'no-store',mode:'same-origin',redirect:'error',headers:{'X-Eteru-Studio':'setup'}})
  if(!response.ok)throw Error('Local setup unavailable')
  return response.json()
}

export function resolveLiveEndpoints(search=''){
  const params=new URLSearchParams(search)
  const relay=params.get('relay')?.trim()||''
  const autoConnect=params.get('live')==='1'||Boolean(relay)
  if(relay){
    let url
    try{url=new URL(relay)}catch{return resolveLiveEndpoints()}
    if(!loopbackHosts.has(url.hostname)||!/^https?:$/.test(url.protocol)||url.username||url.password)
      return resolveLiveEndpoints()
    const base=relay.replace(/\/+$/,'')
    return {
      sseUrl:base,
      latestUrl:base.endsWith('/latest')?base:base+'/latest',
      autoConnect,
      relay
    }
  }
  return {
    sseUrl:LIVE_NS,
    latestUrl:LIVE_NS+'/latest',
    autoConnect,
    relay:''
  }
}
