import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {mistForces,wakeSamples} from './mistForces.js'
import {isRanged} from './plan.js'
import {mistObstacles,visibility,obstacleField} from './mistObstacles.js'
import {mistVolume} from '../engine/mistVolume.js'
import * as shader from './mistShaders.js'

// Three ground layers plus five lighter layers up through the projectile path.
const span=40,layers=8,spacing=.27,stretch=.02
// Keep eight metres of runout beyond either end of the range. Ten metre
// allocation steps align the centre texels at every supported quality.
function arenaWidth(distance){
  return Math.max(span,10*Math.ceil(((distance??0)+16)/10))
}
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
  function emit(a,b,r,v,push,spin,clear,heat,reach,pulse){
    const {endpoints:ends,motion:wind,shape:profile,limits:altitude,crest:front}=geometry.attributes
    const arrow=pulse?.drop!==undefined,top=heights[layers-1]
    const bottomY=Math.min(a.y,b.y),topY=Math.max(a.y,b.y)
    if(arrow&&bottomY>=top+.16)return
    const extent=reach*(arrow?1:1.6)
    for(let i=0;i<layers;i++){
      const height=heights[i]
      const sourceY=height+(pulse?.drop??0)
      if(!pulse?.band&&(bottomY>sourceY+extent||topY<sourceY-extent))continue
      const k=geometry.instanceCount++
      ends.setXYZW(k,a.x,a.z,b.x,b.z)
      altitude.setXYZW(k,a.y,b.y,i,height)
      wind.setXYZW(k,v.x,v.z,push,spin)
      profile.setXYZW(k,r,clear,heat,reach)
      // A zero band with a positive second component marks a flight wake.
      if(arrow)front.setXYZW(k,0,1,pulse.drop,top)
      else if(pulse)front.setXYZW(k,pulse.band,pulse.bias,pulse.seed,pulse.age)
      else front.setXYZW(k,0,0,0,0)
    }
  }
  function bind(plan,cast){
    const perEvent=plan.config.variant==='furrows'?7:isRanged(plan.config.type)?wakeSamples.length+3:5
    reserve((cast.opponents.length+3+perEvent*plan.events.length)*layers)
    forces=mistForces(plan,cast,emit)
  }
  function step(time){
    geometry.instanceCount=0
    forces.step(time,uniforms.dt.value)
    for(const name of fields){
      const input=geometry.attributes[name]
      input.clearUpdateRanges()
      if(geometry.instanceCount)input.addUpdateRange(0,geometry.instanceCount*4)
      input.needsUpdate=true
    }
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
  let columns=cells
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
    span:uniform(span),width:uniform(span),layers:uniform(layers),cells:uniform(cells),dt:uniform(1/hz),clock:uniform(0),
    field:uniform(null),forces:uniform(forces.texture),unprojected:uniform(air.texture),strength:uniform(1),heightScale:uniform(1)}
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const triangle=new T.BufferGeometry()
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const materials=[]
  function pass(fragment,fragmentChunks){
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
    older:uniform(null),newer:uniform(null),phase:uniform(0),clock:uniform(0),mistLook:uniform(new T.Vector3(1,1,1))}
  const glow=new T.Color()
  const volume=mistVolume(renderer,quality,triangle,draw,glow,shader.shade)
  function resize(width){
    if(width===u.width.value)return
    columns=Math.round(cells*width/span)
    for(const rt of targets)rt.setSize(columns,cells*layers)
    u.width.value=width
  }

  function run(material,output,source){
    u.field.value=source?.texture??null
    quad.material=material
    renderer.setRenderTarget(output)
    renderer.render(quad,camera)
  }
  const checkpoints=new Map(),spare=[]
  let tick=-1,stride,obstacles,palette
  function invalidate(){
    spare.push(...checkpoints.values())
    checkpoints.clear()
    tick=-1
  }
  // Transfer only GPU storage and compiled passes. No time, actor, barrier
  // or checkpoint from the previous attack can participate in the new one.
  function bind(plan,cast,colors){
    invalidate()
    resize(arenaWidth(plan.config.distance))
    palette=colors
    stride=hz*Math.max(1,Math.ceil(plan.duration/9))
    obstacles=mistObstacles(plan,cast)
    Object.assign(u,obstacles.uniforms)
    input.bind(plan,cast)
  }
  function configure(settings){
    draw.mistLook.value.set(settings.mistDensity/100,settings.mistHeight/100,settings.mistGlow/100)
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
    glow.copy(palette[2])
    const frame=time*hz,end=Math.max(1,Math.ceil(frame))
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
  function dispose(){
    volume.dispose()
    for(const resource of [...targets,...materials,triangle,input.mesh.geometry,input.mesh.material])resource.dispose()
    checkpoints.clear()
  }
  return {bind,update,volume,configure,dispose}
}
