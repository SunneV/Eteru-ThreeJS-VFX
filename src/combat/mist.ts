import * as T from 'three'
import {uploadPrefix} from './uploads.js'
import {fxMaterial} from '../core/material.js'
import {mistSettings} from './mistSettings.js'
import {bindMistForces,wakeSamples} from './mistForces.js'
import {isRanged} from './plan.js'
import {mistObstacles,visibility,obstacleField} from './mistObstacles.js'
import {mistVolume} from '../engine/mistVolume.js'
import * as shader from './mistShaders.js'

// Three ground layers plus five lighter layers up through the projectile path.
// The long axis follows combat X. All starting distances use the same grid.
const span=40,width=80,layers=8,spacing=.27,stretch=.02
// Quadratic spacing above the third sample, with a matching first
// derivative at the transition. The volume shader uses its exact inverse.
export const mistHeight=i=>(i+.5)*spacing+stretch*Math.max(0,i-2)**2
const noise=['hash21_a','noise2d','fbm3']
const uniform=value=>({value})
function sourcePlane(){
  const plane=new T.PlaneGeometry()
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(plane.index)
  geometry.setAttribute('position',plane.attributes.position)
  geometry.setAttribute('uv',plane.attributes.uv)
  plane.dispose()
  return geometry
}

function sources(uniforms){
  let geometry=sourcePlane(),forces
  const fields=['endpoints','motion','shape','limits','crest']
  function reserve(capacity){
    if(geometry.attributes.motion?.count>=capacity)return
    if(geometry.attributes.motion){
      geometry.dispose()
      geometry=sourcePlane()
      mesh.geometry=geometry
    }
    for(const name of fields){
      const attribute=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
      geometry.setAttribute(name,attribute.setUsage(T.DynamicDrawUsage))
    }
  }
  const material=fxMaterial({uniforms,vertex:shader.sourceVertex,fragment:visibility+shader.sourceFragment,fragmentChunks:noise,
    colorspace:false,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation})
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  const heights=uniforms.heights.value
  function emit(start,end,motion,shape,pulse){
    const {velocity,push,spin}=motion
    const {radius,clear,heat,reach}=shape
    const {endpoints:ends,motion:wind,shape:profile,limits:altitude,crest:front}=geometry.attributes
    const arrow=pulse?.drop!==undefined,top=heights[layers-1]
    const bottomY=Math.min(start.y,end.y),topY=Math.max(start.y,end.y)
    if(arrow&&bottomY>=top+.16)return
    const extent=reach*(arrow?1:1.6)
    for(let i=0;i<layers;i++){
      const height=heights[i]
      const sourceY=height+(pulse?.drop??0)
      if(!pulse?.band&&(bottomY>sourceY+extent||topY<sourceY-extent))continue
      const k=geometry.instanceCount++
      ends.setXYZW(k,start.x,start.z,end.x,end.z)
      altitude.setXYZW(k,start.y,end.y,i,height)
      wind.setXYZW(k,velocity.x,velocity.z,push,spin)
      profile.setXYZW(k,radius,clear,heat,reach)
      // A zero band with a positive second component marks a flight wake.
      if(arrow)front.setXYZW(k,0,1,pulse.drop,top)
      else if(pulse)front.setXYZW(k,pulse.band,pulse.bias,pulse.seed,pulse.age)
      else front.setXYZW(k,0,0,0,0)
    }
  }
  function bind(plan,cast){
    const perEvent=plan.config.variant==='furrows'?7:isRanged(plan.config.type)?wakeSamples.length+3:5
    reserve((cast.opponents.length+3+perEvent*plan.events.length)*layers)
    forces=bindMistForces(plan,cast,emit)
  }
  function step(time){
    geometry.instanceCount=0
    forces.step(time,uniforms.dt.value)
    if(!geometry.instanceCount)return
    for(const name of fields)uploadPrefix(geometry.attributes[name],geometry.instanceCount)
  }
  return {mesh,bind,step,reset:time=>forces.reset(time)}
}

