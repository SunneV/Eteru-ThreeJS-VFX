import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {mistForces} from './mistForces.js'
import {mistObstacles,visibility,obstacleField} from './mistObstacles.js'
import {mistVolume} from '../engine/mistVolume.js'
import * as shader from './mistShaders.js'

// Three ground layers plus five lighter layers up through the projectile path.
const span=40,layers=8,spacing=.27,stretch=.02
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

function sources(uniforms,plan,cast){
  const geometry=sourcePlane()
  // Per event: flight, recoil, contact, shock front and a channel echo.
  const capacity=(cast.opponents.length+3+5*plan.events.length)*layers
  function input(name){
    const attribute=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
    attribute.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name,attribute)
    return attribute
  }
  const ends=input('endpoints'),wind=input('motion'),profile=input('shape'),altitude=input('limits')
  const front=input('crest')
  const material=fxMaterial({uniforms,vertex:shader.sourceVertex,fragment:visibility+shader.sourceFragment,fragmentChunks:noise,
    colorspace:false,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation})
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  const forces=mistForces(plan,cast,(a,b,r,v,push,spin,clear,heat,reach,band=0,bias=0,seed=0,age=0)=>{
    for(let i=0;i<layers;i++){
      const height=uniforms.heights.value[i]
      // The gust front is a ground response. A swept projectile must
      // intersect this actual slab, including the current height setting.
      if(!band&&(Math.min(a.y,b.y)>height+reach*1.6||Math.max(a.y,b.y)<height-reach*1.6))continue
      const k=geometry.instanceCount++
      ends.setXYZW(k,a.x,a.z,b.x,b.z)
      altitude.setXYZW(k,a.y,b.y,i,height)
      wind.setXYZW(k,v.x,v.z,push,spin)
      profile.setXYZW(k,r,clear,heat,reach)
      front.setXYZW(k,band,bias,seed,age)
    }
  })
  return {mesh,reset:forces.reset,step(time){
    geometry.instanceCount=0
    forces.step(time,uniforms.dt.value)
    for(const input of [ends,wind,profile,altitude,front]){
      input.clearUpdateRanges()
      if(geometry.instanceCount)input.addUpdateRange(0,geometry.instanceCount*4)
      input.needsUpdate=true
    }
  }}
}

// A bounded set of GPU snapshots allows exact reverse seeks. Replaying a
// checkpoint advances the same fixed ticks as playback and GIF capture.
export function createMist(renderer,quality,plan,cast,colors){
  const hz=quality==='eco'?30:60
  const limit=Math.floor(renderer.capabilities.maxTextureSize/layers)
  const cells=Math.min(limit,quality==='eco'?144:quality==='ultra'?320:240)
  const targets=[]
  function target(){
    const rt=new T.WebGLRenderTarget(cells,cells*layers,{
      type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false,
      minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
    })
    targets.push(rt)
    return rt
  }
  const forces=target(),air=target(),pressure=[target(),target()]
  let older=target(),newer=target()
  const boundaries=target(),obstacles=mistObstacles(plan,cast),heights=new Float32Array(layers)
  const u={...obstacles.uniforms,heights:uniform(heights),boundaries:uniform(boundaries.texture),
    span:uniform(span),layers:uniform(layers),cells:uniform(cells),dt:uniform(1/hz),clock:uniform(0),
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
  const input=sources(u,plan,cast)
  const draw={span:u.span,cells:u.cells,layers:u.layers,vertical:uniform(new T.Vector4(spacing,stretch,mistHeight(2),mistHeight(layers-1))),
    older:uniform(null),newer:uniform(null),phase:uniform(0),clock:uniform(0),mistLook:uniform(new T.Vector3(1,1,1))}
  const volume=mistVolume(renderer,quality,triangle,draw,colors[2],shader.shade)

  function run(material,output,source){
    u.field.value=source?.texture??null
    quad.material=material
    renderer.setRenderTarget(output)
    renderer.render(quad,camera)
  }
  const stride=hz*Math.max(1,Math.ceil(plan.duration/9))
  const checkpoints=new Map(),spare=[]
  let tick=-1
  function configure(settings){
    draw.mistLook.value.set(settings.mistDensity/100,settings.mistHeight/100,settings.mistGlow/100)
    const strength=settings.mistGust/100,height=settings.mistHeight/100
    for(let i=0;i<layers;i++)heights[i]=mistHeight(i)*height
    if(strength===u.strength.value&&height===u.heightScale.value)return
    u.strength.value=strength
    u.heightScale.value=height
    // Keep the allocated textures. Previous velocities no longer match
    // the new force, so refill the cache from the deterministic cast.
    spare.push(...checkpoints.values())
    checkpoints.clear()
    tick=-1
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
  return {update,volume,configure,dispose}
}
