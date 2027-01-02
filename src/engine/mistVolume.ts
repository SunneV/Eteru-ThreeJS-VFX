import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {cellVertex,composite,lattice} from './mistComposite.js'

// Use the film pass's depth buffer to end each ray at the nearest opaque
// surface. Keep the linear result for bloom and the selected look.
export function mistVolume(renderer,quality,triangle,grid,glow,shade){
  // Source-only callers have no invalidation signal and always redraw.
  const {fragment=shade,revision}=shade
  const u=value=>({value})
  const limit=Math.floor(renderer.capabilities.maxTextureSize/grid.layers.value)
  const resolution=Math.min(limit,shade.resolution??grid.cells.value*1.5)
  // The scene grid is square. Combat spans twice as many cells along X.
  const width=grid.width??grid.span,columns=u(resolution)
  const banks=new T.WebGLRenderTarget(resolution,resolution*grid.layers.value,{type:T.HalfFloatType,depthBuffer:false})
  const grain=new T.WebGLRenderTarget(256,256,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,depthBuffer:false})
  const view=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  // Adaptive scenes can lower the sample count without replacing GPU targets.
  const maxSteps=quality==='eco'?9:quality==='ultra'?24:16
  const data={mistSteps:u(maxSteps),mistLow:u(new T.Vector3(.082,.15,.195)),mistHigh:u(new T.Vector3(.39,.55,.65)),mistOrigin:u(new T.Vector2(0,0)),
    ...grid,width,glow:u(glow),resolution:u(resolution),frame:u(null),depthMap:u(null),banks:u(banks.texture),grain:u(grain.texture),
    worldFromClip:u(new T.Matrix4()),eye:u(new T.Vector3()),inverseSize:u(new T.Vector2())}
  const common={vertex:cellVertex,depthTest:false,depthWrite:false,blending:T.NoBlending}
  const grainPass=fxMaterial({...common,fragment:lattice,fragmentChunks:['hash21_a'],colorspace:false})
  const density=fxMaterial({...common,uniforms:{...grid,columns,resolution:data.resolution},fragment,
    fragmentChunks:['hash21_a','noise2d','fbm3'],colorspace:false})
  const shadeVolume=fxMaterial({...common,uniforms:data,fragment:composite,
    defines:{STEPS:maxSteps,SINGLE_BANK:grid.layers.value===1,LOCAL_LIGHTS:!!grid.mistLights,GROUND_FLOW:!!grid.olderTrace,
      ...(grid.lamps?{LAMPS:grid.lamps.value.length}:{})}})
  const quad=new T.Mesh(triangle,density)
  quad.frustumCulled=false
  // Density belongs to the simulated world. Reproject it for every camera
  // and depth buffer, but rebuild it only when its owner changes the grid.
  let ready=false,lastRevision
  function restore(){
    ready=false
    lastRevision=undefined
  }
  renderer.domElement?.addEventListener?.('webglcontextrestored',restore)
  function apply(frame,lens){
    if(!ready){
      quad.material=grainPass
      renderer.setRenderTarget(grain)
      renderer.render(quad,camera)
      ready=true
    }
    view.setSize(frame.width,frame.height)
    columns.value=Math.round(resolution*width.value/grid.span.value)
    const rows=resolution*grid.layers.value
    const next=revision?.()
    if(next===undefined||next!==lastRevision||columns.value!==banks.width||rows!==banks.height){
      banks.setSize(columns.value,rows)
      quad.material=density
      renderer.setRenderTarget(banks)
      renderer.render(quad,camera)
      lastRevision=next
    }
    data.frame.value=frame.texture
    data.depthMap.value=frame.depthTexture
    data.worldFromClip.value.multiplyMatrices(lens.matrixWorld,lens.projectionMatrixInverse)
    data.eye.value.setFromMatrixPosition(lens.matrixWorld)
    data.inverseSize.value.set(1/frame.width,1/frame.height)
    quad.material=shadeVolume
    renderer.setRenderTarget(view)
    renderer.render(quad,camera)
    return view
  }
  function dispose(){
    renderer.domElement?.removeEventListener?.('webglcontextrestored',restore)
    for(const obj of [banks,view,density,shadeVolume,grainPass,grain])obj.dispose()
  }
  return {apply,dispose}
}
