// World-locked fluid mist. The combat pressure solver and depth composite
// are shared with the gallery. Survival scrolls the grid and streams forces.
import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {overwrite} from '../engine/overwrite.js'
import {mistVolume} from '../engine/mistVolume.js'
import * as shader from '../combat/mistShaders.js'
import {arcInlet} from './mistArcs.js'
import {createMistHistory} from './mistHistory.js'
import {boundary,createMistTerrain,passageField} from './mistTerrain.js'
import {initial,advect,trace,shade,swirlInlet} from './mistShaders.js'

const SPAN=48,LAYERS=4,SPACING=.44,STRETCH=.14
const TICK=1/30,MAX_TICKS=2
// Metres of one cell and samples along a ray. The solver writes its whole
// atlas several times per tick: on a phone that was ten times the pixels of
// the picture itself, and half of all shader work.
export const MIST_DETAIL={desk:{cell:.1,steps:[8,12,16]},phone:{cell:.2,steps:[6,9,12]}}
const NOISE=['hash21_a','noise2d','fbm3']
const heightAt=i=>(i+.5)*SPACING+STRETCH*Math.max(0,i-2)**2
const uniform=value=>({value})
const passage='float passage(vec2 origin,vec2 p,float h,float y);\n'

function disabledMist(){
  return {
    supported:false,atmosphere:null,
    emitActor(){},emitBlade(){},emitArc(){},emitRotor(){},emitImpulse(){},emitField(){},emitProjectile(){},emitLight(){},
    onImpulse(){},setLod(){},step(){},reset(){},dispose(){}
  }
}