// A bounded set of GPU snapshots allows exact reverse seeks. Replaying a
// checkpoint advances the same fixed ticks as playback and GIF capture.
export function createMist(renderer,quality){
  const hz=quality==='eco'?30:60
  const limit=Math.floor(renderer.capabilities.maxTextureSize/layers)
  const cells=Math.min(limit,quality==='eco'?144:quality==='ultra'?320:240)
  const targets=[]
  const columns=cells*width/span
  function target(){
    const rt=new T.WebGLRenderTarget(columns,cells*layers,{
      type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false,
      minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
    })
    targets.push(rt)
    return rt
  }
  const forces=target(),air=target(),pressure=[target(),target()]
  let older=target(),newer=target()
  const boundaries=target(),heights=new Float32Array(layers)
  const u={heights:uniform(heights),boundaries:uniform(boundaries.texture),
    span:uniform(span),width:uniform(width),layers:uniform(layers),cells:uniform(cells),dt:uniform(1/hz),clock:uniform(0),
    field:uniform(null),forces:uniform(forces.texture),unprojected:uniform(air.texture),strength:uniform(1),heightScale:uniform(1)}
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const triangle=new T.BufferGeometry()
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const materials=[]
  function pass(fragment,fragmentChunks?){
    const m=fxMaterial({uniforms:u,vertex:shader.cellVertex,fragment:shader.grid+fragment,fragmentChunks,
      colorspace:false,depthTest:false,depthWrite:false,blending:T.NoBlending})
    materials.push(m)
    return m
  }
  const init=pass(shader.initial,noise),mask=pass(obstacleField),advect=pass(shader.advect,noise)
  const div=pass(shader.divergence),relax=pass(shader.relax),project=pass(shader.project)
  const copy=pass('void main(){gl_FragColor=readCell(cell());}')
  const quad=new T.Mesh(triangle,init)
  quad.frustumCulled=false
  const input=sources(u)
  const draw={span:u.span,width:u.width,cells:u.cells,layers:u.layers,vertical:uniform(new T.Vector4(spacing,stretch,mistHeight(2),mistHeight(layers-1))),
    older:uniform(null),newer:uniform(null),phase:uniform(0),clock:uniform(0),mistLook:uniform(new T.Vector3(1,1,1)),
    // Thick rather than bright: a wall of mist beside a blast stays grey.
    mistLow:uniform(new T.Vector3(.06,.105,.137)),mistHigh:uniform(new T.Vector3(.23,.325,.385))}
  const glow=new T.Color()
  let densityRevision=0
  const volume=mistVolume(renderer,quality,triangle,draw,glow,{fragment:shader.shade,revision:()=>densityRevision})

  function run(material,output,source?){
    u.field.value=source?.texture??null
    quad.material=material
    renderer.setRenderTarget(output)
    renderer.render(quad,camera)
  }
  const checkpoints=new Map(),spare=[]
  let tick=-1,stride,obstacles,palette
  function invalidate(){
    densityRevision++
    spare.push(...checkpoints.values())
    checkpoints.clear()
    tick=-1
  }
  renderer.domElement?.addEventListener?.('webglcontextrestored',invalidate)
  // Transfer only GPU storage and compiled passes. No time, actor, barrier
  // or checkpoint from the previous attack can participate in the new one.
  function bind(plan,cast,colors){
    invalidate()
    palette=colors
    stride=hz*Math.max(1,Math.ceil(plan.duration/9))
    obstacles=mistObstacles(plan,cast)
    // Only the two collision passes read the solids. The advection pass
    // needs their current expansion even when reusing the grid for a new cast.
    const {expansion,...solids}=obstacles.uniforms
    Object.assign(mask.uniforms,solids)
    Object.assign(input.mesh.material.uniforms,solids)
    advect.uniforms.expansion=expansion
    input.bind(plan,cast)
  }
  function configure(settings){
    draw.mistLook.value.set(settings.mistDensity/70,settings.mistHeight/100,settings.mistGlow/100)
    const strength=settings.mistGust/100,height=settings.mistHeight/100
    for(let i=0;i<layers;i++)heights[i]=mistHeight(i)*height
    if(strength===u.strength.value&&height===u.heightScale.value)return
    u.strength.value=strength
    u.heightScale.value=height
    invalidate()
  }
  function advance(end){
    const base=Math.floor((end-1)/stride)*stride
    if(tick<0||end<tick||(tick<base&&checkpoints.has(base))){
      // Enabling mist mid-take starts with an empty checkpoint map.
      // Replay from the beginning until a real earlier snapshot exists.
      tick=checkpoints.has(base)?base:0
      if(tick===0)run(init,newer)
      else run(copy,newer,checkpoints.get(tick))
      input.reset(tick/hz)
    }
    while(tick<end){
      tick++
      const time=tick/hz
      u.clock.value=time
      input.step(time)
      obstacles.update(time,u.dt.value)
      run(mask,boundaries)
      renderer.setRenderTarget(forces)
      renderer.clear(true,false,false)
      renderer.render(input.mesh,camera)
      run(advect,air,newer)
      run(div,pressure[0],air)
      for(let i=0;i<3;i++)run(relax,pressure[1-i%2],pressure[i%2])
      run(project,older,pressure[1])
      const temp=newer
      newer=older
      older=temp
      if(tick%stride===0&&!checkpoints.has(tick)){
        const snapshot=spare.pop()??target()
        run(copy,snapshot,newer)
        checkpoints.set(tick,snapshot)
      }
    }
  }
  const background=new T.Color()
  function update(time){
    // The mist takes the light of a spell and never outshines it.
    glow.copy(palette[2]).multiplyScalar(.4)
    const frame=time*hz,end=Math.max(1,Math.ceil(frame))
    // Sub-tick interpolation and clock-driven wisps both affect density.
    // Seeking to the same time after a rebind still needs fresh GPU data.
    if(end!==tick||!Object.is(time,draw.clock.value))densityRevision++
    if(end!==tick){
      const prior=renderer.getRenderTarget(),auto=renderer.autoClear,alpha=renderer.getClearAlpha()
      const shadows=renderer.shadowMap.needsUpdate
      renderer.getClearColor(background)
      try{
        renderer.autoClear=false
        renderer.setClearColor(0,0)
        advance(end)
      }finally{
        renderer.setRenderTarget(prior)
        renderer.setClearColor(background,alpha)
        renderer.autoClear=auto
        renderer.shadowMap.needsUpdate=shadows
      }
    }
    draw.older.value=older.texture
    draw.newer.value=newer.texture
    draw.phase.value=frame-end+1
    draw.clock.value=time
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    renderer.domElement?.removeEventListener?.('webglcontextrestored',invalidate)
    volume.dispose()
    for(const resource of [...targets,...materials,triangle,input.mesh.geometry,input.mesh.material])resource.dispose()
    checkpoints.clear()
    spare.length=0
    targets.length=0
    materials.length=0
  }
  return {bind,update,volume,configure,dispose}
}

