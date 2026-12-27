import {dashboard} from './dashboard.js'
import {shipByKey} from './roster.js'

const storage='eteru.fleet-review'
function settings(){
  try{
    const value=history.state?.fleetDraft??JSON.parse(localStorage.getItem(storage))
    return value&&typeof value==='object'&&!Array.isArray(value)?value:{}
  }catch{return {}}
}
async function status(){
  const response=await fetch('/state',{cache:'no-store',signal:AbortSignal.timeout(8000)})
  if(!response.ok)throw Error('Missing fleet review history')
  return response.json()
}

// Never update the version attached to a ballot while the old scene is on
// screen. Recheck on tab focus and while visible, with at most one request.
function revisions(versions,latest,restore){
  const notice=document.getElementById('fleet-changes')
  const refresh=notice.querySelector('button'),hint=notice.querySelector('span')
  let timer,checking=false
  function stale(key){return versions[key]!==latest[key]}
  function changed(){
    clearTimeout(timer)
    notice.hidden=false
  }
  async function check(){
    clearTimeout(timer)
    if(document.hidden||checking||!notice.hidden)return
    checking=true
    try{
      latest=(await status()).versions
      if(Object.keys(versions).some(stale))changed()
    }catch{ /* A rolling restart is often shorter than one poll. */ }
    finally{
      checking=false
      if(!document.hidden&&notice.hidden)timer=setTimeout(check,10000)
    }
  }
  refresh.onclick=async()=>{
    refresh.disabled=true
    try{
      await status()
      // The private state belongs to this tab, including any text entered
      // while checking connectivity. No vote travels through this handoff.
      history.replaceState({fleetDraft:restore()},'')
      location.reload()
    }catch{
      hint.textContent='Nie udało się odświeżyć. Twoje szkice są nadal w tej karcie.'
      refresh.disabled=false
    }
  }
  document.addEventListener('visibilitychange',check)
  window.addEventListener('focus',check)
  window.addEventListener('pagehide',()=>clearTimeout(timer))
  window.addEventListener('pageshow',event=>{if(event.persisted)check()})
  if(Object.keys(versions).some(stale))changed()
  else timer=setTimeout(check,10000)
  return {stale,changed}
}

async function start(){
  const {shipReviews,versions:latest}=await status()
  const versions=JSON.parse(document.querySelector('[data-versions]').textContent)
  let current=settings()
  const hash=location.hash.slice(1)
  if(shipByKey.has(hash))current.key=hash
  const revision=revisions(versions,latest,()=>current)
  // Votes for a newer hull must not appear over the older geometry.
  for(const key of Object.keys(shipReviews))if(revision.stale(key))delete shipReviews[key]
  function save({privateContent}){
    current=privateContent
    if(location.hash!=='#'+current.key)history.replaceState(null,'','#'+current.key)
    try{
      localStorage.setItem(storage,JSON.stringify(current))
      if(history.state?.fleetDraft)history.replaceState(null,'')
    }catch{ /* An explicit refresh can still use this tab's history. */ }
  }
  dashboard({
    initial:{modelContent:{shipReviews},privateContent:current},save,
    shareLabel:'Kopiuj oceny',
    async record(entry){
      const changed=()=>Object.assign(Error('New fleet revision'),{stale:true})
      if(revision.stale(entry.key))throw changed()
      const res=await fetch('/note',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...entry,version:versions[entry.key]})})
      if(res.status===409){
        revision.changed()
        throw changed()
      }
      if(!res.ok)throw Error('Vote rejected '+res.status)
    },
    page:key=>history.replaceState(history.state,'','#'+(key==='ships'?current.key||'caldera':key)),
    progress:async()=>{
      const response=await fetch('/progress',{cache:'no-store'})
      if(!response.ok)throw Error('Missing progress')
      return response.json()
    },
    listen(_,select){window.addEventListener('hashchange',()=>select(location.hash.slice(1)))}
  })
}
start().catch(error=>{
  document.querySelector('#eteru-fleet-review [data-ui=message]').textContent='Nie wczytano ocen. Odśwież stronę.'
  console.error(error)
})
