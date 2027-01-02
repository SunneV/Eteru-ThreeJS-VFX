// Version 1 rows stay in place as the first revision. Moving only the previous
// head on a real edit avoids a second full copy during the database upgrade.
const stores=['projects','projectVersions','projectSnapshots']
const range=id=>IDBKeyRange.bound([id,1],[id,Number.MAX_SAFE_INTEGER])
const head=row=>row&&{versionId:1,...row}
let opening

function database(){
  if(opening)return opening
  const pending=new Promise((resolve,reject)=>{
    const req=indexedDB.open('eteru-creative-projects',2)
    let blocked=false
    req.onupgradeneeded=()=>{
      const db=req.result
      if(!db.objectStoreNames.contains('projects'))db.createObjectStore('projects',{keyPath:'id'})
      for(const name of stores.slice(1)){
        if(!db.objectStoreNames.contains(name))db.createObjectStore(name)
      }
    }
    req.onerror=()=>reject(req.error)
    req.onblocked=()=>{
      blocked=true
      reject(Object.assign(new Error('Close older editor tabs, then retry My FX.'),{code:'MY_FX_BLOCKED'}))
    }
    req.onsuccess=()=>{
      const db=req.result
      if(blocked){db.close();return}
      db.onversionchange=db.onclose=()=>{
        if(opening===pending)opening=null
        db.close()
      }
      resolve(db)
    }
  })
  opening=pending
  pending.catch(()=>{if(opening===pending)opening=null})
  return pending
}

// Schedule dependent requests from the same IndexedDB request callback.
// A failed archive, e.g. on quota exhaustion, must also abort the new head.
async function transaction<T=unknown>(names,mode,body):Promise<T>{
  const db=await database()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(names,mode)
    let result,error
    tx.oncomplete=()=>resolve(result)
    tx.onabort=()=>reject(error??tx.error??new Error('My FX transaction aborted.'))
    function safely(run){
      try{run()}catch(err){error=err;tx.abort()}
    }
    const done=value=>{result=value}
    const read=(req,then=done)=>{req.onsuccess=()=>safely(()=>then(req.result))}
    safely(()=>body({projects:tx.objectStore('projects'),store:name=>tx.objectStore(name),read,done}))
  })
}

interface ProjectRow {
  id:string
  versionId:number
  updated:number
  doc:import('../core/editorPorts.js').Project
  restoredFrom?:number
}
export const readProject=id=>transaction<ProjectRow>(['projects'],'readonly',({projects,read,done})=>
  read(projects.get(id),row=>done(head(row))))
export const listProjects=()=>transaction<ProjectRow[]>(['projects'],'readonly',({projects,read,done})=>
  read(projects.getAll(),rows=>done(rows.map(head).sort((a,b)=>b.updated-a.updated))))

function metadata({versionId,updated,doc,restoredFrom}){
  return {versionId,updated,name:doc.name||'Untitled',duration:doc.duration,tracks:doc.layers?.length??0,
    ...(restoredFrom?{restoredFrom}:{})}
}

export function projectVersions(id){
  return transaction(['projects','projectVersions'],'readonly',({projects,store,read,done})=>{
    read(projects.get(id),row=>{
      if(!row){done([]);return}
      read(store('projectVersions').getAll(range(id)),prior=>
        done([{...metadata(head(row)),current:true},...prior.reverse().map(v=>({...v,current:false}))]))
    })
  })
}

const versionNumber=value=>typeof value==='string'&&/^\d+$/.test(value)?Number(value):value
export function projectVersion(id,versionId){
  const n=versionNumber(versionId)
  return transaction(['projects','projectSnapshots'],'readonly',({projects,store,read,done})=>{
    if(!Number.isSafeInteger(n)||n<1)return
    read(projects.get(id),row=>{
      if(!row)return
      if(head(row).versionId===n)done(row.doc)
      else read(store('projectSnapshots').get([id,n]))
    })
  })
}

export function writeProject(id,change){
  return transaction(stores,'readwrite',({projects,store,read,done})=>{
    const snapshots=store('projectSnapshots')
    read(projects.get(id),row=>{
      const prior=head(row)
      function append(doc,restoredFrom?){
        if(!doc)return
        if(prior&&!restoredFrom&&JSON.stringify(doc)===JSON.stringify(prior.doc)){done(prior);return}
        if(prior){
          const key=[id,prior.versionId]
          snapshots.add(prior.doc,key)
          store('projectVersions').add(metadata(prior),key)
        }
        const baseNext={id,versionId:(prior?.versionId??0)+1,doc,updated:Date.now()}
        const next:typeof baseNext & {restoredFrom?:string}=baseNext
        if(restoredFrom)next.restoredFrom=restoredFrom
        projects.put(next)
        done(next)
      }
      if(change.doc){append(change.doc);return}
      if(!prior)return
      if(change.name!=null){append({...prior.doc,name:change.name});return}
      const n=versionNumber(change.restore)
      if(n===prior.versionId){done(prior);return}
      if(Number.isSafeInteger(n)&&n>0&&n<prior.versionId){
        read(snapshots.get([id,n]),doc=>append(doc,n))
      }
    })
  })
}

export function deleteProject(id){
  return transaction(stores,'readwrite',({projects,store})=>{
    projects.delete(id)
    store('projectVersions').delete(range(id))
    store('projectSnapshots').delete(range(id))
  })
}
