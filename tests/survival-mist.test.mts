import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSurvivalFluidMist} from '../src/survival/fluidMist.js'

const tick=1/30

// Inspect actual instance data submitted by the simulation. No browser or
// timing dependency is needed to reproduce a short frame or an interrupted draw.
function setup(t){
  const batches=[],lights=[],views=[],traces=[],banks=[],listeners=new Set<(event?:{type:string})=>void>(),targets=new Set<import('../src/core/renderNode.js').DisposeSource>()
  const original=new T.WebGLRenderTarget(60,40)
  let target=original,clearAlpha=.75
  const renderer={
    extensions:{has:()=>true},capabilities:{maxTextureSize:4096},
    autoClear:true,shadowMap:{needsUpdate:true},
    domElement:{
      addEventListener:(name,fn)=>listeners.add(fn),
      removeEventListener:(name,fn)=>listeners.delete(fn)
    },
    clear(){},setClearColor(c,a){clearAlpha=a},getClearAlpha:()=>clearAlpha,getClearColor:v=>v.set(0),
    setRenderTarget(texture){
      target=texture
      if(texture!==original)targets.add(texture)
    },
    getRenderTarget:()=>target,
    render({geometry,material}){
      if(geometry.isInstancedBufferGeometry){
        const {instanceCount,attributes}=geometry
        const batch:{radiance?:number}={}
        for(const [name,attr] of Object.entries<import('../src/core/renderNode.js').RenderAttribute>(attributes)){
          if(!attr.isInstancedBufferAttribute)continue
          assert.ok(instanceCount<=attr.count)
          batch[name]=Array.from(attr.array.slice(0,instanceCount*4))
          assert.ok(batch[name].every(Number.isFinite))
        }
        if(batch.radiance)lights.push(batch)
        else batches.push(batch)
      }
      const u=material.uniforms
      if(u.columns)banks.push(u.traceWeight.value)
      if(u.worldFromClip)views.push({eye:u.eye.value.toArray(),steps:u.mistSteps.value,target,material,
        history:['older','newer','olderTrace','newerTrace','mistLights'].map(name=>u[name].value?.uuid),
        origin:u.uOrigin.value.toArray(),shift:u.uShift.value.toArray(),phase:u.phase.value,clock:u.clock.value,
        lightsOn:u.lightsOn.value,traceWeight:u.traceWeight.value})
      if(u.seedTrace&&target.width===u.samples.value&&target.height===u.samples.value)traces.push(u.seedTrace.value)
    }
  }
  const mist=createSurvivalFluidMist(renderer)
  t.after(()=>{mist.dispose();original.dispose();assert.equal(listeners.size,0)})
  return {renderer,mist,batches,lights,views,traces,banks,listeners,targets,original}
}

test('a one-frame wake survives the first sub-tick and is consumed only once',t=>{
  const {mist,batches}=setup(t)
  mist.emitActor(-.3,0,0,0,3,0)
  mist.emitBlade(0,.1,0,3,1,1,0,1)
  mist.emitProjectile(-1,.8,1,0,.8,1,.22,10,1)
  mist.step(tick/4,0,0,tick/4)
  assert.equal(batches.length,0)
  mist.step(tick*.75,0,0,tick)
  assert.equal(batches.length,1)
  const {endpoints}=batches[0]
  assert.ok(endpoints.includes(-1)&&endpoints.includes(3)&&endpoints.includes(Math.fround(-.3)))
  mist.step(tick,0,0,2*tick)
  assert.equal(batches.length,1)
})

