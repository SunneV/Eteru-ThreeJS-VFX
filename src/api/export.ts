import type {ExportOptions, GeometryRenderer} from './options.js'
import {kindsOf} from '../core/registry.js'
import {indexFilename,serialize} from '../export/jsIndex.js'
import {renderModule} from '../export/module.js'
import {base as fileBase,filePrefix,project,slugPrefix} from '../export/mediaFiles.js'
import {zip} from '../export/archive.js'
import {gifSpec,layout,pinContact,portFiles,timeForFrame} from '../export/atlas.js'
import {atelierBevyFiles} from '../export/ports/atelierBevy.js'
import {SHEET,defaultGrid,grids,isNative,sheetsFor,tileFor} from '../export/ports/roblox/rules.js'
import {createGif} from '../export/gif.js'
import {encodePng} from '../export/png.js'
export {stateOf} from './state.js'

// Export targets of the facade. Baked targets draw frames through an
// injected renderer, opts.frames({doc, settings, times, width, height,
// transparent, look}) -> [{width, height, data: RGBA8}], so the same code runs
// with WebGL in the browser and with the headless renderer of mcp/ in Node.
const ports={bevy:'bevy','bevy-018':'bevy018',godot:'godot',unity:'unity',unreal:'unreal','all-engines':'all',roblox:'roblox'}
export const targets={
  'threejs-module':{file:'.mjs',baked:false,summary:'Three.js ES module with the live 3D effect: createEffect(), scene.add(fx.group), fx.update(seconds). Three.js r187 is a peer import.',options:['settings','template']},
  'json-project':{file:'.json',baked:false,summary:'Editor project (format eteru-threejs-vfx-v1 or eteru-vfx/1 composition). Open it in the editor with Load JSON project.',options:['settings']},
  'atelier-bevy':{engine:'Atelier Eteru (game-bevy)',version:'0.20',language:'RON + Rust (eteru_particle_contract)',file:'.zip',baked:false,summary:'Native Atelier Eteru GPU particle package: EffectStack RON, Bevy 0.20 Rust spawner with arrays & trajectories, and document.vfx.json.',options:['settings']},
  'index-js':{file:'.js',baked:false,summary:'JavaScript array of catalog rows {id, name, type, description, playback, durationSeconds}.',options:['query','kind','scope','includeId','includeTiming']},
  bevy:{engine:'Bevy',version:'0.20',language:'WESL',file:'.zip',baked:true,summary:'Flipbook atlas + Bevy 0.20 forward material (effect.wesl, main.rs).',options:['size','columns','interpolate','loop','range','view','settings','contact']},
  'bevy-018':{engine:'Bevy',version:'0.18',language:'WGSL (legacy #import syntax)',file:'.zip',baked:true,summary:'Same atlas, Bevy 0.18 material (effect.wgsl).',options:['size','columns','interpolate','loop','range','view','settings']},
  godot:{engine:'Godot',version:'4.x',language:'Godot shading language',file:'.zip',baked:true,summary:'Flipbook atlas + spatial shader effect.gdshader and play.gd.',options:['size','columns','interpolate','loop','range','view','settings']},
  unity:{engine:'Unity',version:'URP',language:'ShaderLab / HLSL',file:'.zip',baked:true,summary:'Flipbook atlas + URP unlit shader and EteruVfxPlayer.cs.',options:['size','columns','interpolate','loop','range','view','settings']},
  unreal:{engine:'Unreal Engine',version:'5',language:'HLSL Custom expression',file:'.zip',baked:true,summary:'Flipbook atlas + Custom node HLSL.',options:['size','columns','interpolate','loop','range','view','settings']},
  'all-engines':{engine:'Bevy 0.20, Godot 4, Unity URP, Unreal 5',file:'.zip',baked:true,summary:'One atlas with the shaders of all four engines.',options:['size','columns','interpolate','loop','range','view','settings']},
  roblox:{engine:'Roblox',version:'Studio',language:'Luau + .rbxmx',file:'.zip',baked:true,summary:'Choose robloxMode "3d" for animated world-space MeshParts or "2d" for sharp particle flipbooks. Full Phoenix Summoning also has a native Luau player. The mesh requires Mesh & Image APIs. The 2D option uses uploaded PNGs.',options:['robloxMode','columns','interpolate','loop','range','view','settings']},
  png:{file:'.png',baked:true,summary:'Still frame with background, 1920 × 1080 by default.',options:['time','width','height','settings']},
  'png-alpha':{file:'.png',baked:true,summary:'Still frame of the effect only with alpha, 1536 × 1536.',options:['time','size','settings']},
  spritesheet:{file:'.png',baked:true,summary:'16 transparent frames over the full take, 4 × 4 tiles of 512 px.',options:['settings']},
  gif:{file:'.gif',baked:true,summary:'Animated GIF, 256 colours per frame.',options:['width','fps','loop','transparent','range','view','settings']},
  webm:{file:'.webm',baked:true,browserOnly:true,summary:'Recorded in the browser editor with MediaRecorder; not available here.',options:[]}
}
export const engineOptions={
  contact:{type:'number',description:'Bevy 0.20 only. Pin the contact frame in seconds within the capture range.'},
  size:{enum:[128,192,256,320,384,512],default:384,description:'Tile size in px; size × columns ≤ 4096.'},
  columns:{enum:[2,4,6,8,12,16],description:'Square grid, default 8. Roblox 2D chooses 2, 4 or 8 by duration. Only Roblox supports 2.'},
  robloxMode:{enum:['2d','3d'],description:'Roblox only. Choose a 2D flipbook or an animated 3D mesh.'},
  interpolate:{type:'boolean',description:'Blend neighbouring frames. Default true except the toon look.'},
  loop:{type:'boolean',description:'Seamless repeat. Default: the preset loops or a range is set.'},
  range:{type:'array',description:'[a, b] part of the take, fractions 0..1.'},
  view:{enum:['normal','current'],description:'normal = fixed viewpoint (default for engines), current = the cinematic camera.'}
}

