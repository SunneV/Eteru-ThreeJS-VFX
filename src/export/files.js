import {sourceArchive,moduleTemplate} from './source.js'
import {projectArchive,zip} from './archive.js'
import {renderModule} from './module.js'
import {atelierBevyFiles} from './ports/atelierBevy.js'

export const project=s=>JSON.stringify({format:'eteru-threejs-vfx-v1',author:'SunneV',settings:s},null,2)
export const base=s=>'eteru-threejs-vfx-'+String(s.id??0).padStart(3,'0')+'-'+String(s.short||'scene').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
export function download(file,name){
  if(!file?.size)throw new Error('Empty file.')
  const link=document.createElement('a')
  link.download=name
  link.href=URL.createObjectURL(file)
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),45000)
}
const png=c=>new Promise((resolve,reject)=>c.toBlob(blob=>blob?resolve(blob):reject(Error('Failed to render PNG image.')),'image/png'))
export function saveProject(state){
  download(new Blob([project(state)],{type:'application/json'}),base(state)+'.json')
}

export function saveDocument(doc,slug){
  const blob=new Blob([JSON.stringify(doc,null,2)],{type:'application/json'})
  download(blob,slug+'.'+doc.level+'.json')
}

export async function saveModule(state,doc=null,usedKinds=null){
  if(doc){
    const payload=structuredClone(doc)
    const used=Array.isArray(usedKinds)&&usedKinds.length?usedKinds:['classic']
    const out=renderModule(await moduleTemplate(used),payload)
    const safe=String(doc.name||'creative-vfx').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'creative-vfx'
    download(new Blob([out],{type:'text/javascript'}),'eteru-threejs-vfx-'+safe+'.mjs')
    return
  }
  const settings=structuredClone(state)
  const used=[settings.kind,...(settings.mods||[])]
  const out=renderModule(await moduleTemplate(used),settings)
  download(new Blob([out],{type:'text/javascript'}),base(settings)+'.mjs')
}

export function saveAtelierBevy(state,doc=null){
  const files=atelierBevyFiles(doc,state)
  const safe=String(doc?.name||state.short||'creative-vfx').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'creative-vfx'
  download(zip(files),'Eteru-AtelierBevy-'+safe+'.zip')
}
export async function saveFrame(state,stage,t,transparent,capture=null){
  const factor=1920/Math.max(window.innerWidth,window.innerHeight)
  const width=transparent?1536:capture?.width??Math.round(innerWidth*factor)
  const height=transparent?1536:capture?.height??Math.round(innerHeight*factor)
  const name=capture?capture.slug+'-'+t.toFixed(3):base(state)+(transparent?'-alpha':'')
  const restore=capture?.prepare?.()
  try{
    const frame=stage.capture(t,width,height,transparent)
    download(await png(frame),name+'.png')
  }finally{restore?.()}
}
export async function saveSheet(state,stage,t,progress){
  const sheet=document.createElement('canvas'),size=512
  sheet.width=sheet.height=size*4
  const span=state.duration/(state.rate*state.energy)
  const ctx=sheet.getContext('2d')
  for(let i=0;i<16;i++){
    progress('Frame '+(i+1)+' of 16')
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const f=stage.capture(span*i/16,size,size,true)
    ctx.drawImage(f,(i%4)*size,Math.floor(i/4)*size)
    f.width=f.height=1
  }
  download(await png(sheet),base(state)+'-4x4-'+span.toFixed(3)+'s.png')
}
export async function recordClip(state,canvas,progress,monitor){
  const stream=canvas.captureStream(30)
  canvas.dataset.recording='yes'
  const chunks=[]
  let recorder,timeout,countdown,audio
  try{
    audio=monitor?.recording(state,stream)
    recorder=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:9000000})
    const done=new Promise((resolve,reject)=>{
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)}
      recorder.onstop=resolve;recorder.onerror=e=>reject(new Error(e.error?.message||'Unable to record video.'))
    })
    const seconds=state.duration/(state.rate*state.energy)
    let n=Math.ceil(seconds)
    recorder.start();audio?.start()
    progress('Recording · '+n+' s')
    countdown=setInterval(()=>progress('Recording · '+Math.max(1,--n)+' s'),1000)
    timeout=setTimeout(()=>{if(recorder.state!=='inactive')recorder.stop()},seconds*1000)
    await done
    download(new Blob(chunks,{type:'video/webm'}),base(state)+'.webm')
  }finally{audio?.close();delete canvas.dataset.recording;clearTimeout(timeout);clearInterval(countdown);stream.getTracks().forEach(x=>x.stop())}
}

export async function saveOffline(state,doc=null){
  const settings=doc?JSON.stringify(doc,null,2):project(state)
  const {file,name}=projectArchive(await sourceArchive(),settings)
  download(file,name)
}
