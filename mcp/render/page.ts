// Draws editor states with the editor's own stage and capture path
// (createStage -> configure -> beginCapture -> frame), as the exporter does.
import '../../src/runtime.js'
import {createStage} from '../../src/engine/scene.js'
import {setupSceneProviders} from '../../src/sceneProviders.js'
import {makePort} from '../../src/export/atlas.js'
import {matte} from '../../src/export/ports/roblox/matte.js'
import {filmShutter} from './shutter.js'
import {createProfiler} from './perfStage.js'
import {renderShader} from './shader.js'
import {survey} from './look/survey.js'
import {combatSettings,createCombat} from '../../src/combat/runtime.js'

setupSceneProviders()

const canvas=document.querySelector('#view')
let stage,batch,tile,ctx,size,profiler,matted,shutter,geometry
function base64(bytes){
  if(bytes.toBase64)return bytes.toBase64()
  let out=''
  for(let i=0;i<bytes.length;i+=0x8000)out+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000))
  return btoa(out)
}
// Puts a document or a preset on the stage, as the editor does.
function prepare(settings,doc=null,actor='off',options:{distance?:number,weapon?:string,scenario?:string}={}){
  const safe={mods:[],lod:0,kind:'sparks',...settings}
  stage??=createStage(canvas,safe)
  if(doc?.combat)stage.configureCombat(createCombat(doc.combat),combatSettings(doc.combat,safe))
  else if(doc&&(doc.level==='scene'||doc.level==='composition'||(doc.level==='effect'&&String(doc.render?.kind||'').startsWith('blk-'))))stage.configureDoc(doc,safe)
  else{
    if(stage.getPreviewBinding())stage.setPreviewActor('off')
    stage.configure(safe)
    stage.setPreviewActor(actor,options.distance,options.weapon,options.scenario)
  }
}
const renderPage={
  ready:true,
  shader:renderShader,
  begin(settings,width,height,transparent,doc=null,actor='off',options:{matte?:string,window?:number[],shutter?:number,distance?:number,weapon?:string,scenario?:string}={}){
    if(batch)this.end()
    prepare(settings,doc,actor,options)
    matted=!!options.matte
    batch=stage.beginCapture(width,height,transparent,{window:options.window})
    if(options.shutter)shutter=filmShutter(batch,stage.camera,width,height,options.shutter)
    tile=document.createElement('canvas')
    tile.width=width;tile.height=height;size=[width,height]
    ctx=tile.getContext('2d',{willReadFrequently:true})
    ctx.imageSmoothingEnabled=false
  },
  frame(t,jpeg=false){
    const read=image=>{
      ctx.clearRect(0,0,...size)
      ctx.drawImage(image,0,0)
      return jpeg?null:ctx.getImageData(0,0,...size).data
    }
    const data=read((shutter||batch).frame(t))
    if(jpeg)return tile.toDataURL('image/jpeg',.98).split(',')[1]
    if(matted)matte(data,read(batch.frame(t,{black:true})))
    return base64(new Uint8Array(data.buffer))
  },
  view:()=>batch.view(),
  // The numbers mcp/look.mjs judges. The cache of the last effects is dropped,
  // because a pass over the library never comes back to them.
  async look(request){
    if(batch)this.end()
    try{
      stage??=createStage(canvas,{mods:[],lod:0,kind:'sparks',...request.settings})
      const started=performance.now()
      prepare(request.settings,request.doc)
      return await survey({...request,stage,prepare,started})
    }finally{stage?.clearCache()}
  },
  startProfile(compare){
    profiler=createProfiler(stage,batch,...size as [number,number],compare)
  },
  profileFrame(t,mode){return profiler.frame(t,mode)},
  report(heatmap){return profiler.report(heatmap)},
  async geometry(settings,doc,plan){
    this.end()
    prepare(settings,doc)
    const {bakeStage}=await import('../../src/export/ports/roblox/geometry/bake.js')
    geometry=await bakeStage(stage,plan,{yieldToUI:()=>{}})
    return geometry.spec
  },
  geometryChunk(first){
    const out=[]
    let bytes=0
    for(let i=first;i<geometry.frames.length&&bytes<1024*1024;i++){
      const frame=geometry.frames[i]
      bytes+=frame.byteLength
      out.push(base64(frame))
    }
    return out
  },
  end(){
    geometry=null
    shutter?.dispose();shutter=null
    profiler?.dispose();profiler=null
    batch?.close();batch=null
    if(tile)tile.width=tile.height=1
    tile=ctx=size=null
  },
  // The editor's own engine export (delivery.js bake), for comparisons.
  async appPort(settings,options){
    if(batch)this.end()
    stage??=createStage(canvas,settings)
    stage.configure(settings)
    stage.setPreviewActor('off')
    const blob=await makePort(settings,stage,options,()=>{})
    return base64(new Uint8Array(await blob.arrayBuffer()))
  }
}
declare global { interface Window { __vfx:typeof renderPage } }
window.__vfx=renderPage
