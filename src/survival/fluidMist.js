// Infinite world-locked 4-layer Navier-Stokes fluid mist for Eteru Survival.
// Matches src/combat/mist.js, src/combat/mistShaders.js, src/combat/mistForces.js
// and src/engine/mistVolume.js at full 'auto' volumetric quality.
import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {uploadPrefix} from '../combat/uploads.js'
import {mistVolume} from '../engine/mistVolume.js'
import * as shader from '../combat/mistShaders.js'

const SPAN=48
const WIDTH=48
const LAYERS=4
const SPACING=0.44
const STRETCH=0.14
const HZ=30
const MAX_FORCES=1024
const MAX_WAVES=16
const NOISE_CHUNKS=['hash21_a','noise2d','fbm3']

const mistHeightAt=i=>(i+0.5)*SPACING+STRETCH*Math.max(0,i-2)**2
const uniform=value=>({value})
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v

const scrollingInit=`
  uniform vec2 uOrigin;
  void main(){
    vec2 p=worldAt(cell())+uOrigin+layerId()*3.05;
    float n=fbm(p*.67)+.45*noise(p*2.7);
    gl_FragColor=vec4(.15+.09*sin(p.y),.08*cos(p.x),.12+.95*n,0.);
  }
`

// Exact src/combat/mistShaders.js advection shifted cleanly by integer grid cells.
const scrollingAdvect=`
  uniform sampler2D forces;
  uniform float heightScale;
  uniform vec2 uShift;
  uniform vec2 uOrigin;
  void main(){
    float layer=layerId();
    vec2 size=sizeXZ();
    vec2 p=cell();
    vec2 srcCell=p+uShift;
    vec2 world=worldAt(p)+uOrigin;
    float rest=.14+1.24*fbm((world-vec2(clock*.19,0.))*.63+layer*2.76);
    if(srcCell.x<0.5||srcCell.x>size.x-0.5||srcCell.y<0.5||srcCell.y>size.y-0.5){
      gl_FragColor=vec4(.21,.04,clamp(rest,.015,2.5),0.);
      return;
    }
    vec4 push=texture2D(forces,atlas(p,layer));
    vec2 wind=vec2(.21+.11*sin(world.y*.94+clock*.61+layer),.14*cos(world.x*.95-clock*.46));
    vec2 back=srcCell-readCell(srcCell).xy*dt*cells/span;
    vec4 old=readCell(back);
    float stepScale=dt*30.;
    float inertia=mix(.927,.969,smoothstep(0.,layers-1.,layer));
    vec4 above=texture2D(field,atlas(srcCell,min(layer+1.,layers-1.)));
    float coupling=smoothstep(.03,.46,above.w)*(1.-exp(-dt*5.4/heightScale));
    old.xy=mix(old.xy,above.xy,coupling);
    old.z=mix(old.z,above.z,coupling*.48);
    old.w+=max(0.,above.w-old.w)*coupling*.47;
    vec2 v=mix(wind,old.xy,pow(inertia,stepScale))+push.xy*stepScale;
    v*=min(1.,8.5/max(.001,length(v)));
    float mist=mix(rest,old.z,pow(.962,stepScale))-push.z*stepScale;
    float flash=old.w*pow(.9,stepScale)+push.w*stepScale;
    gl_FragColor=vec4(v,clamp(mist,.015,2.5),min(flash,2.4));
  }
`