test('shuriken turn opposing four-lobed inlets and leave drifting eddies after the pass',t=>{
  const {mist,batches}=setup(t)
  for(let i=0;i<6;i++){
    for(let sub=0;sub<4;sub++){
      mist.emitRotor(1+sub*.45,0,0,1,.69,3)
      mist.emitRotor(-1-sub*.45,0,0,-1,.91,-4)
      mist.step(tick/4,0,0,tick*(i+(sub+1)/4))
    }
  }
  const {crest,motion,shape,endpoints}=batches[0]
  assert.equal(crest.length,2*4*4)
  for(let i=0;i<crest.length;i+=4){
    assert.equal(crest[i+1],-4)
    assert.equal(Math.sign(motion[i+3]),Math.sign(endpoints[i]))
    assert.ok(shape[i]>1.3)
    assert.equal(Math.abs(endpoints[i]),Math.fround(2.35))
  }
  mist.step(tick,0,0,7*tick)
  assert.equal(batches.length,7)
  assert.equal(batches.at(-1).crest[1],-2)
})

test('steady fields, bodies, blades and swept flights have equal strength at 30, 60 and 240 Hz',t=>{
  const {mist,batches}=setup(t)
  function sample(frames){
    mist.reset()
    for(let i=0;i<frames;i++){
      const a=i/frames,b=(i+1)/frames
      mist.emitField(0,0,3,-2,.7,.2)
      mist.emitActor(.1*a,2,.1*b,2,3,0)
      mist.emitBlade(0,.25,0,2,.8,1,0,1)
      mist.emitProjectile(a,.5+a,-1,b,.5+b,-1,.3,30,.8)
      mist.step(tick/frames,0,0,b*tick)
    }
    assert.equal(batches.length,1)
    return batches.pop()
  }
  const once=sample(1)
  assert.deepEqual(sample(2),once)
  assert.deepEqual(sample(8),once)
})

test('slow frames split a flight between bounded ticks and preserve altitude',t=>{
  const {mist,batches}=setup(t)
  mist.emitProjectile(1,.4,0,3,1.4,0,.4,30,1)
  mist.step(1,0,0,1)
  assert.equal(batches.length,2)
  assert.deepEqual(batches[0].endpoints.slice(0,4),[1,0,2,0])
  assert.deepEqual(batches[1].endpoints.slice(0,4),[2,0,3,0])
  assert.equal(batches[0].limits[1],batches[1].limits[0])
  mist.emitProjectile(3,10,0,5,8,0,.2,30,1)
  mist.step(tick,0,0,1+tick)
  assert.equal(batches.length,2)
})

test('a larger, faster projectile produces a wider, stronger, hotter wake',t=>{
  const {mist,batches}=setup(t)
  for(const [radius,speed,heat] of [[.15,8,0],[.5,20,1.6]]){
    mist.emitProjectile(0,.8,0,.2,.8,0,radius,speed,heat)
    mist.step(tick,0,0,tick)
  }
  const [small,large]=batches
  assert.ok(large.motion[2]>small.motion[2])
  assert.ok(large.shape[0]>small.shape[0]&&large.shape[2]>small.shape[2])
  assert.ok(large.crest[1]>0)
})

test('opposite fields reverse pressure and rotation',t=>{
  const {mist,batches}=setup(t)
  for(const direction of [-1,1]){
    mist.emitField(0,0,2,2*direction,direction,.3)
    mist.step(tick,0,0,tick)
    const source=batches.at(-1)
    assert.equal(Math.sign(source.motion[2]),direction)
    assert.equal(Math.sign(source.motion[3]),direction)
  }
})

test('a timed shock front reaches its declared radius and resets without carrying into a new run',t=>{
  const {mist,batches}=setup(t)
  mist.emitImpulse(0,0,0,0,8,1,0,.6,4*tick)
  for(let i=1;i<=5;i++)mist.step(tick,0,0,i*tick)
  assert.deepEqual(batches.map(batch=>batch.shape[0]),[3.5,6,7.5,8])
  mist.emitImpulse(0,0,1,0)
  mist.emitField(0,0,1,1)
  mist.reset()
  mist.step(tick,0,0,tick)
  assert.equal(batches.length,4)
})

