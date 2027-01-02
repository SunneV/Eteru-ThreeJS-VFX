import * as T from 'three'
import {compileShaderPair} from '../../core/material.js'
import {common} from '../../packs/space/light.js'
import {limits} from './command.js'

// Batch the additive layers common to weapon and shield impacts.
// A wave has two lanes per contact. Keep each strip's own delayed clock,
// seed, normal and colour while reusing the catalog shader's calculations.
const attributes=['lane','siteClock','axisSize','acrossSeed','profile','darkDelay','lightGain','coreEcho']
const stride=attributes.length*4+2
const frameCount=1+limits.attackers[1]+limits.defenders[1]
const varying='varying vec3 plume;',main='void main(){',impulse='uniform vec4 impulse;'
const inputs=`
  attribute vec4 siteClock,axisSize,acrossSeed,profile,darkDelay,lightGain,coreEcho;
  attribute vec2 sourceFrame;
  uniform mat4 impactView[${frameCount}];
  #define modelViewMatrix impactView[int(sourceFrame.x)]
  #define siteOf(slot) siteClock.xyz
  #define normalOf(slot) axisSize.xyz
  #define since siteClock.w
  #define shockSize axisSize.w
  #define across acrossSeed.xyz
  #define seed acrossSeed.w
  #define delay darkDelay.w
  #define counterwave coreEcho.w
  #define count sourceFrame.y
`
const setup=`
  void main(){
    impulse=profile;
    ink=darkDelay.rgb;
    hue=lightGain.rgb;
    pearl=coreEcho.rgb;
    strength=lightGain.w;
`
function stripMaterial(source,views){
  // Flat interpolation keeps the original per-draw constants unchanged
  // even when a ring crosses the near plane.
  const link=(code,stage)=>code
    .replace(common,`flat ${stage} vec3 ink,hue,pearl; flat ${stage} float strength;\n`)
    .replace(impulse,`flat ${stage} vec4 impulse;`)
  const shader=compileShaderPair({
    vertex:link(source.vertexShader,'out')
      .replace(varying,`${varying}\n${inputs}`)
      .replace(main,setup),
    fragment:link(source.fragmentShader,'in'),colorspace:false
  })
  const material=source.clone()
  material.uniforms={impactView:{value:views}}
  material.defines={}
  material.vertexShader=shader.vertexShader
  material.fragmentShader=shader.fragmentShader
  material.userData.fxShaderKey=shader.key
  return material
}

function writeStrip(data,offset,{mesh,frame},perShot){
  const u=mesh.material.uniforms
  const lanes=mesh.geometry.attributes.lane.array
  const single=u.count.value===1
  for(let i=0;i<lanes.length;i+=4){
    // Fragment strips alternate between shots. Other layers are stored
    // contiguously by shot in their original instance buffer.
    const slot=perShot?Math.floor(lanes[i]/perShot):lanes[i]%u.count.value
    const site=single?u.epicentre.value:u.shockSites.value[slot]
    const axis=single?u.outward.value:u.shockNormals.value[slot]
    for(let k=0;k<4;k++)data[offset+k]=lanes[i+k]
    site.toArray(data,offset+4)
    data[offset+7]=u.since.value
    axis.toArray(data,offset+8)
    data[offset+11]=u.shockSize.value
    u.across.value.toArray(data,offset+12)
    data[offset+15]=u.seed.value
    u.impulse.value.toArray(data,offset+16)
    u.ink.value.toArray(data,offset+20)
    data[offset+23]=u.delay.value
    u.hue.value.toArray(data,offset+24)
    data[offset+27]=u.strength.value
    u.pearl.value.toArray(data,offset+28)
    data[offset+31]=u.counterwave.value
    data[offset+32]=frame
    data[offset+33]=u.count.value
    offset+=stride
  }
  return offset
}

function visible(mesh,group){
  for(let o=mesh;o!==group;o=o.parent)if(!o.visible)return false
  return true
}