export function createSurvivalFluidMist(renderer,{cell,steps}=MIST_DETAIL.desk){
  const ext=renderer.extensions
  if(!ext?.has('EXT_color_buffer_float')&&!ext?.has('EXT_color_buffer_half_float'))return disabledMist()

  const samples=Math.min(Math.floor(renderer.capabilities.maxTextureSize/LAYERS),Math.round(SPAN/cell))
  const cells=samples
  const cellSize=SPAN/cells
  const targets=[]
  function target(width=cells,height=cells*LAYERS){
    const rt=new T.WebGLRenderTarget(width,height,{
      type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false,
      minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
    })
    targets.push(rt)
    return rt
  }

  const forces=target(),air=target(),pressure=[target(),target()]
  // One detailed tracer plane follows the column instead of four more
  // high-resolution velocity grids. Reuse its buffers across LOD changes.
  const heights=Float32Array.from({length:LAYERS},(_,i)=>heightAt(i))

  const terrain=createMistTerrain(cellSize,heights)
  let owner=null
  const u={
    ...terrain.uniforms,span:uniform(SPAN),width:uniform(SPAN),
    layers:uniform(LAYERS),cells:uniform(cells),dt:uniform(TICK),clock:uniform(0),
    field:uniform(null),forces:uniform(forces.texture),unprojected:uniform(air.texture),
    strength:uniform(1),uShift:uniform(null),uOrigin:uniform(null),
    lastTrace:uniform(null),seedTrace:uniform(0),samples:uniform(samples)
  }

  const history=createMistHistory(heights,u,target)
  const {geometry}=history
  let bank=history.play
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const triangle=new T.BufferGeometry()
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const materials=[]
  const grid=shader.mistGrid(boundary)
  function pass(fragment,fragmentChunks?){
    const material=fxMaterial({
      uniforms:u,vertex:shader.cellVertex,fragment:grid+fragment,fragmentChunks,
      colorspace:false,depthTest:false,depthWrite:false,blending:T.NoBlending
    })
    materials.push(material)
    return material
  }
  const initMat=pass(initial,NOISE),advectMat=pass(advect,NOISE),traceMat=pass(trace,NOISE)
  const divMat=pass(shader.divergence),relaxMat=pass(shader.relax)
  // Replenish rotation lost to interpolation, with a gentler correction
  // near stationary air and at very high spin so the wake dies out.
  const projectMat=pass(shader.mistProjection('(4.2+5.4*smoothstep(.04,.44,abs(c.z))/(1.+.27*abs(c.z)))'))
  const quad=new T.Mesh(triangle,initMat)
  quad.frustumCulled=false
  const sourceMat=fxMaterial({
    uniforms:u,vertex:shader.sourceVertex,fragment:passage+shader.mistSourceFragment(arcInlet)+passageField+swirlInlet,fragmentChunks:NOISE,
    colorspace:false,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation
  })
  const sourceMesh=new T.Mesh(geometry,sourceMat)
  sourceMesh.frustumCulled=false

  const draw={
    mistLights:uniform(null),lightsOn:uniform(0),
    span:u.span,width:u.width,cells:u.cells,layers:u.layers,
    vertical:uniform(new T.Vector4(SPACING,STRETCH,heightAt(2),heightAt(LAYERS-1))),
    older:uniform(null),newer:uniform(null),phase:uniform(0),clock:uniform(0),
    uOrigin:u.uOrigin,mistOrigin:u.uOrigin,uShift:u.uShift,
    olderTrace:uniform(null),newerTrace:uniform(null),traceWeight:uniform(0),
    mistSteps:uniform(steps[2]),mistLook:uniform(new T.Vector3(1.42,.78,.2))
  }
  let revision=0,iterations=3
  const volume=mistVolume(renderer,'auto',triangle,draw,new T.Color('#ffb575'),{fragment:shade,resolution:samples,revision:()=>revision})
  const savedBg=new T.Color()
  const localLens={matrixWorld:new T.Matrix4(),projectionMatrixInverse:null}
  const atmosphere={
    apply(frame,lens){
      if(!bank.initialized)return frame
      // Only localize the world matrix. A full camera copy would also
      // duplicate children and allocate a new projection every frame.
      const m=localLens.matrixWorld.copy(lens.matrixWorld).elements
      m[12]-=bank.origin.x
      m[14]-=bank.origin.y
      localLens.projectionMatrixInverse=lens.projectionMatrixInverse
      return volume.apply(frame,localLens)
    }
  }

  let disposed=false
  function moveGrid(x,z){
    const {origin,shift}=bank
    const nextX=Math.round(x/cellSize),nextZ=Math.round(z/cellSize)
    shift.set(nextX-Math.round(origin.x/cellSize),nextZ-Math.round(origin.y/cellSize))
    origin.set(nextX*cellSize,nextZ*cellSize)
    terrain.update(owner,origin)
  }

  function runPass(material,out,src?){
    u.field.value=src?.texture??null
    quad.material=material
    renderer.setRenderTarget(out)
    overwrite(renderer)
    renderer.render(quad,ortho)
  }

  function transport(){
    if(iterations===1)return
    const {priorTrace,nextTrace,newer,olderTrace}=bank
    u.seedTrace.value=olderTrace?0:1
    u.lastTrace.value=priorTrace.texture
    runPass(traceMat,nextTrace,newer)
    bank.olderTrace=olderTrace?priorTrace.texture:nextTrace.texture
    bank.priorTrace=nextTrace
    bank.nextTrace=priorTrace
  }

  // Low detail draws no ground trace. Without this pass its shader would be
  // built in the middle of the first fight that raises the detail.
  let traceReady=false
  function warmTrace(){
    if(traceReady)return
    traceReady=true
    u.seedTrace.value=1
    u.lastTrace.value=bank.priorTrace.texture
    runPass(traceMat,bank.nextTrace,bank.newer)
  }

  function tick(px,pz,elapsed,from,to){
    moveGrid(px,pz)
    const {sources,origin,older,newer}=bank
    sources.flush(TICK,origin.x,origin.y,from,to)
    u.clock.value=elapsed
    renderer.setRenderTarget(forces)
    renderer.clear(true,false,false)
    if(geometry.instanceCount)renderer.render(sourceMesh,ortho)
    runPass(advectMat,air,newer)
    runPass(divMat,pressure[0],air)
    for(let i=0;i<iterations;i++)runPass(relaxMat,pressure[1-i%2],pressure[i%2])
    runPass(projectMat,older,pressure[iterations%2])
    bank.newer=older;bank.older=newer
    transport()
  }

  function bindHistory(){
    draw.lightsOn.value=bank.lighting.uniforms.lightsOn.value
    draw.mistLights.value=bank.lighting.uniforms.mistLights.value
    draw.older.value=bank.older.texture
    draw.newer.value=bank.newer.texture
    draw.olderTrace.value=bank.olderTrace
    draw.newerTrace.value=bank.olderTrace?bank.priorTrace.texture:null
    draw.traceWeight.value=bank.olderTrace?1:0
  }

  function simulate(ticks,px,pz,elapsed){
    const prior=renderer.getRenderTarget(),auto=renderer.autoClear
    const alpha=renderer.getClearAlpha(),shadows=renderer.shadowMap.needsUpdate
    renderer.getClearColor(savedBg)
    try{
      renderer.autoClear=false
      renderer.setClearColor(0,0)
      if(!bank.initialized){
        moveGrid(px,pz)
        bank.shift.set(0,0)
        u.clock.value=elapsed-bank.accumulator-ticks*TICK
        runPass(initMat,bank.newer)
        runPass(initMat,bank.older)
        if(iterations===1)warmTrace()
        transport()
        bank.initialized=true
      }
      for(let i=0;i<ticks;i++){
        tick(px,pz,elapsed-bank.accumulator-(ticks-i-1)*TICK,i/ticks,(i+1)/ticks)
      }
      bank.lighting.flush(renderer,ortho)
      bindHistory()
      if(ticks)revision++
    }finally{
      renderer.setRenderTarget(prior)
      renderer.setClearColor(savedBg,alpha)
      renderer.autoClear=auto
      renderer.shadowMap.needsUpdate=shadows
    }
  }

  function step(dt,px,pz,elapsed){
    if(disposed)return
    if(!Number.isFinite(dt+px+pz+elapsed)||dt<0)throw RangeError('Invalid mist timestep or origin')
    const accumulator=bank.accumulator+Math.min(MAX_TICKS*TICK,dt)
    const ticks=Math.min(MAX_TICKS,Math.floor(accumulator/TICK+1e-8))
    bank.accumulator=Math.max(0,accumulator-ticks*TICK)
    if(!bank.initialized||ticks||bank.lighting.pending)simulate(ticks,px,pz,elapsed)
    bank.sources.endFrame(ticks>0)
    const phase=bank.accumulator/TICK
    if(phase!==draw.phase.value||elapsed!==draw.clock.value)revision++
    draw.phase.value=phase
    draw.clock.value=bank.elapsed=elapsed
  }

  function setLod(level){
    const lod=T.MathUtils.clamp(Math.round(level),0,2)
    if(!Number.isFinite(lod))throw RangeError('Invalid mist LOD')
    if(iterations===1+lod)return
    draw.mistSteps.value=steps[lod]
    iterations=1+lod
    applyDetail(lod)
  }

  function applyDetail(lod){
    bank.sources.setLod(lod)
    bank.lighting.setLod(lod)
    if(lod===0&&bank.olderTrace){
      bank.olderTrace=null
      bindHistory()
      revision++
    }
  }

  function reset(mode?,state?){
    if(disposed)return
    owner=state
    bank=history.reset(mode,owner)
    u.uOrigin.value=bank.origin
    u.uShift.value=bank.shift
    draw.phase.value=bank.accumulator/TICK
    draw.clock.value=bank.elapsed
    applyDetail(iterations-1)
    bindHistory()
    revision++
  }
  reset()
  renderer.domElement?.addEventListener?.('webglcontextrestored',reset)

  function dispose(){
    if(disposed)return
    disposed=true
    bank.initialized=false
    renderer.domElement?.removeEventListener?.('webglcontextrestored',reset)
    volume.dispose()
    history.dispose()
    sourceMat.dispose()
    terrain.dispose()
    owner=null
    triangle.dispose()
    for(const material of materials)material.dispose()
    for(const rt of targets)rt.dispose()
  }

  // Grass consumes the same interpolated flow and light atlases as the
  // volume. Share uniform cells so a bank swap cannot leave a stale binding.
  const flow={older:draw.older,newer:draw.newer,phase:draw.phase,uShift:u.uShift,
    uOrigin:u.uOrigin,cells:u.cells,span:u.span,layers:u.layers,
    mistLights:draw.mistLights,lightsOn:draw.lightsOn}
  // Plants feel the same waves as the mist, at the same place.
  const heard=[],{emitImpulse:send}=history.emitters
  function emitImpulse(x,z,dx,dz,size?,peak?,bias?,turn?,time?){
    send(x,z,dx,dz,size,peak,bias,turn,time)
    for(const hear of heard)hear(x,z,dx,dz,size,peak,bias)
  }
  const onImpulse=hear=>heard.push(hear)
  return {supported:true,atmosphere,flow,...history.emitters,emitImpulse,onImpulse,setLod,step,reset,dispose}
}