// A flow can move to a new take only on the same renderer at the same
// quality. Changing either must release the old targets before allocating.
export function combatMist(c,plan,cast,colors){
  let mist,device,detail,disposed=false
  function clear(){
    mist?.dispose()
    mist=null
  }
  function setMist(enabled,settings=c){
    if(disposed)return
    Object.assign(c,mistSettings(settings),{mist:enabled})
    if(!enabled)clear()
    else if(device){
      if(!mist){
        mist=createMist(device,detail)
        mist.bind(plan,cast,colors)
      }
      mist.configure(c)
    }
  }
  function releaseMist(renderer,quality){
    if(device!==renderer||detail!==quality)return null
    const owned=mist
    mist=null
    return owned
  }
  function attachRenderer(renderer,quality?,previous?){
    if(disposed)return
    const ext=renderer.extensions
    if(!ext?.has('EXT_color_buffer_float')&&!ext?.has('EXT_color_buffer_half_float')){
      clear()
      device=null
      return
    }
    if(device!==renderer||detail!==quality)clear()
    device=renderer
    detail=quality
    if(c.mist&&!mist&&previous){
      mist=previous.releaseMist?.(renderer,quality)
      mist?.bind(plan,cast,colors)
    }
    setMist(c.mist)
  }
  return {
    setMist,releaseMist,attachRenderer,
    get supported(){return !!device},
    get volume(){return mist?.volume},
    update(t){mist?.update(t)},
    dispose(){disposed=true;clear();device=null}
  }
}
