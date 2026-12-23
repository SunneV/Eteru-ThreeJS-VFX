import {zip} from './archive.js'
import {phaseScore} from '../catalog/score.js'

const delay=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const atlasCols=new Set([4,6,8,12,16]),atlasSizes=new Set([128,192,256,320,384,512])
const gifFps=new Set([12,15,20,24,30]),gifWidths=new Set([384,480,640,800,960])
export function layout(s,{size=384,columns=8,interpolate=true,loop=s.repeat,range=null}={}){
  const [a,b]=range??[0,1]
  const duration=s.duration/(s.energy*s.rate)
  if(!atlasCols.has(columns)||!atlasSizes.has(size)||size*columns>4096)
    throw Error('Atlas size exceeds 4096 pixels')
  if(!(0<=a&&b<=1&&b>a&&Number.isFinite(duration)&&duration>0))throw Error('Invalid capture range')
  return {id:s.id,atlas:'atlas.png',size,pad:2,rows:columns,columns,frames:columns**2,duration:(b-a)*duration,
    start:a*duration,loop:!!loop,interpolate:!!interpolate,origin:'top-left',color:'sRGB',alpha:'straight'}
}
export function timeForFrame(spec,index){
  if(spec.contact?.index===index)return spec.contact.time
  const n=spec.loop?spec.frames:Math.max(1,spec.frames-1)
  return spec.start+spec.duration*index/n
}
// Move just one interior sample. Bevy inverts this local retiming during playback.
export function pinContact(spec,time){
  if(!Number.isFinite(time)||time<=spec.start||time>=spec.start+spec.duration)
    throw Error('Contact must be inside the captured range, in seconds')
  const steps=spec.loop?spec.frames:spec.frames-1
  const cursor=(time-spec.start)*steps/spec.duration
  const index=Math.max(1,Math.min(steps-1,Math.round(cursor)))
  if(Math.abs(cursor-index)>=.99999)throw Error('Contact too close to the capture boundary')
  spec.contact={time,index,cursor}
}
export function writeTile(ctx,image,i,spec){
  const {size,pad:p,columns}=spec
  const side=size-2*p
  const x=i%columns*size,y=Math.floor(i/columns)*size
  // Extrude the outside texel around all four edges and corners. Avoid
  // copying from the destination atlas, which would force a GPU sync.
  const chunks=[[0,1,0,p],[0,side,p,side],[side-1,1,p+side,p]]
  for(const [sx,w,dx,dw] of chunks)for(const [sy,h,dy,dh] of chunks)
    ctx.drawImage(image,sx,sy,w,h,x+dx,y+dy,dw,dh)
}

export function gifSpec(s,{range=null,width=640,fps=20,loop=true,transparent=false}={}){
  const [a,b]=range??[0,1]
  const span=s.duration/(s.rate*s.energy)
  const duration=(b-a)*span
  if(!(a>=0&&b<=1&&duration>0&&Number.isFinite(duration))||!gifFps.has(fps)||!gifWidths.has(width))
    throw Error('Invalid GIF dimensions')
  const height=Math.round(width*9/16)
  const frames=Math.max(2,Math.min(Math.round(duration*fps),Math.floor(142000000/(width*height)),720))
  return {width,height,start:a*span,duration,frames,loop,transparent}
}

function surface(width,height){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  return c
}
function toPng(c){
  return new Promise((resolve,reject)=>c.toBlob(blob=>blob?resolve(blob):reject(Error('PNG encoding failed')),'image/png'))
}
async function renderFrames(stage,spec,{width,height,alpha,progress,signal},onFrame){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
  const batch=stage.beginCapture?.(width,height,alpha)
  try{
    for(let i=0;i<spec.frames;i++){
      if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
      if(i%2===0){
        progress(i,spec.frames)
        await delay()
        if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
      }
      const t=timeForFrame(spec,i)
      const canvas=batch?batch.frame(t):stage.capture(t,width,height,alpha)
      try{onFrame(canvas,i)}
      finally{if(!batch)canvas.width=canvas.height=1}
    }
    progress(spec.frames,spec.frames)
  }finally{batch?.close()}
}

// Pictures for a particle: drawn wide, then cut to the square that holds them.
async function fittedTiles(ctx,stage,spec,edge,progress,signal){
  const {framed,wideFrame}=await import('./ports/roblox/framing.js')
  const {width,height}=wideFrame(edge),c=surface(width,height),reader=c.getContext('2d',{willReadFrequently:true}),list=[]
  try{
    await renderFrames(stage,spec,{width,height,alpha:true,progress,signal},canvas=>{
      reader.clearRect(0,0,width,height);reader.drawImage(canvas,0,0)
      list.push(reader.getImageData(0,0,width,height))
    })
    const cut=framed(list,edge)
    spec.frame=cut.frame
    c.width=c.height=edge
    cut.list.forEach(({data},i)=>{
      reader.putImageData(new ImageData(new Uint8ClampedArray(data),edge,edge),0,0)
      writeTile(ctx,c,i,spec)
    })
  }finally{c.width=c.height=1}
}

