import * as T from 'three'
import {lcg} from '../core/rng.js'
import {fxMaterial} from '../core/material.js'
import {instancedPlane} from '../core/geometry/instanced.js'
import {celestialPaths,extensionTools} from './celestia/paths.js'
import {cues} from './celestia/cues.js'
import {etchedRibbon,plainRibbon,residue} from './celestia/shaders.js'

const {min,max}=Math

function paint(score,paths,extension){
  let extras
  score.forEach((name,key)=>{
    paths.select(key)
    if(typeof name==='string'&&Object.hasOwn(cues,name)){
      cues[name](paths.tools,name)
      return
    }
    extras??=extensionTools(paths.tools)
    if(!extension||!extension(name,{...extras,key}))throw Error('Unknown celestial cue '+name)
  })
}

function anchors(dust,random,budget){
  const seeds=new Float32Array(budget*4),origins=new Float32Array(budget*4),links=new Float32Array(budget*4)
  for(let i=0;i<budget;i++){
    const j=Math.floor(random()*dust.length/8)*8
    for(let k=0;k<4;k++){seeds[4*i+k]=random();origins[4*i+k]=dust[j+k];links[4*i+k]=dust[j+k+4]}
  }
  return instancedPlane({count:budget,attributes:{seed4:[seeds,4],origin4:[origins,4],anchor4:[links,4]}})
}

function batch(group,uniforms,geometry,shaders,order,add=false){
  const material=fxMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    blending:add?T.AdditiveBlending:T.NormalBlending,chunks:['sat','hash21_i'],...shaders
  })
  const part=new T.Mesh(geometry,material)
  part.frustumCulled=false;part.renderOrder=order;group.add(part)
}

// Tessellate only on creation or LOD changes. Wind-driven residue follows
// the same moving wings, projectiles and gates as the ribbons beneath it.
export function celestia(group,r,extension,{fallback,school=0}={}){
  const score=r.score||fallback()[r.variant||0].score
  const style={cinematic:0,natural:1,stylized:2,toon:3}[r.style]??0
  const lod=max(0,min(3,r.lod||0)),quality=[1,.77,.53,.32][lod]*(style===3?.8:1)
  const detail=lod<2&&style<2
  const random=lcg(r.seed||r.id||3101)
  const d=r.density??1,v=x=>({value:x})
  const [ink,mid,tip]=r.colors.map(col=>v(new T.Color(col)))
  const uniforms={ink,mid,tip,clock:v(0),phase:v(0),drift:v(new T.Vector2()),theme:v(school),
    style:v(style),turbo:v(r.turbulence??1),sustain:v(r.loop?1:0),load:v(min(1.3,d))}
  const paths=celestialPaths({lod,quality,random})
  paint(score,paths,extension)
  batch(group,uniforms,paths.ribbon.finish(),detail?etchedRibbon:plainRibbon,7)
  const budget=Math.floor((style===0?1024:style===3?346:612)*max(.12,d)*quality)
  batch(group,uniforms,anchors(paths.dust,random,budget),residue,9,style!==3)
  return (time,wx=0,wz=0)=>{
    const u=time/max(.02,r.duration)
    uniforms.phase.value=r.loop?u%1:min(1,u)
    uniforms.clock.value=time*(style===1?.79:1)
    uniforms.drift.value.set(wx,wz)
  }
}