test('saturated crowds and secondary hits cannot evict the ultimate',t=>{
  const {mist,batches}=setup(t)
  mist.emitImpulse(0,0,0,0,14,4,0,2,4*tick)
  for(let i=0;i<320;i++){
    mist.emitActor(0,0,0,.01,0,1)
    mist.emitProjectile(0,.7,1,.2,.7,1,.4,12,1)
    mist.emitImpulse(0,1,1,0,1,.15)
    mist.emitBlade(.2,0,0,2,.8,1,1,0)
    mist.emitField(0,0,3,-1,1,1)
  }
  mist.step(tick,0,0,tick)
  assert.ok(batches[0].shape.includes(14*(1-.75**2)))
  assert.ok(batches[0].crest.some((v,i)=>i%4===1&&v===1))
  assert.ok(batches[0].motion.some((v,i)=>i%4===2&&v<0))
})

test('scrolling changes world-space forces and camera by the same snapped origin',t=>{
  const {mist,batches,views,original}=setup(t)
  const camera=new T.PerspectiveCamera()
  camera.position.set(17,10,-8)
  camera.updateMatrixWorld()
  const matrix=camera.matrixWorld.clone()
  mist.step(0,0,0,0)
  mist.emitActor(0,0,16,-7,0,0)
  mist.step(tick,16.03,-7.03,tick)
  mist.atmosphere.apply(original,camera)
  assert.deepEqual(views[0].eye,[1,10,-1])
  assert.deepEqual(batches[0].endpoints.slice(0,4),[0,0,0,0])
  assert.deepEqual(camera.matrixWorld,matrix)
})

test('LOD reuses the same volume and shader, restoration invalidates the air bank',t=>{
  const {mist,views,banks,original,listeners}=setup(t)
  const camera=new T.PerspectiveCamera()
  mist.step(0,0,0,0)
  for(const level of [2,1,0,2]){
    mist.setLod(level)
    mist.atmosphere.apply(original,camera)
  }
  assert.ok(views.every(v=>v.target===views[0].target&&v.material===views[0].material))
  assert.ok(views[0].steps>views[1].steps&&views[1].steps>views[2].steps)
  assert.equal(views[3].steps,views[0].steps)
  assert.deepEqual(banks,[1,0])
  for(const fn of listeners)fn()
  assert.equal(mist.atmosphere.apply(original,camera),original)
  mist.step(tick,0,0,tick)
  assert.notEqual(mist.atmosphere.apply(original,camera),original)
})

test('a failed solver draw restores renderer state',t=>{
  const {mist,renderer,original}=setup(t)
  renderer.render=()=>{throw Error('interrupted')}
  assert.throws(()=>mist.step(tick,0,0,tick),/interrupted/)
  assert.equal(renderer.autoClear,true)
  assert.equal(renderer.getClearAlpha(),.75)
  assert.equal(renderer.getRenderTarget(),original)
})

test('unsupported devices keep every emitter callable without allocating a surface',()=>{
  const mist=createSurvivalFluidMist({extensions:{has:()=>false}})
  assert.equal(mist.supported,false)
  assert.equal(mist.atmosphere,null)
  for(const action of ['setLod','emitProjectile','emitImpulse','emitField','emitBlade','emitRotor','emitActor','emitLight','step','reset','dispose']){
    assert.doesNotThrow(()=>mist[action]())
  }
  for(const mode of ['portrait','play','preview','play'])mist.reset(mode)
})

test('a fast body sheds opposite eddies behind its path while walkers leave a narrower wake',t=>{
  const {mist,batches}=setup(t)
  for(const speed of [1,6]){
    mist.emitActor(-speed*tick,0,0,0,speed,0)
    mist.step(tick,0,0,tick)
  }
  const [walk,rush]=batches
  assert.ok(rush.shape[0]>walk.shape[0])
  assert.equal(walk.endpoints.length,4*4)
  const spin=i=>rush.motion[i*4+3]
  assert.ok(spin(4)*spin(8)<0)
  assert.ok(rush.endpoints[16]<0&&rush.endpoints[32]<0)
  assert.ok(rush.endpoints[17]*rush.endpoints[33]<0)
})

