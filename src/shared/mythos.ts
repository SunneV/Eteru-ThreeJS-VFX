import {lcg} from '../core/rng.js'
import {fxMaterial} from '../core/material.js'
import * as T from 'three'
import {instancedFromOwned} from '../core/geometry/instanced.js'
import {maskFragment,maskVertex,ridingMask} from './mythosMasks.js'
import {compileScore} from './mythosScore.js'
import {flightCode,scoreFlights} from './mythosFlights.js'
import {airborne,base,fragment,ribbon,crystal,spark} from './mythosShaders.js'

const plane=()=>new T.PlaneGeometry(2,2)

// Longitudinal bevels catch a glancing highlight as each shard tumbles.
function shardGeometry(lod,style){
  if(lod>=2||style>=2)return new T.OctahedronGeometry(1)
  const source=new T.LatheGeometry(
    [[0,-1],[.71,-.58],[.99,-.39],[.84,.47],[.69,.55],[0,1]].map(([x,y])=>new T.Vector2(x,y)),lod===0?8:6
  )
  const geo=source.toNonIndexed()
  source.dispose()
  geo.computeVertexNormals()
  return geo
}

// A score is compiled once to static strips, billboards and shard instances.
// Every vertex follows absolute time, so backward seeking costs no simulation.
// `hold`: moment and length of a pause that the caller puts into the time.
export function mythos(group,r,{fallback,culture=0,hold}:{culture?:number,fallback?:()=>{score:unknown}[],hold?:Parameters<typeof scoreFlights>[2]}={}){
  const {max,min}=Math
  const style=['cinematic','natural','stylized','toon'].indexOf(r.style),eco=r.quality==='eco'
  const {variant=0,score=fallback()[variant].score}=r
  const random=lcg(r.seed||r.id)
  const density=max(.1,min(1.7,r.density??1))*(eco?.67:1)
  const lod=min(3,max(eco?2:0,r.lod|0))
  const pathSegments=[r.quality==='ultra'?116:86,65,41,26][lod]
  const um=v=>({value:v})
  const baseUniforms={inscription:um(new T.Vector3(...(r.inscription||[5,.36,0]))),lod:um(lod),chrono:um(0),phase:um(0),wind:um(new T.Vector2()),turb:um(r.turbulence??1),
    dark:um(new T.Color(r.colors[0])),tint:um(new T.Color(r.colors[1])),light:um(new T.Color(r.colors[2])),
    style:um(style),jitter:um(random()*68),culture:um(culture)}
  const uniforms:typeof baseUniforms & {flown?:T.IUniform<number>}=baseUniforms
  function mesh(geo,vert,fs,order,add=true){
    const material=fxMaterial({uniforms,transparent:true,side:T.DoubleSide,
      chunks:['sat','rot','hash21_b'],
      vertex:base+vert,fragment:base+fragment+fs,
      blending:add&&style!==3?T.AdditiveBlending:T.NormalBlending,depthWrite:false,forceSinglePass:true})
    const part=new T.Mesh(geo,material)
    part.frustumCulled=false;part.renderOrder=order;group.add(part)
  }
  function many(create,items,vert,fs,order,add=true){
    if(!items.length)return
    const count=items.length/12
    const at0=new Float32Array(count*4),at1=new Float32Array(count*4),at2=new Float32Array(count*4)
    for(let i=0,j=0;i<items.length;i+=12,j+=4){
      for(let k=0;k<4;k++){
        at0[j+k]=items[i+k]
        at1[j+k]=items[i+k+4]
        at2[j+k]=items[i+k+8]
      }
    }
    const geo=instancedFromOwned(create(),count,{at0:[at0,4],at1:[at1,4],at2:[at2,4]})
    mesh(geo,'attribute vec4 at0,at1,at2;\n'+vert,fs,order,add)
  }
  const {stars,stones,masks,points,dirs,uvs,states,indices}=compileScore(score,{kind:r.kind,style,eco,pathSegments,density,random,seed:r.seed||r.id||1,hold})
  // Wings and loose feathers hang on masses worked out beforehand.
  const {list,uniforms:flown,clock}=scoreFlights(r,score,hold)
  const heavy=list.length&&airborne(flightCode(list,lod<2))
  if(heavy)Object.assign(uniforms,flown,{flown:um(0)})
  const beats=heavy&&list.some(f=>f.form==='wing')
  if(points.length){
    const geo=new T.BufferGeometry()
    geo.setIndex(indices)
    for(const [name,arr,dim] of [['position',points,3],['neighbour',dirs,3],['ribbon',uvs,4],['schedule',states,4]] as const)
      geo.setAttribute(name,new T.Float32BufferAttribute(arr,dim))
    const strip=heavy?heavy.ribbon:ribbon
    mesh(geo,strip.vertex,strip.fragment,9)
  }
  if(masks.length)many(plane,masks,beats?ridingMask(heavy.air):maskVertex,maskFragment(masks),4,false)
  many(()=>shardGeometry(lod,style),stones,crystal.vertex,crystal.fragment,6,false)
  many(plane,stars,(heavy?heavy.spark:spark).vertex,spark.fragment,11)
  return (time,wx=0,wz=0)=>{
    const t=time
    uniforms.chrono.value=t;uniforms.phase.value=Math.max(0,Math.min(1,t/r.duration))
    uniforms.wind.value.set(wx,wz)
    if(heavy)uniforms.flown.value=clock(uniforms.phase.value)
  }
}
