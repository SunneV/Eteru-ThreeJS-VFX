import * as T from 'three'
import {lcg} from '../core/rng.js'
import {fxMaterial} from '../core/material.js'
import {forceStage,frontierScore} from './forceScore.js'
import {mountCraft} from './frontier/craft.js'
import {frontierPrimitives} from './frontier/primitives.js'
import {frontierTools} from './frontier/tools.js'
import {frontierWakes} from './frontier/wakes.js'
import {rookWings} from './frontier/rook.js'
import {fineShaders,plainShaders} from './frontier/shaders.js'

const {max,min}=Math

function draw(group,uniforms,batch,shaders,{label,order,depthWrite=false}){
  if(!batch.index.length)return
  const geometry=batch.finish()
  const material=fxMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite,forceSinglePass:true,...shaders})
  const mesh=new T.Mesh(geometry,material)
  mesh.name=label;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
}

function compileScore(r,score,{prism,psy}){
  const variant=r.variant??(r.id-3001)
  const forged=!prism&&!psy,water=forged&&r.element==='Water'
  const hits=[],wards=[],strokes=[]
  const lod=max(0,min(3,r.lod|0)),ink=r.style==='toon',paint=r.style==='stylized',real=r.style==='natural'
  const fine=lod<2&&r.quality!=='eco'
  const quality=(r.density??1)*(ink?.56:paint?.74:real?.92:1)*(r.quality==='eco'?.72:1)
  const random=lcg(r.seed)
  const stage=forceStage()
  const context={variant,forged,water,prism,psy,lod,fine,quality,random,stage,hits,wards,strokes}
  const batches=frontierPrimitives(context)
  const tools=frontierTools(batches,context)
  const perform=score||frontierScore,rook=forged&&variant===89&&rookWings(r,context)
  perform(variant,rook?rook.tools(tools,batches.path):{...tools})
  if(rook)rook.finish(batches.puff)
  if(forged)frontierWakes(batches,tools.dust,{...context,element:r.element})
  return {batches,rook,fine,contacts:forged?{hits,wards,strokes}:null,real,ink,paint}
}

// Compile the score into three immutable batches. All passes share colours
// in linear RGB. Additive sparks go last, after grit and pressure trails.
export function frontier(group,r,score,{prism=false,psy=false}={}){
  const {batches,rook,fine,contacts,real,ink,paint}=compileScore(r,score,{prism,psy})
  const uniform=value=>({value})
  const [a,b,c]=r.colors.map(x=>new T.Color(x))
  const uniforms={dusk:uniform(a),accent:uniform(b),tip:uniform(c),gust:uniform(new T.Vector2()),time:uniform(0),phase:uniform(0),
    strength:uniform(r.turbulence??1),mode:uniform(real?0:ink?3:paint?2:1),family:uniform(prism?1:psy?2:0)}
  const shaders=fine?fineShaders:plainShaders
  const animateCraft=contacts&&mountCraft(group,r,uniforms,shaders.shared,contacts)
  draw(group,uniforms,batches.chips,shaders.chips,{label:'Frontier · material fragments',order:3,depthWrite:true})
  draw(group,uniforms,batches.lines,shaders.lines,{label:'Frontier · ribbons and chains',order:6})
  if(rook)draw(group,Object.assign(rook.uniforms,uniforms),rook.ribbon,shaders.winged(),{label:'Frontier · rook wings',order:5})
  draw(group,uniforms,batches.flecks,shaders.flecks,{label:'Frontier · pressure sparks and ash',order:8})
  return (time,wx=0,wz=0)=>{
    uniforms.time.value=time
    uniforms.phase.value=100*max(0,min(1,time/r.duration))
    if(animateCraft)animateCraft(uniforms.phase.value)
    if(rook)rook.update(uniforms.phase.value)
    uniforms.gust.value.set(wx,wz)
  }
}