test('low detail builds the shader of the ground trace once, before any fight needs it',t=>{
  const {mist,traces}=setup(t)
  mist.setLod(0)
  for(let i=0;i<8;i++)mist.step(tick,i*.1,0,(i+1)*tick)
  assert.deepEqual(traces,[1])
  mist.reset('play',{})
  mist.step(tick,0,0,tick)
  assert.deepEqual(traces,[1])
  mist.setLod(1)
  mist.step(tick,0,0,2*tick)
  assert.deepEqual(traces,[1,1])
})

test('the tracer reseeds after a grid reset or returning from low LOD',t=>{
  const {mist,traces,views,original}=setup(t)
  const camera=new T.PerspectiveCamera()
  for(const lod of [2,0,1,2]){
    mist.setLod(lod)
    mist.step(tick,0,0,tick)
    mist.atmosphere.apply(original,camera)
  }
  assert.deepEqual(traces,[1,0,1,0])
  assert.deepEqual(views.map(v=>v.traceWeight),[1,0,1,1])
  mist.reset()
  mist.step(0,0,0,0)
  assert.equal(traces.at(-1),1)
})

test('local lights retain their linear RGB and height, even between solver ticks',t=>{
  const {mist,lights,batches,views,original}=setup(t)
  const camera=new T.PerspectiveCamera()
  mist.emitLight(1,.22,-3,.34,0xff0000,1.7)
  mist.emitLight(-1,.66,2,.34,new T.Color(0x00ff00))
  mist.emitLight(1,10,-3,.34,0xffffff)
  mist.step(tick*.12,0,0,tick*.12)
  mist.atmosphere.apply(original,camera)
  assert.equal(batches.length,0)
  assert.deepEqual(lights[0].radiance,[Math.fround(1.7),0,0,0,0,1,0,1])
  assert.deepEqual(lights[0].bounds,[1,-3,Math.fround(.34),0,-1,2,Math.fround(.34),1])
  mist.step(0,0,0,tick*.12)
  mist.atmosphere.apply(original,camera)
  assert.deepEqual(views.map(v=>v.lightsOn),[1,0])
  assert.equal(lights.length,1)
})

test('light budgets are independent of gameplay forces, and stale lights cannot survive reset',t=>{
  const {mist,lights,batches}=setup(t)
  for(const level of [0,1,2]){
    mist.setLod(level)
    for(let i=0;i<200;i++)mist.emitLight(i*.02,.6,1,4,'#67acff',1)
    mist.emitImpulse(0,0,0,0,5,1.5)
    mist.step(tick,0,0,tick)
  }
  assert.deepEqual(lights.map(v=>v.radiance.length/16),[24,48,96])
  assert.equal(batches.length,3)
  mist.emitLight(0,.66,0,3,0xffad5e)
  mist.reset()
  mist.step(tick,0,0,tick)
  assert.equal(lights.length,3)
})

test('switching drafts restores the exact field, projection and lights before the next game tick',t=>{
  const {mist,batches,views,original}=setup(t)
  const camera=new T.PerspectiveCamera()
  const {emitImpulse,emitProjectile,emitLight}=mist
  const run={}
  mist.reset('play',run)
  mist.step(tick,10,5,tick)
  emitImpulse(11,6,0,1,7,2,1,0,tick*5)
  mist.step(tick,11,6,tick*2)
  emitProjectile(11,.7,6,12,.7,6,.22,14,1.2)
  emitLight(11,.22,6,2,0xff8844)
  mist.step(tick*.5,11,6,tick*2.5)
  mist.atmosphere.apply(original,camera)
  const first=batches.at(-1)
  const live=views.at(-1)
  assert.equal(live.phase,.5)
  assert.equal(live.lightsOn,1)
  assert.notDeepEqual(live.shift,[0,0])
  for(let i=0;i<3;i++){
    mist.reset('preview',{})
    assert.equal(mist.atmosphere.apply(original,camera),original)
    emitLight(-4,.22,0,3,0x55ccff)
    mist.step(tick,-4,0,tick)
    mist.atmosphere.apply(original,camera)
    assert.ok(views.at(-1).history.every(id=>!live.history.includes(id)))
    assert.equal(batches.at(-1),first)
  }
  mist.reset('play',run)
  mist.atmosphere.apply(original,camera)
  assert.deepEqual(views.at(-1),live)
  mist.step(tick*.5,11,6,tick*3)
  assert.ok(batches.at(-1).shape[0]>first.shape[0])
  assert.ok(batches.at(-1).endpoints.length>first.endpoints.length)
})

