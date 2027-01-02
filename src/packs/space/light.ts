import * as T from 'three'
import {mulberry32} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import {disposeTree} from '../../core/dispose.js'

export const cell=value=>({value})
export const dimensions=(opts,base,minimum)=>{
  const fraction=opts.quality==='eco'||opts.lod>=2?.29:opts.lod===1?.64:1
  return Math.max(minimum,Math.round(base*fraction*(opts.density??1)))
}
export const common=`
  uniform vec3 ink,hue,pearl;
  uniform float seconds,age,seed,strength,unitSize;
`
export const textureLight=`
  vec3 radiance(float f){
    return mix(mix(ink,hue,smoothstep(.02,.55,f)),pearl,smoothstep(.64,1.3,f));
  }
`

export function lanes(count,seed){
  const next=mulberry32(seed),values=[]
  for(let i=0;i<count;i++)values.push(i,next(),next(),next())
  return new T.InstancedBufferAttribute(new Float32Array(values),4)
}

// A single strip is repeated by the GPU. Its longitudinal coordinate is 0..1,
// and the second coordinate is the signed distance from the ribbon spine.
export function strips(count,steps,seed){
  const g=new T.InstancedBufferGeometry(),pos=[],indices=[]
  for(let i=0;i<=steps;i++){
    pos.push(i/steps,-1,0,i/steps,1,0)
    const v=i*2
    if(i<steps)indices.push(v,v+1,v+2,v+2,v+1,v+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('lane',lanes(count,seed))
  g.setIndex(indices)
  g.instanceCount=count
  return g
}

export function lights(owner,opts,recipe){
  const {seed=recipe.id,scale=1,colors=recipe.colors}=opts
  const group=new T.Group()
  group.name=recipe.short
  owner.add(group)
  const uniforms:Record<string,import('three').IUniform>={ink:cell(new T.Color()),hue:cell(new T.Color()),pearl:cell(new T.Color()),
    seconds:cell(0),age:cell(-1),seed:cell((seed%9007)*.213),strength:cell(1),unitSize:cell(scale)}
  const recolor=swatches=>{
    uniforms.ink.value.set(swatches[0])
    uniforms.hue.value.set(swatches[1])
    uniforms.pearl.value.set(swatches[2])
  }
  recolor(colors)
  function add(name,geometry,vertex,fragment,order=10,patch={}){
    const material=fxMaterial({uniforms,vertex:common+vertex,fragment:common+textureLight+fragment,
      ...(opts.path?{defines:{MOVING_LAUNCHER:1}}:{}),
      chunks:['sat','ridge','sq','tau','polar','rot','hash21_a','n2'],transparent:true,side:T.DoubleSide,
      forceSinglePass:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,...patch})
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.renderOrder=order
    mesh.frustumCulled=false
    group.add(mesh)
    return mesh
  }
  const time=(elapsed,hit)=>{
    uniforms.seconds.value=elapsed
    uniforms.age.value=hit
  }
  return {group,uniforms,add,time,recolor,dispose:()=>disposeTree(group),seed,options:opts}
}
