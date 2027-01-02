import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises'

const expired='My FX is private. Choose Live → Connect Live → Share My FX in the local editor.'
const fileFor=folder=>path.join(folder,'.myfx.json')
const read=async folder=>JSON.parse(await readFile(fileFor(folder),'utf8').catch(()=>'{ }'))
const pathName='/__eteru_vfx/live/library'
const actions=['list','get','versions']
export const libraryTool={name:'vfx_library',title:'Browse shared My FX',
  description:'List the explicitly shared My FX collection, read a saved project or its version history without opening it. Use myfx:<id> or myfx:<id>:<version> as an effect reference.',
  annotations:{readOnlyHint:true,openWorldHint:false},
  inputSchema:{type:'object',additionalProperties:false,properties:{action:{enum:actions,default:'list'},id:{type:'string'},
    query:{type:'string'},version:{type:'integer',minimum:1},offset:{type:'integer',minimum:0},limit:{type:'integer',minimum:1,maximum:100}}}}

// Only the short-lived rendezvous key is stored on disk. Documents travel
// directly from IndexedDB to the requesting stdio client through loopback.
export function libraryBroker(folder){
  let lease=null
  const queue=new Map()
  function release(){
    const token=lease?.token
    lease=null
    for(const job of queue.values())job.reject(Error(expired))
    queue.clear()
    return read(folder).then(data=>data.token===token&&token?rm(fileFor(folder),{force:true}):undefined)
  }
  async function pulse({client,stop,reply},port){
    if(typeof client!=='string'||!client)throw Error('Missing browser session')
    if(stop){
      if(lease?.client===client)await release()
      return {}
    }
    if(lease&&lease.expires<=Date.now())await release()
    if(lease&&lease.client!==client)throw Error('Another tab shares My FX')
    if(!lease)lease={client,token:randomUUID(),expires:0}
    if(lease.expires-Date.now()<9000){
      const expires=Date.now()+15000
      lease.expires=expires
      const temp=fileFor(folder)+'.'+randomUUID()
      await mkdir(folder,{recursive:true})
      await writeFile(temp,JSON.stringify({port,token:lease.token,expires}),{flag:'wx'})
      await rename(temp,fileFor(folder))
    }
    if(reply){
      const job=queue.get(reply.ticket)
      if(job){
        queue.delete(reply.ticket)
        if(reply.error)job.reject(Error(reply.error))
        else job.resolve(reply.data)
      }
    }
    return {request:queue.values().next().value?.request}
  }
  function ask(token,args){
    if(!lease||lease.expires<=Date.now()||token!==lease.token)throw Error(expired)
    if(queue.size>=12)throw Error('Too many My FX requests')
    const ticket=randomUUID()
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{queue.delete(ticket);reject(Error('My FX browser did not respond'))},10000)
      queue.set(ticket,{request:{...args,ticket},resolve:data=>{clearTimeout(timer);resolve(data)},
        reject:error=>{clearTimeout(timer);reject(error)}})
    })
  }
  let pending:Promise<void|Awaited<ReturnType<typeof pulse>>>=Promise.resolve()
  return async(req,res,port)=>{
    const origin=req.headers.origin
    const key=req.headers['x-eteru-library']
    const tab=origin==='http://'+req.headers.host&&req.headers['x-eteru-studio']==='library'
    if(req.method!=='POST'||!(tab||(!origin&&key)))return res.writeHead(403).end()
    try{
      const body=[]
      let size=0
      for await(const part of req){
        size+=part.length
        if(size>(tab?2<<20:4096))throw Error('My FX request too large')
        body.push(part)
      }
      const input=JSON.parse(Buffer.concat(body).toString())
      if(tab)pending=pending.catch(()=>{}).then(()=>pulse(input,port))
      const data=await (tab?pending:ask(key,input))
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data))
    }catch(error){res.writeHead(409).end(error.message)}
  }
}
export async function readMyFx(folder,{action='list',id,query,version,limit=25,offset=0}:{action?:string,id?:string,query?:string,version?:number,limit?:number,offset?:number}){
  if(!actions.includes(action)||action!=='list'&&(!id||typeof id!=='string'))throw Error('Specify the My FX action and project ID')
  if(!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(offset)||offset<0||
    version!=null&&(!Number.isInteger(version)||version<1))throw Error('Invalid library window or version')
  const {port,token,expires}=await read(folder)
  if(!Number.isInteger(port)||port<1||port>65535||!token||!(expires>Date.now()))throw Error(expired)
  const response=await fetch('http://127.0.0.1:'+port+pathName,{method:'POST',redirect:'error',
    headers:{'X-Eteru-Library':token},body:JSON.stringify({action,id,query,version,offset,limit}),signal:AbortSignal.timeout(11500)})
  if(!response.ok)throw Error(await response.text()||expired)
  return response.json()
}
export async function myFxRef(workspace,ref){
  const [,id,version]=/^myfx:([\w-]+)(?::(\d+))?$/.exec(ref)??[]
  if(!id)throw Error('Use myfx:<project id> or myfx:<project id>:<version>')
  return (await readMyFx(workspace.root,{action:'get',id,version:version?Number(version):undefined})).doc
}