// Exact src/combat/mistShaders.js shade function in world-locked coordinates.
const scrollingShade=`
  uniform sampler2D older,newer;
  uniform float phase,span,width,clock,resolution,columns,layers,cells;
  uniform vec2 uOrigin,uPrevShift;
  void main(){
    float layer=floor(gl_FragCoord.y/resolution);
    vec2 uv=vec2(gl_FragCoord.x/columns,mod(gl_FragCoord.y,resolution)/resolution);
    vec2 localP=(uv-.5)*vec2(width,span);
    vec2 p=localP+uOrigin;
    vec2 st=vec2(uv.x,(clamp(uv.y,.5/cells,1.-.5/cells)+layer)/layers);
    vec2 oldUv=uv+uPrevShift/vec2(cells*width/span,cells);
    vec2 oldSt=vec2(clamp(oldUv.x,.5/cells,1.-.5/cells),(clamp(oldUv.y,.5/cells,1.-.5/cells)+layer)/layers);
    vec4 oldAir=texture2D(older,oldSt);
    vec4 newAir=texture2D(newer,st);
    float inBounds=step(0.,oldUv.x)*step(oldUv.x,1.)*step(0.,oldUv.y)*step(oldUv.y,1.);
    vec4 air=mix(newAir,mix(oldAir,newAir,phase),inBounds);
    vec2 q=p-vec2(clock*.21,clock*.033)-.091*air.xy+layer*vec2(.43,-.35);
    float folds=fbm(q*.92+vec2(.22*sin(p.y+clock),.33*cos(p.x-clock*.42)));
    float wisps=noise(q*vec2(2.44,4.7)+folds*3.);
    float activity=smoothstep(.48,4.7,length(air.xy)+air.w*1.4);
    float lift=.31*(folds-.5)+.115*(air.z-1.)+(.15+.28*(wisps-.5))*activity;
    float mass=smoothstep(.4,1.2,air.z+1.08*(folds-.5)+.36*(wisps-.5))*min(air.z,1.64);
    vec2 margin=.5*vec2(width,span)-abs(localP);
    mass*=smoothstep(1.,7.5,min(margin.x,margin.y));
    gl_FragColor=vec4(lift,activity,mass,air.w);
  }
`

const sourcePassage='float passage(vec2 a,vec2 b,float h,float y){return 1.;}\n'

function makeSourceGeometry(){
  const plane=new T.PlaneGeometry()
  const geo=new T.InstancedBufferGeometry()
  geo.setIndex(plane.index)
  geo.setAttribute('position',plane.attributes.position)
  geo.setAttribute('uv',plane.attributes.uv)
  plane.dispose()
  for(const name of ['endpoints','motion','shape','limits','crest']){
    geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(MAX_FORCES*4),4).setUsage(T.DynamicDrawUsage))
  }
  geo.instanceCount=0
  return geo
}

