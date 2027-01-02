// Renders single presets through the editor's own stage (createStage) and
// film pass, the path the app uses for PNG and GIF captures, with a fixed
// camera, the studio backdrop and fixed light. See scripts/pixels.mjs.
import '../src/runtime.js'
import {createStage} from '../src/engine/scene.js'
import {effects,durationFor} from '../src/catalog/collection.js'
import {looks,applyLook} from '../src/ui/profiles.js'

const canvas=document.getElementById('view') as HTMLCanvasElement
// Same context attributes as src/ui/app.js.
canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
const byId=new Map(effects.map(e=>[e.id,e]))
// The editor's defaults (src/ui/app.js), except for the parts that would move
// the frame: the camera stays at its reset pose and no director shot runs.
const scene={viewMode:'normal',shot:'fixed',shake:0,travel:0,smoothing:.68,cadence:'auto',cameraCadence:'native',hz:0,lod:'0',
  style:'cinematic',bloom:.75,heat:1,exposure:1,lightingPower:1,wind:2.4,direction:72,gusts:.28,quality:'auto',mood:'studio',
  platform:false,...looks.cinematic,looks:{}}
const defaults={girth:1,stretch:1,volume:1,parallax:1,density:1,scale:1,rate:1,turbulence:1,height:0,main:true}

export function stateFor(id,look,view='normal'){
  const e=byId.get(id)
  if(!e)throw Error('Unknown preset '+id)
  const s={...scene,...defaults,...e,seed:id,repeat:e.loop,mods:[...e.mods],colors:[...e.colors]}
  if(view==='cinema')Object.assign(s,{viewMode:'cinema',shot:'auto',shake:.54,travel:.74})
  Object.assign(s,applyLook(s,look))
  s.duration=durationFor(s)
  return s
}
let stage
// Returns RGBA bytes (base64) of one frame at a fraction of the take.
function shoot(id,look,fraction,{width=192,height=128,view='normal'}={}){
  const s=stateFor(id,look,view)
  stage??=createStage(canvas,s)
  stage.configure(s)
  const span=s.duration/(s.energy*s.rate)
  const t=Math.min(span-.000015,Math.max(0,fraction*span))
  const image=stage.capture(t,width,height)
  const data=image.getContext('2d',{willReadFrequently:true}).getImageData(0,0,width,height).data
  let text=''
  for(let i=0;i<data.length;i+=0x8000)text+=String.fromCharCode.apply(null,data.subarray(i,i+0x8000))
  return {width,height,t,rgba:btoa(text)}
}
function info(){
  const gl=canvas.getContext('webgl2')
  const debug=gl?.getExtension('WEBGL_debug_renderer_info')
  return {renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER),
    vendor:debug?gl.getParameter(debug.UNMASKED_VENDOR_WEBGL):gl?.getParameter(gl.VENDOR),
    halfFloat:!!gl?.getExtension('EXT_color_buffer_float'),presets:effects.length}
}
declare global {
  interface Window {pixels:{shoot:typeof shoot,info:typeof info,ready:boolean}}
}
window.pixels={shoot,info,ready:true}
