import {compression,impulseChart} from '../ballistics/compression.js'
import * as T from 'three'
import {shotPlan,hasTarget,guided,blades,LIMIT} from '../ballistics/plan.js'
import {makeField} from '../ballistics/field.js'
import {volleyBody} from '../ballistics/catalog.js'
import {volleyShaders} from './volleyShaders.js'
import {volleyBatch} from './volleyBatch.js'
import {drawMissile} from './volleyMissile.js'
import {drawGates,drawTrail,drawCharge} from './volleyTrails.js'

// Named missile designs, each available as a single cast or a formation.
// Every record is self-contained so a saved module can run without the catalogue.
export function volley(group,r){
  const variant=Math.max(0,Math.min(29,Math.trunc(r.variant??0)))
  const flight=shotPlan(r),guide=guided(r),guard=hasTarget(r)
  const chart=impulseChart(r,flight)
  const guardTick=guard?makeField(group,r,chart):null
  const body=volleyBody(r),{shape}=body
  const gates=blades(r),sword=gates&&body.native,ice=r.payload==='icicle',knife=r.payload==='dagger'
  const film=r.style==='cinematic', detail=film||r.style==='natural'
  const spin=['disk','star','crescent'].includes(shape),round=['orb','drop','stone','lava','shadow'].includes(shape)
  const stone=shape==='stone'||shape==='lava',electric=variant===10||variant===11
  const arrow=!sword&&(shape==='arrow'||shape==='bolt'), point=!spin&&!round
  const density=r.density??1
  const item=u=>({value:u})
  const color=r.colors||['#992300','#ff901c','#fff0ad']
  const params={clock:item(0),wind:item(new T.Vector2()),start:item(0),gap:item(0),number:item(1),formation:item(1),
    duration:item(3),chaos:item(r.turbulence??1),variant:item(variant),seed:item(((r.seed||r.id||1001)*.61803)%29),
    c0:item(new T.Color(color[0])),c1:item(new T.Color(color[1])),c2:item(new T.Color(color[2]))}
  const toon=r.style==='toon',paint=r.style==='stylized',natural=r.style==='natural'
  const shaders=volleyShaders(r,{guide,gates,film})
  const {layers,part}=volleyBatch(group,params,{guide,gates,chart,flight},shaders)
  const ctx={r,variant,guide,body,shape,gates,sword,ice,knife,film,detail,spin,round,stone,arrow,point,part,
    toon,paint,natural,electric,density,flight,guard}
  drawMissile(ctx)
  drawGates(ctx)
  drawTrail(ctx)
  drawCharge(ctx)
  compression(part,r,{guard,gates})
  const patterns=['fan','line','helix','rain','swarm','orbit']
  return (time,wx=0,wz=0)=>{
    const n=Math.max(1,Math.min(LIMIT,Math.round(r.count||1)))
    const length=Math.max(.16,r.duration||3)
    const interval=Math.min(.25,Math.max(0,r.interval||0))
    guardTick?.(time)
    params.number.value=n
    params.gap.value=interval
    params.clock.value=time
    params.duration.value=length
    params.formation.value=Math.max(0,patterns.indexOf(r.pattern))
    params.wind.value.set(wx,wz)
    for(const [mesh,per] of layers){
      mesh.visible=time>=0&&time<length&&(!mesh.userData.afterContact||time>=flight[0].hit)
      mesh.geometry.instanceCount=n*per
    }
  }
}