export function createSurvivalFluidMist(renderer){
  const ext=renderer.extensions
  if(!ext?.has('EXT_color_buffer_float')&&!ext?.has('EXT_color_buffer_half_float')){
    return {
      supported:false,
      atmosphere:null,
      emitActor(){},
      emitBlade(){},
      emitImpulse(){},
      step(){},
      reset(){},
      dispose(){}
    }
  }

  const limit=Math.floor(renderer.capabilities.maxTextureSize/LAYERS)
  const CELLS=Math.min(limit,144)
  const cellSize=SPAN/CELLS
  const targets=[]
  function target(){
    const rt=new T.WebGLRenderTarget(CELLS,CELLS*LAYERS,{
      type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false,
      minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
    })
    targets.push(rt)
    return rt
  }

  // Open-air 1x1 boundary texture: z=255 means unconstrained fluid everywhere.
  const bData=new Uint8Array([128,128,255,0])
  const openBounds=new T.DataTexture(bData,1,1,T.RGBAFormat)
  openBounds.needsUpdate=true

  const forces=target()
  const air=target()
  const pressure=[target(),target()]
  let older=target()
  let newer=target()

  const heights=new Float32Array(LAYERS)
  for(let i=0;i<LAYERS;i++)heights[i]=mistHeightAt(i)

  const uShift=uniform(new T.Vector2(0,0))
  const uPrevShift=uniform(new T.Vector2(0,0))
  const uOrigin=uniform(new T.Vector2(0,0))
  const u={
    heights:uniform(heights),
    boundaries:uniform(openBounds),
    span:uniform(SPAN),
    width:uniform(WIDTH),
    layers:uniform(LAYERS),
    cells:uniform(CELLS),
    dt:uniform(1/HZ),
    clock:uniform(0),
    field:uniform(null),
    forces:uniform(forces.texture),
    unprojected:uniform(air.texture),
    strength:uniform(1.0),
    heightScale:uniform(1.0),
    uShift,
    uOrigin
  }

  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const triangle=new T.BufferGeometry()
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const materials=[]
  function pass(fragment,fragmentChunks){
    const m=fxMaterial({
      uniforms:u,vertex:shader.cellVertex,fragment:shader.grid+fragment,fragmentChunks,
      colorspace:false,depthTest:false,depthWrite:false,blending:T.NoBlending
    })
    materials.push(m)
    return m
  }
  const initMat=pass(scrollingInit,NOISE_CHUNKS)
  const advectMat=pass(scrollingAdvect,NOISE_CHUNKS)
  const divMat=pass(shader.divergence)
  const relaxMat=pass(shader.relax)
  const projectMat=pass(shader.project)
  const quad=new T.Mesh(triangle,initMat)
  quad.frustumCulled=false

  const sourceGeo=makeSourceGeometry()
  const sourceMat=fxMaterial({
    uniforms:u,vertex:shader.sourceVertex,fragment:sourcePassage+shader.sourceFragment,fragmentChunks:NOISE_CHUNKS,
    colorspace:false,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation
  })
  const sourceMesh=new T.Mesh(sourceGeo,sourceMat)
  sourceMesh.frustumCulled=false

  const drawUniforms={
    span:u.span,
    width:u.width,
    cells:u.cells,
    layers:u.layers,
    vertical:uniform(new T.Vector4(SPACING,STRETCH,mistHeightAt(2),mistHeightAt(LAYERS-1))),
    older:uniform(null),
    newer:uniform(null),
    phase:uniform(0),
    clock:uniform(0),
    uOrigin,
    mistOrigin:uOrigin,
    uPrevShift,
    mistLook:uniform(new T.Vector3(0.58,0.92,0.52))
  }
  const glowColor=new T.Color('#e8b682')
  let densityRevision=0
  const volume=mistVolume(renderer,'auto',triangle,drawUniforms,glowColor,{fragment:scrollingShade,revision:()=>densityRevision})

  let anchorX=0,anchorZ=0
  let originX=0,originZ=0
  let simTime=0,accumulator=0,waveSeed=1
  let initialized=false
  const savedBg=new T.Color()
  const localCam=new T.PerspectiveCamera()

  // Queue world-space forces so they are always transformed against the post-shift origin.
  const actorForces=[]
  const burstForces=[]
  const activeWaves=[]

  function runPass(mat,out,src){
    u.field.value=src?.texture??null
    quad.material=mat
    renderer.setRenderTarget(out)
    renderer.render(quad,ortho)
  }

  function writeForce(ax,az,bx,bz,y0,y1,vx,vz,push,spin,radius,clear,heat,reach,band=0,bias=0,seed=0,age=0){
    const attrs=sourceGeo.attributes
    const la=ax-originX,lb=az-originZ,ea=bx-originX,eb=bz-originZ
    const minY=Math.min(y0,y1),maxY=Math.max(y0,y1)
    for(let i=0;i<LAYERS;i++){
      if(sourceGeo.instanceCount>=MAX_FORCES)return
      const h=heights[i]
      if(!band&&(minY>h+reach*1.6||maxY<h-reach*1.6))continue
      const k=sourceGeo.instanceCount++
      attrs.endpoints.setXYZW(k,la,lb,ea,eb)
      attrs.limits.setXYZW(k,y0,y1,i,h)
      attrs.motion.setXYZW(k,vx,vz,push,spin)
      attrs.shape.setXYZW(k,radius,clear,heat,reach)
      attrs.crest.setXYZW(k,band,bias,seed,age)
    }
  }

  function emitActor(prevX,prevZ,x,z,vx,vz,opts){
    if(actorForces.length>=128)return
    const o=typeof opts==='object'&&opts?opts:{}
    const ax=(x-prevX)*(x-prevX)+(z-prevZ)*(z-prevZ)>4?x:prevX
    const az=(x-prevX)*(x-prevX)+(z-prevZ)*(z-prevZ)>4?z:prevZ
    const speed=Math.hypot(vx,vz)
    const run=clamp(speed/8,0,1)
    const scale=speed>1e-4?Math.min(5.7,speed*0.55)/speed:0
    const push=0.54+1.35*run
    const radius=(o.radius??0.66)+0.8*run
    const clear=o.clear??0.92
    const heat=(o.baseHeat??0.12)+(o.runHeat??0.28)*run
    const reach=o.reach??1.38
    actorForces.push([ax,az,x,z,0,1.45,vx*scale,vz*scale,push,0,radius,clear,heat,reach,0,0,0,0])
  }

  function emitBlade(ax,ay,az,bx,by,bz,vx,vz,power=1){
    if(burstForces.length>=96)return
    const len=Math.hypot(vx,vz)
    const nx=len>1e-4?vx/len:0
    const nz=len>1e-4?vz/len:0
    burstForces.push([
      ax,az,bx,bz,
      Math.min(ay,by)-0.15,Math.max(ay,by)+0.25,
      nx*2.4*power,nz*2.4*power,
      2.4*power,1.35*power,
      1.05*power,0.86,0.68*power,2.4,
      0,0,0,0
    ])
  }

  function emitImpulse(x,z,dx,dz,size=3.2,peak=1.4,bias=0.7,turn=1.1){
    if(activeWaves.length>=MAX_WAVES)activeWaves.shift()
    const len=Math.hypot(dx,dz)
    const nx=len>1e-4?dx/len:0
    const nz=len>1e-4?dz/len:0
    const life=0.35+0.072*size
    const width=0.36+Math.min(0.49,size*0.085)
    activeWaves.push({x,z,dx:nx,dz:nz,size,life,peak,width,bias,turn,seed:waveSeed++,age:0})
  }

  function emitActiveWaves(tickDt){
    for(let i=activeWaves.length-1;i>=0;i--){
      const w=activeWaves[i]
      w.age+=tickDt
      if(w.age>=w.life){activeWaves.splice(i,1);continue}
      const uT=w.age/w.life
      const r=0.34+w.size*(1-(1-uT)**1.54)
      const amp=w.peak*(1-uT*uT)
      const band=w.width+0.21*uT
      const gLen=2.4*w.bias*amp
      writeForce(
        w.x,w.z,w.x,w.z,0.2,1.6,
        w.dx*gLen,w.dz*gLen,
        4.2*amp,w.turn*amp,
        r,0.86*amp,0.94*amp,4.8,
        band,w.bias,w.seed,w.age
      )
    }
  }

  function reset(px=0,pz=0){
    anchorX=Math.round(px/cellSize)
    anchorZ=Math.round(pz/cellSize)
    originX=anchorX*cellSize
    originZ=anchorZ*cellSize
    uOrigin.value.set(originX,originZ)
    uShift.value.set(0,0)
    uPrevShift.value.set(0,0)
    actorForces.length=0
    burstForces.length=0
    activeWaves.length=0
    sourceGeo.instanceCount=0
    accumulator=0
    initialized=false
    densityRevision++
  }

  function step(dt,px,pz,elapsed){
    simTime=elapsed
    const tickDt=1/HZ
    accumulator=Math.min(tickDt*2.2,accumulator+dt)
    if(initialized&&accumulator<tickDt){
      actorForces.length=0
      if(!Object.is(drawUniforms.clock.value,elapsed))densityRevision++
      drawUniforms.phase.value=accumulator/tickDt
      drawUniforms.clock.value=elapsed
      return
    }

    const prior=renderer.getRenderTarget()
    const auto=renderer.autoClear
    const alpha=renderer.getClearAlpha()
    const shadows=renderer.shadowMap.needsUpdate
    renderer.getClearColor(savedBg)
    try{
      renderer.autoClear=false
      renderer.setClearColor(0,0)
      if(!initialized){
        initialized=true
        anchorX=Math.round(px/cellSize)
        anchorZ=Math.round(pz/cellSize)
        originX=anchorX*cellSize
        originZ=anchorZ*cellSize
        uOrigin.value.set(originX,originZ)
        uShift.value.set(0,0)
        uPrevShift.value.set(0,0)
        u.clock.value=elapsed
        runPass(initMat,newer,null)
        runPass(initMat,older,null)
      }

      let substeps=0
      while(accumulator>=tickDt&&substeps<2){
        substeps++
        accumulator-=tickDt
        sourceGeo.instanceCount=0

        const nextAX=Math.round(px/cellSize)
        const nextAZ=Math.round(pz/cellSize)
        const shiftX=nextAX-anchorX
        const shiftZ=nextAZ-anchorZ
        anchorX=nextAX
        anchorZ=nextAZ
        originX=anchorX*cellSize
        originZ=anchorZ*cellSize
        uOrigin.value.set(originX,originZ)
        uShift.value.set(shiftX,shiftZ)
        uPrevShift.value.set(shiftX,shiftZ)

        if(substeps===1){
          for(const f of actorForces)writeForce(...f)
          for(const f of burstForces)writeForce(...f)
          actorForces.length=0
          burstForces.length=0
        }
        emitActiveWaves(tickDt)

        if(sourceGeo.instanceCount>0){
          for(const name of ['endpoints','motion','shape','limits','crest']){
            uploadPrefix(sourceGeo.attributes[name],sourceGeo.instanceCount)
          }
        }
        u.clock.value=elapsed
        renderer.setRenderTarget(forces)
        renderer.clear(true,false,false)
        if(sourceGeo.instanceCount>0)renderer.render(sourceMesh,ortho)

        runPass(advectMat,air,newer)
        runPass(divMat,pressure[0],air)
        for(let i=0;i<3;i++)runPass(relaxMat,pressure[1-i%2],pressure[i%2])
        runPass(projectMat,older,pressure[1])
        const tmp=newer;newer=older;older=tmp
        densityRevision++
      }
    }finally{
      sourceGeo.instanceCount=0
      actorForces.length=0
      burstForces.length=0
      renderer.setRenderTarget(prior)
      renderer.setClearColor(savedBg,alpha)
      renderer.autoClear=auto
      renderer.shadowMap.needsUpdate=shadows
    }
    drawUniforms.older.value=older.texture
    drawUniforms.newer.value=newer.texture
    drawUniforms.phase.value=clamp(accumulator/tickDt,0,1)
    drawUniforms.clock.value=elapsed
  }

  // Shift camera into fluid-local coordinates so mistVolume raymarches accurately across the infinite world.
  const atmosphere={
    apply(frame,lens){
      if(!initialized)return frame
      localCam.copy(lens)
      localCam.position.set(lens.position.x-originX,lens.position.y,lens.position.z-originZ)
      localCam.updateMatrixWorld(true)
      localCam.updateProjectionMatrix()
      return volume.apply(frame,localCam)
    }
  }

  function dispose(){
    volume.dispose()
    sourceGeo.dispose()
    sourceMat.dispose()
    openBounds.dispose()
    triangle.dispose()
    for(const m of materials)m.dispose()
    for(const rt of targets)rt.dispose()
    targets.length=0
    materials.length=0
  }

  return {supported:true,atmosphere,emitActor,emitBlade,emitImpulse,step,reset,dispose}
}
