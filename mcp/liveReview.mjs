import {randomUUID} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import {mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {decodePng,encodePng,pngSize} from '../src/api/png.js'

const ttl=15000
const read=async file=>JSON.parse(await readFile(file,'utf8').catch(()=>'{ }'))
async function atomic(file,data){
  const temp=file+'.'+randomUUID()+'.tmp'
  await writeFile(temp,JSON.stringify(data),{flag:'wx'})
  // Windows can briefly lock the destination while the SSE poll reads it.
  try{
    for(let i=0;;i++){
      try{return await rename(temp,file)}
      catch(error){
        if(i>=5||!['EBUSY','EPERM','EACCES'].includes(error.code))throw error
        await delay(8*2**i)
      }
    }
  }finally{await rm(temp,{force:true})}
}

// Only the tab which started sharing may refresh or revoke this short lease.
export function editorLease(folder){
  const file=path.join(folder,'.editor.json')
  let pending=Promise.resolve()
  const clear=async client=>{
    const current=await read(file)
    if(current.client===client)await rm(file,{force:true})
  }
  async function update(data){
    const {client,revision,doc,selectedLayer,playhead,mode,stop}=data
    if(!client||typeof client!=='string')throw Error('Missing editor session')
    if(stop)return clear(client)
    if(doc?.format!=='eteru-vfx/1'||typeof revision!=='string'||!revision)throw Error('Invalid editor state')
    await mkdir(folder,{recursive:true})
    const previous=await read(file)
    if(previous.expires>Date.now()&&previous.client!==client)throw Error('Another tab is sharing')
    await atomic(file,{client,revision,doc,selectedLayer,playhead,mode,playing:data.playing,
      allowHandles:data.allowHandles===true,expires:Date.now()+ttl})
  }
  return {
    write(data){
      pending=pending.catch(()=>{}).then(()=>update(data))
      return pending
    },
    expire(){
      pending=pending.catch(()=>{}).then(async()=>{
        const current=await read(file)
        if(current.client&&current.expires<=Date.now())await clear(current.client)
      })
      return pending
    },
    async snapshot(){
      const {client,expires,...state}=await read(file)
      if(!client||!(expires>Date.now()))throw Error('No shared project. In local Creative Studio choose Live → Connect Live → Share project.')
      return state
    }
  }
}

export function historyEntry(name,args={}){
  const subject=args.query||args.name||args.ref||args.doc?.name||args.of||args.scope||''
  const detail=[subject,args.target].filter(Boolean).join(' · ').slice(0,120)
  return {id:randomUUID(),started:Date.now(),state:'cooking',tool:name,label:detail||name}
}

export async function thumbnail(image){
  if(!image||image.mimeType!=='image/png')return
  const png=Buffer.from(image.data,'base64')
  const {width:w,height:h}=pngSize(png)
  const scale=Math.min(1,480/w,600/h)
  if(scale===1&&png.length<140000)return image.data
  const source=await decodePng(png)
  const width=Math.max(1,Math.floor(w*scale)),height=Math.max(1,Math.floor(h*scale))
  const data=new Uint8Array(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=4*(Math.floor(y/scale)*w+Math.floor(x/scale))
    data.set(source.data.subarray(i,i+4),4*(x+y*width))
  }
  const small=await encodePng({width,height,data})
  if(small.length<400000)return Buffer.from(small).toString('base64')
}

function describe(tool,data){
  if(!data)return
  if(tool==='vfx_video')return data.width+' × '+data.height+' · '+data.fps+' fps · '+data.frames+' frames'
  if(tool==='vfx_playback')return data.playback.action+(data.playback.time!=null?' · '+data.playback.time+' s':'')
  if(tool==='vfx_review')return data.times.length+' frames · '+(data.quality?.status??'Preview')+' · '+(data.checks.map(c=>c.code).join(', ')||'No automatic warnings')+' · Inspect visually'
  if(tool==='vfx_shader')return data.compiled?'GLSL ES 3.00 · WebGL2 verified':'Code generated · Uncompiled'
  if(tool==='vfx_library')return data.doc?.name??(data.total+' entries')
  if(tool==='vfx_variants')return data.variants?.length+' takes · Select a take to apply'
  if(tool==='vfx_director'&&data.plan)return 'Impact '+data.plan.impactSeconds.toFixed(2)+' s · '+data.plan.cameraKeys+' camera keys'
  if(tool==='vfx_compare'||tool==='vfx_bevy_parity'){
    const changed=Math.max(...data.metrics.map(m=>m.changedPercent))
    const missing=data.metrics.some(m=>!m.leftVisible||!m.rightVisible)
    return data.columns.join(' / ')+' · '+(missing?'Check empty frames':changed.toFixed(2)+'% max changed pixels')+' · Δ > '+data.tolerance
  }
  if(tool==='vfx_profile'||tool==='vfx_optimize'){
    const s=data.summary
    return [s.gpuMs==null?'GPU timer unavailable':'GPU '+s.gpuMs.toFixed(3)+' ms',
      s.drawCalls+' calls',s.overdraw.onCovered.toFixed(2)+'× overdraw on covered pixels',data.reason||data.verification?.timing].filter(Boolean).join(' · ')
  }
}

export function finishEntry(entry,data,changes,liveDoc){
  const problem=data?.validation?.errors?.[0]??data?.errors?.[0]
  const failed=problem||data?.instantiable===false
  const proposed=data?.saved||data?.proposal
  return {...entry,state:failed?'error':'ready',changes,report:describe(entry.tool,data),
    ...(entry.tool==='vfx_playback'&&data?.queued?{revision:data.revision,playback:data.playback}:{}),
    label:failed?(problem?.message||data.reason||'Invalid document'):proposed?data.doc.name:entry.label,
    ...(!failed&&proposed?{doc:liveDoc??data.doc,ref:data.saved,level:data.doc.level,
      revision:data.revision,name:data.doc.name,variants:data.variants,direct:entry.tool==='vfx_gizmo'&&data.direct===true}:{})}
}

// Keep activity across one-shot stdio clients. A bounded list also catches
// a start and finish that occurred between two event-stream polls.
export function activityLog(file){
  let pending=Promise.resolve()
  return event=>{
    pending=pending.catch(()=>{}).then(async()=>{
      const previous=await read(file)
      const row={...event,updatedAt:Date.now()}
      let budget=2<<20,slots=6,imageBudget=750000
      const history=[row,...(previous.history??[]).filter(item=>item.id!==row.id)].slice(0,30)
        .map(item=>{
          if(item.thumbnail){
            if(item.thumbnail.length>imageBudget)delete item.thumbnail
            else imageBudget-=item.thumbnail.length
          }
          if(!item.doc)return item
          const size=Buffer.byteLength(JSON.stringify(item.variants??item.doc))
          if(slots>0&&size<=budget){slots--;budget-=size;return item}
          const {doc,variants,...metadata}=item
          return metadata
        })
      const {variants,thumbnail,...status}=row
      await atomic(file,{...status,history})
    })
    return pending
  }
}