test('a preview allocates five history targets lazily and reuses the solver and volume',t=>{
  const {mist,targets,original}=setup(t)
  const camera=new T.PerspectiveCamera()
  function draw(){
    mist.emitLight(0,.61,1,3,0xffae77)
    mist.step(tick,0,0,tick)
    mist.atmosphere.apply(original,camera)
  }
  assert.equal(targets.size,0)
  mist.reset('play')
  draw()
  const count=targets.size
  for(let i=0;i<5;i++){
    mist.reset('preview')
    draw()
    mist.reset('play')
    mist.atmosphere.apply(original,camera)
    assert.equal(targets.size,count+5)
  }
  const disposed=new Set()
  for(const target of targets)target.addEventListener('dispose',()=>{
    assert.equal(disposed.has(target),false)
    disposed.add(target)
  })
  mist.dispose()
  assert.equal(disposed.size,targets.size)
})

test('a run change, hard reset or context restoration invalidates both stored histories',t=>{
  const {mist,original,views,batches,listeners}=setup(t)
  const camera=new T.PerspectiveCamera()
  const run={}
  for(const reason of ['run','reset','context','portrait']){
    mist.reset('play',run)
    mist.emitImpulse(0,0,0,0,2,2)
    mist.step(tick,1,0,tick)
    mist.reset('preview',{})
    mist.emitImpulse(-1,0,0,0,2,1)
    mist.step(tick,-1,0,tick)
    if(reason==='reset')mist.reset()
    if(reason==='context')for(const restore of listeners)restore({type:'webglcontextrestored'})
    if(reason==='portrait')mist.reset('portrait')
    mist.reset('play',reason==='run'?{}:run)
    assert.equal(mist.atmosphere.apply(original,camera),original)
    const n=batches.length
    mist.step(tick,0,0,tick)
    mist.atmosphere.apply(original,camera)
    assert.equal(batches.length,n)
    assert.deepEqual(views.at(-1).origin,[0,0])
  }
})

test('a fully evolved sword front makes one curved sector per layer even between fluid ticks',t=>{
  const {mist,batches}=setup(t)
  const w={x:-1,z:2,angle:Math.PI*.5,arcRad:Math.PI,radius:8,age:.31,life:.95,level:8}
  for(let i=0;i<30;i++)mist.emitArc(w)
  mist.step(tick,0,0,tick)
  const {crest,shape,motion,endpoints,limits}=batches[0]
  assert.equal(crest.length,4*4)
  for(let i=0;i<crest.length;i+=4){
    assert.deepEqual(endpoints.slice(i,i+4),[-1,2,-1,2])
    assert.equal(limits[i+2],i/4)
    assert.equal(shape[i],8)
    assert.ok(crest[i]<0&&Math.abs(crest[i+1])<1e-5)
    assert.equal(crest[i+2],1)
    assert.equal(crest[i+3],Math.fround(.48))
    assert.ok(motion[i]>0&&Math.abs(motion[i+1])<1e-5)
  }
  mist.step(tick,0,0,tick*2)
  assert.ok(batches.slice(1).every(batch=>batch.crest.every((v,i)=>i%4!==0||v>=0)))
})
