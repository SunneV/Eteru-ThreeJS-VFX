// Draws editor states with the editor's own stage and capture path
// (createStage -> configure -> beginCapture -> frame), as the exporter does.
import '../../src/runtime.js'
import {createStage,registerSceneProviders} from '../../src/engine/scene.js'
import {createActor,actorSolver} from '../../src/actors/index.js'
import {createStage as createStagePreset} from '../../src/stage/index.js'
import {makePort} from '../../src/export/atlas.js'
import {createProfiler} from './perfStage.js'
import {renderShader} from './shader.js'

import {createActionPreview} from '../../src/actors/preview.js'
import {actionPlan,previewSettings} from '../../src/api/actions.js'
import {combatSettings,createCombat} from '../../src/combat/runtime.js'

registerSceneProviders({previewSettings,createActor,createStage:createStagePreset,actorSolver,createActionPreview,planActorBinding:actionPlan})

const canvas=document.querySelector('#view')
let stage,batch,tile,ctx,size,profiler
function base64(bytes){
  if(bytes.toBase64)return bytes.toBase64()
  let out=''
  for(let i=0;i<bytes.length;i+=0x8000)out+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000))
  return btoa(out)
}
window.__vfx={
  ready:true,
  shader:renderShader,
  begin(settings,width,height,transparent,doc=null,actor='off',options={}){
    if(batch)this.end()
    const safe={mods:[],lod:0,kind:'sparks',...settings}
    stage??=createStage(canvas,safe)
    if(doc?.combat)stage.configureCombat(createCombat(doc.combat),combatSettings(doc.combat,safe))
    else if(doc&&(doc.level==='scene'||doc.level==='composition'||(doc.level==='effect'&&String(doc.render?.kind||'').startsWith('blk-'))))stage.configureDoc(doc,safe)
    else{
      if(stage.getPreviewBinding())stage.setPreviewActor('off')
      stage.configure(safe)
      stage.setPreviewActor(actor,options.distance,options.weapon,options.scenario)
    }
    batch=stage.beginCapture(width,height,transparent)
    tile=document.createElement('canvas')
    tile.width=width;tile.height=height;size=[width,height]
    ctx=tile.getContext('2d',{willReadFrequently:true})
    ctx.imageSmoothingEnabled=false
  },
  frame(t,jpeg=false){
    const image=batch.frame(t)
    ctx.clearRect(0,0,...size)
    ctx.drawImage(image,0,0)
    if(jpeg)return tile.toDataURL('image/jpeg',.98).split(',')[1]
    return base64(new Uint8Array(ctx.getImageData(0,0,...size).data.buffer))
  },
  startProfile(compare){
    profiler=createProfiler(stage,batch,...size,compare)
  },
  profileFrame(t,mode){return profiler.frame(t,mode)},
  report(heatmap){return profiler.report(heatmap)},
  end(){
    profiler?.dispose();profiler=null
    batch?.close();batch=null
    if(tile)tile.width=tile.height=1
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
