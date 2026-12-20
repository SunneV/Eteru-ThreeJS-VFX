import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {cellVertex,composite,lattice} from './mistComposite.js'

// Use the film pass's depth buffer to end each ray at the nearest opaque
// surface. Keep the linear result for bloom and the selected look.
export function mistVolume(renderer,quality,triangle,grid,glow,shade){
  const u=value=>({value})
  const limit=Math.floor(renderer.capabilities.maxTextureSize/grid.layers.value)
  const resolution=Math.min(limit,grid.cells.value*1.5)
  // Scene mist remains square. Combat can change range between attacks
  // while keeping the same density per metre and all eight vertical slices.
  const width=grid.width??grid.span,columns=u(resolution)
  const banks=new T.WebGLRenderTarget(resolution,resolution*grid.layers.value,{type:T.HalfFloatType,depthBuffer:false})
  const grain=new T.WebGLRenderTarget(256,256,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,depthBuffer:false})
  const view=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const data={mistLow:u(new T.Vector3(.082,.15,.195)),mistHigh:u(new T.Vector3(.39,.55,.65)),
    ...grid,width,glow:u(glow),resolution:u(resolution),frame:u(null),depthMap:u(null),banks:u(banks.texture),grain:u(grain.texture),
    worldFromClip:u(new T.Matrix4()),eye:u(new T.Vector3()),inverseSize:u(new T.Vector2())}
  const common={vertex:cellVertex,depthTest:false,depthWrite:false,blending:T.NoBlending}
  const grainPass=fxMaterial({...common,fragment:lattice,fragmentChunks:['hash21_a'],colorspace:false})
  const density=fxMaterial({...common,uniforms:{...grid,columns,resolution:data.resolution},fragment:shade,
    fragmentChunks:['hash21_a','noise2d','fbm3'],colorspace:false})
  const shadeVolume=fxMaterial({...common,uniforms:data,fragment:composite,
    defines:{STEPS:quality==='eco'?9:quality==='ultra'?24:16,SINGLE_BANK:grid.layers.value===1}})
  const quad=new T.Mesh(triangle,density)
  quad.frustumCulled=false
  let ready=false
  function apply(frame,lens){
    if(!ready){
      quad.material=grainPass
      renderer.setRenderTarget(grain)
      renderer.render(quad,camera)
      ready=true
    }
    view.setSize(frame.width,frame.height)
    columns.value=Math.round(resolution*width.value/grid.span.value)
    banks.setSize(columns.value,resolution*grid.layers.value)
    data.frame.value=frame.texture
    data.depthMap.value=frame.depthTexture
    data.worldFromClip.value.multiplyMatrices(lens.matrixWorld,lens.projectionMatrixInverse)
    data.eye.value.setFromMatrixPosition(lens.matrixWorld)
    data.inverseSize.value.set(1/frame.width,1/frame.height)
    quad.material=density
    renderer.setRenderTarget(banks)
    renderer.render(quad,camera)
    quad.material=shadeVolume
    renderer.setRenderTarget(view)
    renderer.render(quad,camera)
    return view
  }
  function dispose(){
    for(const obj of [banks,view,density,shadeVolume,grainPass,grain])obj.dispose()
  }
  return {apply,dispose}
}