const fail=(message,code='invalid')=>{throw Object.assign(Error(message),{code})}
const span=s=>s.duration/(s.rate*s.energy)
const text=(name,data)=>({name,data})
async function frames(opts,request){
  if(typeof opts.frames!=='function')fail('This target bakes frames: pass opts.frames, a renderer (the MCP server and the editor provide one).','needs_renderer')
  const list=await opts.frames(request)
  if(list?.length!==request.times.length)fail('The frame renderer returned '+list?.length+' frames for '+request.times.length+' times.')
  for(const f of list)if(f.width!==request.width||f.height!==request.height||f.data?.length!==f.width*f.height*4)fail('The frame renderer returned a frame of the wrong size.')
  return list
}
// Writes each frame into its tile and extrudes the outer texels into the
// gutter, the same layout writeTile() draws in the editor.
export function composeAtlas(list,spec){
  const {size,pad,columns,rows}=spec,side=size-2*pad,width=columns*size
  const out=new Uint8Array(width*rows*size*4)
  list.forEach(({data},i)=>{
    const x0=i%columns*size,y0=Math.floor(i/columns)*size
    const source=ArrayBuffer.isView(data)?data as Uint8Array|Uint8ClampedArray:Uint8Array.from(data)
    for(let y=0;y<size;y++){
      const sy=Math.min(side-1,Math.max(0,y-pad)),row=((y0+y)*width+x0)*4
      const start=sy*side*4,inner=row+pad*4,end=inner+side*4
      out.set(source.subarray(start,start+side*4),inner)
      for(let x=0;x<pad;x++){
        out.copyWithin(row+x*4,inner,inner+4)
        out.copyWithin(end+x*4,end-4,end)
      }
    }
  })
  return {width,height:rows*size,data:out}
}
const bytes=async blob=>new Uint8Array(await blob.arrayBuffer())

