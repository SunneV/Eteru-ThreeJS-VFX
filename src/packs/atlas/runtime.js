import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {atlas} from './pack.js'
import {isolate} from './mini.js'
import {shapes} from './windows.js'
import {brush} from './brush.js'
import {painters as flight} from './flight.js'
import {painters as fields} from './fields.js'
import {painters as air} from './air.js'
import {painters as impacts} from './impacts.js'

export const painters={flight,fields,air,impacts}

export function render(group,r){
  const study=atlas[r.variant??0]
  const draw=painters[study.family][study.paint]
  const frame=brush(group,r,r.mini??shapes[r.variant??0])
  const layer=r.mini?isolate(frame,r.mini):frame
  return (seconds,wx=0,wz=0)=>{
    const t=Math.max(0,Math.min(1,seconds/(r.duration||3)))
    const start=r.miniFrom??0,end=r.miniTo??1
    const phase=start+(end-start)*t
    frame.begin(t,wx,wz,1,phase)
    if(t>0&&t<1)draw(layer,phase,study)
    frame.end()
  }
}

function frame(s,t){
  const {type,family,paint}=atlas[s.variant??0]
  const ground=['meadow','wake','bank','lens','dunes','venom'].includes(paint)||type==='ground-mark'||type==='seal'||type==='growth'
  const elevation=ground?.65:type==='slash'||type==='trail'?.45:family==='flight'?.21:.29
  const yaw=.21+(s.viewMode==='normal'?0:.26*Math.sin(t*5)*(s.travel??1))
  const y=ground?.78:1.55
  const d=(type==='projectile'?6.65:family==='impacts'?8.55:7.45)*Math.max(1,s.girth??1,s.stretch??1)
  const radius=d*Math.cos(elevation)
  return {eye:[radius*Math.sin(yaw),y+d*Math.sin(elevation),radius*Math.cos(yaw)],
    aim:[0,y,0],lens:42,bank:0,rush:0,half:d*Math.tan(21*Math.PI/180),fitAspect:1.28}
}
const camera={story:true,rail:true,frame,overview:s=>frame(s,0),shots:s=>s.phases??[[0,'Establish']],cuts:()=>[]}
export default definePackRuntime({key:'atlas',kinds:[defineRuntime({kind:'atlas',render,camera,loopRestart:true})]})