function layer(group,sources,perShot,views,prepare){
  const first=sources[0].mesh
  const geometry=first.geometry.clone()
  const capacity=sources.reduce((sum,s)=>sum+s.mesh.geometry.instanceCount,0)
  const stream=new T.InstancedInterleavedBuffer(new Float32Array(stride*capacity),stride)
  stream.setUsage(T.DynamicDrawUsage)
  attributes.forEach((name,i)=>geometry.setAttribute(name,new T.InterleavedBufferAttribute(stream,4,i*4)))
  geometry.setAttribute('sourceFrame',new T.InterleavedBufferAttribute(stream,2,stride-2))
  const batch=new T.Mesh(geometry,stripMaterial(first.material,views))
  batch.name='Fleet · '+first.name
  batch.renderOrder=first.renderOrder
  batch.onBeforeRender=prepare
  group.add(batch)
  const active=new Array(sources.length)
  let live=0
  const range={start:0,count:0}
  // Culling is view-dependent. Compact only the lanes accepted by the
  // original bounds, preserving the lane order within each source.
  batch.intersectsFrustum=frustum=>{
    let offset=0
    for(let i=0;i<live;i++){
      const source=active[i]
      if(source.mesh.intersectsFrustum(frustum))offset=writeStrip(stream.array,offset,source,perShot)
    }
    geometry.instanceCount=offset/stride
    if(offset){
      range.count=offset
      stream.updateRanges[0]=range
      stream.needsUpdate=true
    }
    return offset!==0
  }
  return ()=>{
    live=0
    for(let i=0;i<sources.length;i++){
      const {mesh}=sources[i]
      if(visible(mesh,group))active[live++]=sources[i]
      // The effect owns and resets its source mesh on every update.
      mesh.visible=false
    }
    batch.visible=live>0
  }
}

// A future effect with a different layout or shading keeps its own draw.
// Validate the shader interface once, before hiding any source meshes.
function compatible(sources){
  if(!sources.length)return false
  const {geometry,material}=sources[0].mesh
  const {vertexShader,fragmentShader}=material
  if(![common,varying,main,impulse].every(marker=>vertexShader.includes(marker))||
     !fragmentShader.includes(common))return false
  return sources.every(({mesh})=>mesh.material.blending===T.AdditiveBlending&&
    mesh.material.vertexShader===vertexShader&&mesh.material.fragmentShader===fragmentShader&&
    mesh.geometry.attributes.position.count===geometry.attributes.position.count&&
    mesh.geometry.attributes.lane?.count===mesh.geometry.instanceCount)
}

export function fleetImpacts(group,actors){
  const frames=[group,...actors.map(a=>a.group)]
  const views=Array.from({length:frameCount},()=>new T.Matrix4())
  // Keep the original local coordinate systems. Applying the camera here
  // gives the exact Three.js model-view matrix, including bank and recoil.
  function prepare(renderer,scene,camera){
    for(let i=0;i<frames.length;i++)views[i].multiplyMatrices(camera.matrixWorldInverse,frames[i].matrixWorld)
  }
  const layers=new Map([['Contact star',[]],['Pressure waves',[]],['Expanding fragments',[]]])
  group.traverse(mesh=>{
    const sources=layers.get(mesh.name)
    if(!sources)return
    let owner=mesh.parent
    while(owner!==group&&owner.parent!==group)owner=owner.parent
    sources.push({mesh,frame:Math.max(0,frames.indexOf(owner))})
  })
  for(const sources of layers.values())if(!compatible(sources))return null
  const flash=layer(group,layers.get('Contact star'),1,views,prepare)
  const wave=layer(group,layers.get('Pressure waves'),2,views,prepare)
  const sparks=layer(group,layers.get('Expanding fragments'),0,views,prepare)
  return ()=>{flash();wave();sparks()}
}