export async function exportState(s,target,opts:ExportOptions={}){
  const info=targets[target]
  if(!info)fail('Unknown target "'+target+'". Targets: '+Object.keys(targets).join(', '),'not_found')
  if(info.browserOnly)fail('webm is recorded in the browser editor only (MediaRecorder).','unsupported')
  const notes=[]
  const safeSlug=String(opts.doc?.name||s.short||'effect').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'effect'
  const tag=s.id?String(s.id):safeSlug
  if(target==='json-project'){
    if(opts.doc&&!s.id){
      return {files:[text(slugPrefix+safeSlug+'.'+opts.doc.level+'.json',JSON.stringify(opts.doc,null,2))],notes:['Saved editable eteru-vfx/1 '+opts.doc.level+' document.']}
    }
    return {files:[text(fileBase(s)+'.json',project(s))],notes}
  }
  if(target==='atelier-bevy'){
    const files=atelierBevyFiles(opts.doc,s,null,notes)
    const zipName='Eteru-AtelierBevy-'+tag+'.zip'
    notes.push('Native Atelier Eteru package ('+files.length+' files): EffectStack RON + Bevy 0.20 Rust spawner.')
    const out=[{name:zipName,data:await bytes(zip(files))}]
    if(opts.unpack)out.push(...files.map(f=>({name:zipName.replace(/\.zip$/,'')+'/'+f.name,data:f.data})))
    return {files:out,notes}
  }
  if(target==='threejs-module'){
    const usedKinds=[...new Set(kindsOf(s).filter(Boolean))]
    const template=opts.template??await opts.loadTemplate?.(usedKinds)
    if(typeof template!=='string')fail('threejs-module needs opts.template, the linked effect template (Node: makeTemplate() in scripts/assets.mjs; browser: moduleTemplate()).','needs_template')
    return {files:[text(fileBase(s)+'.mjs',renderModule(template,structuredClone(s)))],notes}
  }
  if(target==='index-js'){
    const {query='',kind='',scope=opts.query||opts.kind?'all':'current',includeId=true,includeTiming=true}=opts
    notes.push('Rows come from the published catalog, not from draft edits.')
    return {files:[text(indexFilename,serialize({query,kind,scope,includeId,includeTiming,currentId:s.id}))],notes}
  }
  const request=(settings,times,width,height,transparent)=>({doc:opts.doc,settings,times,width,height,transparent,look:settings.style})
  if(opts.robloxMode!=null&&(target!=='roblox'||!['2d','3d'].includes(opts.robloxMode)))fail('Expected robloxMode "2d" or "3d" for Roblox.')
  const mode=opts.robloxMode?'-'+opts.robloxMode:''
  if(target==='roblox'&&!opts.robloxMode&&!opts.range&&isNative(s,opts.doc)){
    const [{ensureKinds},{nativeFiles}]=await Promise.all([import('../core/registry.js'),import('../export/ports/roblox/index.js'),import('../loaders.js')])
    await ensureKinds(kindsOf(s))
    const files=await nativeFiles(s),name=filePrefix+tag+'-roblox'+mode+'.zip'
    notes.push('Native 3D effect for Roblox: drag EteruPhoenix.rbxmx into Studio and press Play. For the full look upload the images in pictures/ and paste their ids into the script Pictures, see README.md. Seed, colours, size and tempo come from the settings; looks and moods do not.')
    const out=[{name,data:await bytes(zip(files))}]
    if(opts.unpack)out.push(...files.map(f=>({name:name.replace(/\.zip$/,'')+'/'+f.name,data:f.data})))
    return {files:out,notes}
  }
  if(target==='roblox'&&opts.robloxMode==='3d'){
    const {geometryPort}=await import('../export/ports/roblox/geometry/index.js')
    const loop=opts.loop??(s.loop||!!opts.range)
    const settings={...s,viewMode:'normal',shot:'fixed',repeat:loop}
    const result=await geometryPort(settings,{range:opts.range,loop},geometry=>{
      if(typeof opts.frames!=='function')fail('Roblox 3D needs a WebGL renderer with geometry support.','needs_renderer')
      return (opts.frames as GeometryRenderer)({settings,doc:opts.doc,geometry})
    },opts.doc)
    const {files,spec}=result
    const name=filePrefix+tag+'-roblox-3d.zip',out:{name:string,data:Uint8Array|string}[]=[{name,data:await bytes(zip(files))}]
    if(opts.unpack)out.push(...files.map(f=>({name:name.slice(0,-4)+'/'+f.name,data:f.data})))
    return {files:out,notes:[...notes,...result.notes],spec}
  }
  if(ports[target]){
    const range=(opts.range??null) as readonly number[]|null,roblox=target==='roblox'
    const seconds=span(s)*(range?range[1]-range[0]:1)
    const columns=opts.columns??(roblox?defaultGrid(seconds):8)
    if(roblox&&(!grids.includes(columns)||(opts.size??0)*columns>SHEET))fail('Roblox reads flipbooks of 2 × 2, 4 × 4 or 8 × 8 frames up to '+SHEET+' px.')
    const o={target,size:opts.size??(roblox?tileFor(columns):384),columns,sheets:roblox?sheetsFor(columns):1,loop:opts.loop??(s.loop||!!range),
      interpolate:opts.interpolate??(s.style!=='toon'&&!(roblox&&columns===2)),range,view:opts.view??'normal'}
    const config={...s,...(o.view==='normal'?{viewMode:'normal',shot:'fixed'}:{}),repeat:o.loop}
    const spec=layout(config,o),edge=spec.size-2*spec.pad
    if(opts.contact!=null){
      if(target!=='bevy')throw Error('Contact pinning requires the Bevy 0.20 target')
      pinContact(spec,opts.contact)
    }
    const times=Array.from({length:spec.frames},(_,i)=>timeForFrame(spec,i))
    let list
    if(roblox){
      const {fitted}=await import('../export/ports/roblox/framing.js')
      const cut=await fitted(async(at,{width,height,window},each)=>{
        const list=[],batch=Math.max(1,Math.min(32,Math.floor(2097152/(width*height))))
        let view
        for(let i=0;i<at.length;i+=batch){
          const drawn=await frames(opts,{...request(config,at.slice(i,i+batch),width,height,true),matte:true,window})
          view??=drawn.view
          for(const image of drawn)list.push(each(image))
        }
        return {list,view}
      },times,edge)
      list=cut.list;spec.frame=cut.frame
    }else list=await frames(opts,request(config,times,edge,edge,true))
    const each=columns**2,sheets=spec.sheets??1,atlases=Array.from({length:sheets},(_,i)=>composeAtlas(list.slice(i*each,(i+1)*each),spec)),[atlas]=atlases
    const pngs=[]
    for(const sheet of atlases)pngs.push(await encodePng(sheet))
    const files=portFiles(config,spec,roblox?pngs:pngs[0],ports[target],'WebGL 2',opts.doc)
    const name=filePrefix+tag+'-'+ports[target]+(roblox?mode+'.zip':'-shaders.zip')
    if(roblox)notes.push((sheets>1?'Upload atlas-1.png to atlas-'+sheets+'.png in Roblox Studio and paste their asset ids into the emitters':'Upload atlas.png in Roblox Studio and paste its asset id into the emitter')+', see README.md.')
    notes.push((sheets>1?sheets+' × ':'')+atlas.width+' × '+atlas.height+' px atlas · '+spec.frames+' frames · '+spec.duration.toFixed(3)+' s · RGBA, straight alpha')
    const out=[{name,data:await bytes(zip(files))}]
    if(opts.unpack)out.push(...files.map(f=>({name:name.replace(/\.zip$/,'')+'/'+f.name,data:f.data})))
    return {files:out,notes,spec}
  }
  if(target==='png'||target==='png-alpha'){
    const alpha=target==='png-alpha',t=opts.time??span(s)*.46
    const width=alpha?opts.size??1536:opts.width??1920,height=alpha?opts.size??1536:opts.height??1080
    const [frame]=await frames(opts,request(s,[t],width,height,alpha))
    notes.push(width+' × '+height+' px at '+t.toFixed(3)+' s')
    return {files:[{name:fileBase(s)+(alpha?'-alpha':'')+'.png',data:await encodePng(frame)}],notes}
  }
  if(target==='spritesheet'){
    const size=512,length=span(s),times=Array.from({length:16},(_,i)=>length*i/16)
    const list=await frames(opts,request(s,times,size,size,true))
    const sheet=composeAtlas(list,{size,pad:0,columns:4,rows:4})
    notes.push('4 × 4 frames of 512 px over '+length.toFixed(3)+' s')
    return {files:[{name:fileBase(s)+'-4x4-'+length.toFixed(3)+'s.png',data:await encodePng(sheet)}],notes}
  }
  if(target==='gif'){
    const range=opts.range??null,o={range,width:opts.width??640,fps:opts.fps??20,loop:opts.loop??true,
      transparent:opts.transparent??s.mood==='none',view:opts.view??'current'}
    const config={...s,...(o.view==='normal'?{viewMode:'normal',shot:'fixed'}:{}),repeat:o.loop}
    if(!o.transparent&&s.mood==='none')config.mood='slate'
    const spec=gifSpec(config,o),{width,height,duration}=spec
    const times=Array.from({length:spec.frames},(_,i)=>timeForFrame(spec,i))
    const list=await frames(opts,request(config,times,width,height,o.transparent))
    const gif=createGif(width,height,{loop:o.loop,transparent:o.transparent})
    const at=i=>Math.round(i*100*duration/spec.frames)
    list.forEach((f,i)=>gif.add(f.data,Math.max(1,at(i+1)-at(i))))
    notes.push(width+' × '+height+' px · '+spec.frames+' frames · '+duration.toFixed(3)+' s')
    return {files:[{name:filePrefix+tag+'.gif',data:await bytes(gif.finish())}],notes}
  }
  fail('Target "'+target+'" is not implemented.','unsupported')
}
