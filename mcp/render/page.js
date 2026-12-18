// Draws editor states with the editor's own stage and capture path
// (createStage -> configure -> beginCapture -> frame), as the exporter does.
import {createStage} from '../../src/engine/scene.js'
import {makePort} from '../../src/export/atlas.js'

const canvas=document.querySelector('#view')
let stage,batch,tile,ctx,size
function base64(bytes){
  if(bytes.toBase64)return bytes.toBase64()
  let out=''
  for(let i=0;i<bytes.length;i+=0x8000)out+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000))
  return btoa(out)
}
window.__vfx={
  ready:true,
  begin(settings,width,height,transparent){
    if(batch)this.end()
    stage??=createStage(canvas,settings)
    stage.configure(settings)
    batch=stage.beginCapture(width,height,transparent)
    tile=document.createElement('canvas')
    tile.width=width;tile.height=height;size=[width,height]
    ctx=tile.getContext('2d',{willReadFrequently:true})
    ctx.imageSmoothingEnabled=false
  },
  frame(t){
    const image=batch.frame(t)
    ctx.clearRect(0,0,...size)
    ctx.drawImage(image,0,0)
    return base64(new Uint8Array(ctx.getImageData(0,0,...size).data.buffer))
  },
  end(){
    batch?.close();batch=null
    if(tile)tile.width=tile.height=1
  },
  // The editor's own engine export (delivery.js bake), for comparisons.
  async appPort(settings,options){
    if(batch)this.end()
    stage??=createStage(canvas,settings)
    stage.configure(settings)
    const blob=await makePort(settings,stage,options,()=>{})
    return base64(new Uint8Array(await blob.arrayBuffer()))
  }
}
