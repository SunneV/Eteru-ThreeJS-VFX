import {t} from '../i18n/runtime.js'

export async function readProject(projects,{action,id,query,version,offset=0,limit=25}:{action:string,id?:string,query?:string,version?:number,offset?:number,limit?:number}){
  if(action==='get'){
    const doc=version?await projects.version(id,version):(await projects.read(id))?.doc
    if(!doc)throw Error('Project or version not found')
    return {ref:'myfx:'+id+(version?':'+version:''),doc}
  }
  let items
  if(action==='versions'){
    items=(await projects.versions(id)).map(v=>({...v,ref:'myfx:'+id+':'+v.versionId}))
  }else if(action==='list'){
    const q=String(query??'').trim().toLowerCase()
    items=(await projects.list()).filter(p=>!q||p.doc.name?.toLowerCase().includes(q))
      .map(({id,updated,doc,versionId})=>({id,ref:'myfx:'+id,name:doc.name,updated,versionId,
        duration:doc.duration,tracks:doc.layers?.length??0}))
  }else throw Error('Unsupported My FX request')
  return {total:items.length,items:items.slice(offset,offset+limit),next:offset+limit<items.length?offset+limit:null}
}

export function libraryShare(endpoint,projects,changed,notify){
  let client='',timer
  const post=async data=>{
    const response=await fetch(endpoint,{method:'POST',mode:'same-origin',redirect:'error',keepalive:!!data.stop,
      headers:{'X-Eteru-Studio':'library','Content-Type':'application/json'},body:JSON.stringify(data)})
    if(!response.ok)throw Error(await response.text()||t('live.libraryUnavailable'))
    return response.json()
  }
  function stop(){
    if(!client)return
    clearTimeout(timer)
    const previous=client
    client=''
    post({client:previous,stop:true}).catch(()=>{})
    changed()
  }
  async function tick(id,reply?){
    try{
      const {request}=await post({client:id,reply})
      if(id!==client)return post({client:id,stop:true}).catch(()=>{})
      if(request){
        const baseResult={ticket:request.ticket}
        const result:typeof baseResult & {data?:Record<string,unknown>,error?:unknown}=baseResult
        try{result.data=await readProject(projects,request)}catch(error){result.error=error.message}
        if(id===client)return tick(id,result)
      }else timer=setTimeout(()=>tick(id),650)
    }catch(error){
      if(client===id){stop();notify?.(error.message)}
    }
  }
  function start(){
    if(client||!endpoint||!projects)return
    client=crypto.randomUUID()
    tick(client)
    changed()
  }
  window.addEventListener('pagehide',stop)
  function dispose(){
    window.removeEventListener('pagehide',stop)
    stop()
  }
  return {start,stop,dispose,get active(){return !!client}}
}
