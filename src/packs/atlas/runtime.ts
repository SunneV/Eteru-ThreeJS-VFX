import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {atlasTime} from './timing.js'
import {atlas} from './pack.js'
import {isolate} from './mini.js'
import {shapes} from './windows.js'
import {createRoses} from './roses.js'
import {stardust} from './stardust.js'
import {starCamera} from './starCamera.js'
import {pointerTrack} from './pointer.js'
import {brush} from './brush.js'
import {painters as flight} from './flight.js'
import {painters as fields,installFields} from './fields.js'
import {painters as air} from './air.js'
import {painters as impacts} from './impacts.js'

export const painters={flight,fields,air,impacts}
const groundPaints=new Set(['meadow','wake','bank','lens','dunes','venom'])
const widePaints=new Set([
  'mountain','sword','slag','quills','rime','squall','march','cascade','nails',
  'sovereign','fetters','festival','avalanche','breaker','tremor','wake','deflect'
])

export function render(group,r){
  const study=atlas[r.variant??0]
  if(study.paint==='roses'&&!r.mini){
    const roses=createRoses(group,r)
    return (seconds,wx,wz)=>roses(Math.max(0,Math.min(1,seconds/(r.duration||3))),wx,wz)
  }
  const draw=painters[study.family][study.paint]
  const frame=brush(group,r,r.mini??shapes[r.variant??0])
  const field=!r.mini&&study.family==='fields'?installFields(group,r,study):null
  const stars=study.paint==='crucible'&&!r.mini?stardust(group,r,frame.rand):null
  const steer=!r.mini&&(study.paint==='wake'||study.paint==='deflect')?pointerTrack(group,frame,study.paint==='wake'):null
  const layer=r.mini?isolate(frame,r.mini):frame
  return (seconds,wx=0,wz=0)=>{
    const t=Math.max(0,Math.min(1,seconds/(r.duration||3)))
    const start=r.miniFrom??0,end=r.miniTo??1
    const phase=r.mini?start+(end-start)*t:atlasTime(study,t)
    steer?.(seconds)
    frame.begin(t,wx,wz,1,phase,stars?.01:.06)
    if(t>0&&t<1)draw(layer,phase,study)
    frame.end()
    stars?.(phase*21,wx,wz)
    field?.(phase,wx,wz)
  }
}

function frame(s,t){
  const {type,family,paint}=atlas[s.variant??0]
  if(paint==='crucible'&&!s.mini)return starCamera(s,t)
  const ground=groundPaints.has(paint)||type==='ground-mark'||type==='seal'||type==='growth'
  const elevation=paint==='furrows'?.39:paint==='roses'?.58:ground?.65:type==='slash'||type==='trail'?.45:family==='flight'?.24:family==='impacts'?.36:.29
  const yaw=(paint==='furrows'?-.75:.21)+(s.viewMode==='normal'?0:.26*Math.sin(t*(paint==='roses'?2*Math.PI:5))*(s.travel??1))
  const y=paint==='festival'?2.17:paint==='breaker'||paint==='tremor'?1.02:paint==='roses'?1.57:paint==='furrows'?1.04:ground?.78:1.55
  const wide=widePaints.has(paint)
  const d=(paint==='roses'?6.45:paint==='furrows'?8.1:wide?9.25:type==='projectile'?6.2:family==='impacts'?7.75:family==='flight'?6.6:6.96)*Math.max(1,s.girth??1,s.stretch??1)
  const radius=d*Math.cos(elevation)
  const x=paint==='furrows'?-.75*(1-t)**2:0
  return {eye:[x+radius*Math.sin(yaw),y+d*Math.sin(elevation),radius*Math.cos(yaw)],
    aim:[x,y,0],lens:42,bank:0,rush:0,half:d*Math.tan(21*Math.PI/180),fitAspect:1.28}
}
const camera={story:true,rail:true,frame,overview:s=>frame({...s,travel:0},0),shots:s=>s.phases??[[0,'Establish']],cuts:()=>[]}
export default definePackRuntime({key:'atlas',kinds:[defineRuntime({kind:'atlas',render,camera,loopRestart:true})]})