// One implementation for synchronous module clients and the editor's
// optional encoder bundle. Keep the public functions' signatures intact.
export function atlasEncoder({ports,createGif,atelierBevyFiles,flipbookFiles}){
  const {bevy}=ports
  const projectFile=s=>({name:'project.json',data:JSON.stringify({format:'eteru-threejs-vfx-v1',author:'SunneV',settings:s},null,2)})
  function portFiles(s,spec,png,target='all',source='WebGL 2',doc=null){
    if(target==='roblox')return [...flipbookFiles(spec,png,doc?.name||s.short||'Effect'),projectFile(s)]
    const legacy=target==='bevy018'
    const engine=legacy?'bevy':target
    if(engine!=='all'&&!Object.hasOwn(ports,engine))throw Error('Unknown shader target')
    const chosen=engine==='all'?Object.keys(ports):[engine]
    const duration=s.duration/(s.rate*s.energy)
    const rawPhases=doc?.beats?.length
      ?doc.beats.map((b,i,arr)=>({title:b.label||b.id,start:b.at,end:arr[i+1]?.at??1}))
      :phaseScore(s,'en')
    const phases=rawPhases.map(({title,start,end})=>({
      title,from:Math.max(0,start*duration-spec.start),to:Math.min(spec.duration,end*duration-spec.start)
    })).filter(e=>e.to>e.from)
    const isCreativeDoc=Boolean(doc&&!s.id)
    const titleLabel=isCreativeDoc?`${doc.name}`:`#${s.id}`
    const manifest={...spec,name:isCreativeDoc?(doc.name||s.short||'Effect'):s.short,author:'SunneV',source,kind:isCreativeDoc?doc.level:s.kind,look:s.style,camera:s.viewMode,targets:chosen,phases}
    const extraAtelier=isCreativeDoc&&chosen.includes('bevy')?atelierBevyFiles(doc,s,spec):isCreativeDoc?[{name:'document.vfx.json',data:JSON.stringify(doc,null,2)}]:[]
    return [
      {name:'atlas.png',data:png},
      {name:'effect.json',data:JSON.stringify(manifest,null,2)},
      projectFile(s),
      {name:'README.md',data:`# Eteru-ThreeJS-VFX · SunneV · ${titleLabel}

The atlas contains ${spec.frames} RGBA tiles for ${spec.duration.toFixed(3)} seconds. Source renderer is ${source}.
Open the README in each target directory. The supplied unlit shaders play
baked views on a UV-mapped plane. Orient the plane to the game camera.
The camera path, geometry, material, wind and lighting were baked at export.
These playback shaders do not reproduce the original 3D simulation.

Keep the PNG in sRGB with straight alpha, clamp addressing, bilinear filtering,
no mipmaps and no import scaling. The grid runs from the top left across each row.
Each tile includes a ${spec.pad}-pixel gutter on all sides. See effect.json for the
timeline and project.json (or document.vfx.json for Creative compositions) for the source editor settings.

Shader templates and playback code by SunneV, SPDX-License-Identifier Apache-2.0.
`},
      ...chosen.flatMap(key=>key==='bevy'?bevy(spec,legacy):ports[key](spec)),
      ...extraAtelier
    ]
  }

  async function makePort(s,stage,options,progress,signal,doc=null){
    if(options.native){
      const {nativeFiles}=await import('./ports/roblox/index.js')
      return zip(await nativeFiles(s,{progress,signal}))
    }
    const spec=layout(s,options)
    const sheet=surface(spec.columns*spec.size,spec.rows*spec.size)
    const ctx=sheet.getContext('2d')
    ctx.imageSmoothingEnabled=false
    const edge=spec.size-2*spec.pad
    try{
      if(options.target==='roblox')await fittedTiles(ctx,stage,spec,edge,progress,signal)
      else await renderFrames(stage,spec,{width:edge,height:edge,alpha:true,progress,signal},(canvas,i)=>writeTile(ctx,canvas,i,spec))
      const png=new Uint8Array(await (await toPng(sheet)).arrayBuffer())
      return zip(portFiles(s,spec,png,options.target,stage.flat?'Canvas 2D':'WebGL 2',doc))
    }finally{sheet.width=sheet.height=1}
  }

  async function makeGif(s,stage,options,progress,signal){
    const spec=gifSpec(s,options)
    const {width,height,frames,duration,loop,transparent}=spec
    const gif=createGif(width,height,{loop,transparent})
    const c=surface(width,height),ctx=c.getContext('2d',{willReadFrequently:true})
    const at=i=>Math.round(i*100*duration/frames)
    try{
      await renderFrames(stage,spec,{width,height,alpha:transparent,progress,signal},(frame,i)=>{
        ctx.clearRect(0,0,width,height);ctx.drawImage(frame,0,0)
        gif.add(ctx.getImageData(0,0,width,height).data,Math.max(1,at(i+1)-at(i)))
      })
      return gif.finish()
    }finally{c.width=c.height=1}
  }
  return {portFiles,makePort,makeGif}
}
