import {storageKey} from './campaign.js'

// The career itself stays in localStorage. Only the revision crosses the gate.
const name='eteru.starfield.career'
const timeout=2000
const publishDelay=12
let tail

// Permission errors can come from the property getter itself.
function available(read){
  try{return read()}catch{return null}
}

// An API can fail before the grant, or report a later abort after a write.
// Only the first outcome may run the mutation or choose a fallback.
function acquire(request,change,fallback){
  return new Promise((resolve,reject)=>{
    const controller=new AbortController()
    let active=true
    function finish(granted){
      if(!active)return
      active=false
      clearTimeout(timer)
      if(!granted)controller.abort()
      try{resolve(granted?change():fallback())}catch(error){reject(error)}
    }
    const denied=()=>finish(false)
    const timer=setTimeout(denied,timeout)
    try{request(()=>finish(true),denied,controller.signal)}
    catch{denied()}
  })
}

function revision(){
  const value=available(()=>JSON.parse(localStorage.getItem(storageKey))?.revision)
  return Number.isSafeInteger(value)?value:0
}

// A renderer can still have the old localStorage value even after another
// tab has released a lock. Retry a lagging read in a fresh transaction once.
// A deliberate site reset or import of an older save must remain writable.
function transaction(factory,enter,denied,signal){
  let deferred=false
  function check(db){
    try{
      if(signal.aborted)return
      const tx=db.transaction('gate','readwrite')
      tx.onabort=denied
      const store=tx.objectStore('gate')
      const read=store.get('career')
      read.onerror=denied
      read.onsuccess=()=>{
        if(signal.aborted)return
        const before=revision()
        if(!deferred&&read.result>before){
          deferred=true
          setTimeout(open,publishDelay)
          return
        }
        enter()
        const after=revision()
        if(after!==before){
          try{store.put(after,'career')}catch{denied()}
        }
      }
    }catch{denied()}
    finally{db.close()}
  }
  function open(){
    if(signal.aborted)return
    try{
      const req=factory.open(name,1)
      req.onblocked=req.onerror=denied
      req.onupgradeneeded=()=>{
        try{req.result.createObjectStore('gate')}catch{denied()}
      }
      req.onsuccess=()=>check(req.result)
    }catch{denied()}
  }
  open()
}

// Preserve same-tab order even if one of two writes has to switch APIs.
// Without a browser backend the original synchronous contract still applies.
export function serializeCareer(change){
  const locks=available(()=>globalThis.window?.navigator?.locks)
  const db=available(()=>globalThis.window?.indexedDB)
  if(!tail&&!locks&&!db)return change()
  function secondary(){
    if(!locks)return change()
    return acquire((enter,denied,signal)=>{
      locks.request(name,{signal},()=>{
        enter()
        return new Promise(release=>setTimeout(release,publishDelay))
      }).catch(denied)
    },change,change)
  }
  const run=()=>db?acquire((...args)=>transaction(db,...args as [()=>void,()=>void,()=>void]),change,secondary):secondary()
  const job=tail?tail.then(run):run()
  const release=()=>{if(tail===done)tail=undefined}
  const done=job.then(release,release)
  tail=done
  return job
}
