import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {createFilm} from '../src/engine/film.js'
import {warmScene} from '../src/engine/sceneWarmup.js'
import {createStageCapture} from '../src/engine/stageCapture.js'
import {setStageBuffer} from '../src/engine/stageViewport.js'
import {sceneMist} from '../src/engine/sceneMist.js'
import {mistVolume} from '../src/engine/mistVolume.js'
import {createCombat} from '../src/combat/runtime.js'

function device(){
  const events=new Map(),calls=[]
  let target=null
  const result={
    autoClear:true,shadowMap:{needsUpdate:true},calls,events,
    extensions:{has:()=>true},capabilities:{maxTextureSize:4096},
    domElement:{
      addEventListener(name,fn){if(!events.has(name))events.set(name,new Set());events.get(name).add(fn)},
      removeEventListener(name,fn){events.get(name)?.delete(fn)}
    },
    restore(){for(const fn of events.get('webglcontextrestored'))fn()},
    getDrawingBufferSize:v=>v.set(511,293),
    setRenderTarget(t){target=t},getRenderTarget:()=>target,
    clear(){},getClearAlpha:()=>1,getClearColor:v=>v.set(0),setClearColor(){},
    render(object,view?:T.Camera){
      const u=object.material?.uniforms
      calls.push({target,clear:this.autoClear,
        pass:!u?'scene':u.threshold?'reduce':u.exposure?'grade':u.worldFromClip?'composite':u.columns?'density':'other',
        source:u?.image?.value,glare:u?.glare?.value,last:u?.m4?.value,eye:u?.eye?.value.clone()})
    }
  }
  return result as typeof result & {compile?:(source:T.Object3D,view:T.Camera,target?:T.Object3D)=>void}
}

test('light reduction retains every consumer and resumes after seeks, edits and transparent captures',t=>{
  const renderer=device(),film=createFilm(renderer)
  t.after(()=>film.dispose())
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const settings={kind:'sparks',style:'cinematic',quality:'ultra',heat:0,bloom:0,lensBlur:0}
  let step=0
  function check(expected,edits={},alpha=false,post={}){
    const calls=renderer.calls
    calls.length=0
    const time=step++%2?.2:1
    film.draw(scene,camera,time,{...settings,...edits},alpha,.17,.22,post)
    assert.equal(calls.length,2+expected)
    assert.equal(calls[0].pass,'scene')
    assert.equal(calls.at(-1).pass,'grade')
    assert.equal(calls.at(-1).source,calls[0].target.texture)
    assert.equal(calls.at(-1).last,expected?calls.at(-2).target.texture:null)
    assert.equal(calls.at(-1).clear,true)
    for(let i=1;i<=expected;i++){
      assert.equal(calls[i].pass,'reduce')
      assert.equal(calls[i].source,calls[i-1].target.texture)
      assert.equal(calls[i].clear,false)
    }
  }
  check(0)
  check(4,{heat:.8})
  check(4,{lensBlur:.5})
  check(0,{lensBlur:.5},true)
  check(0,{lensBlur:.5,quality:'eco'})
  check(2,{bloom:.1,quality:'eco'})
  check(4,{},false,{bloomSpike:.35})
  check(0,{style:'toon',lensBlur:1})
  check(1,{style:'cartoon',bloom:.05})
  check(3,{style:'ink'})
  check(2,{style:'ink',quality:'eco'})
  for(const post of [{whiteout:1},{fadeBlack:1}]){
    check(0,{style:'ink'},false,post)
    check(3,{style:'ink'},true,post)
    check(0,{bloom:.8,heat:.5},false,post)
    check(4,{bloom:.8,heat:.5},true,post)
  }
  check(4,{bloom:.5},false,{whiteout:.999,fadeBlack:.999})
  // A fight asks for clean outlines: one more pass, and all later ones read it.
  for(const [edits,alpha,passes] of [[{},false,3],[{quality:'eco'},false,2],[{},true,2]] as const){
    renderer.calls.length=0
    film.draw(scene,camera,1,{...settings,...edits},alpha,.17,.22,{smooth:true})
    assert.equal(renderer.calls.length,passes)
    assert.equal(renderer.calls.at(-1).source,renderer.calls.at(-2).target.texture)
  }
})

test('intermediate passes restore autoClear on error and respect a manually cleared destination',t=>{
  const renderer=device(),film=createFilm(renderer)
  t.after(()=>film.dispose())
  const draw=()=>film.draw(new T.Scene(),new T.PerspectiveCamera(),1,{kind:'sparks'})
  const render=renderer.render
  renderer.render=function(obj){
    if(obj.material?.uniforms.threshold)throw Error('interrupted')
    render.call(this,obj)
  }
  assert.throws(draw,/interrupted/)
  assert.equal(renderer.autoClear,true)
  renderer.render=render
  renderer.autoClear=false
  draw()
  assert.equal(renderer.autoClear,false)
  assert.equal(renderer.calls.at(-1).clear,false)
})

test('camera motion only projects the current scene bank and every changed wake recomputes it',t=>{
  const renderer=device(),mist=sceneMist(renderer,'eco',{stage:{},fields:[],duration:3})
  t.after(()=>mist.dispose())
  const rigs=new Map(),camera=new T.PerspectiveCamera(),frame={width:91,height:51}
  const a=new T.Vector3(-3,.5,0),b=new T.Vector3(3,.5,0),panel=new T.Group()
  function draw(expected,{time=.1,x=0,radius=.5,trail=true,shield=true,reverse=false}={}){
    const trace=mist.begin(time,rigs)
    const barrier=()=>trace.shield(panel,1,true,.95)
    if(shield&&!reverse)barrier()
    if(trail)trace.trail(a,b,radius,.65)
    if(shield&&reverse)barrier()
    mist.update(time,[],[],new Map())
    camera.position.set(x,2,5)
    camera.updateMatrixWorld()
    renderer.calls.length=0
    const view=mist.volume.apply(frame,camera)
    assert.deepEqual(renderer.calls.map(c=>c.pass),[...expected,'composite'])
    assert.equal(renderer.calls.at(-1).eye.x,x)
    assert.equal(view.width,frame.width)
  }
  draw(['other','density'])
  frame.width=193
  draw([],{x:1,reverse:true})
  draw(['density'],{x:2,radius:.4})
  draw(['density'],{x:3,trail:false})
  draw([],{x:4,trail:false})
  draw(['density'],{shield:false})
  draw(['density'])
  panel.rotation.y=.35
  draw(['density'])
  panel.position.x=2
  draw(['density'])
  draw(['density'],{time:.2})
  draw(['density'],{time:.1})
  draw([])
  renderer.restore()
  draw(['other','density'])
  mist.set(false)
  assert.equal(renderer.events.get('webglcontextrestored').size,0)
  mist.set(true)
  draw(['other','density'])
})

test('combat density tracks interpolation, rebind, field invalidation, backwards seeks and context restoration',t=>{
  const renderer=device(),a=createCombat({type:'wave',count:1,mist:true}),b=createCombat({type:'beam',count:1,mist:true})
  t.after(()=>{a.dispose();b.dispose()})
  const camera=new T.PerspectiveCamera(),frame={width:161,height:83}
  function draw(fx,time,expected){
    renderer.calls.length=0
    fx.update(time)
    camera.position.x++
    camera.updateMatrixWorld()
    fx.atmosphere.apply(frame,camera)
    assert.equal(renderer.calls.filter(c=>c.pass==='density').length,expected)
    assert.equal(renderer.calls.at(-1).pass,'composite')
    assert.equal(renderer.calls.at(-1).eye.x,camera.position.x)
  }
  a.attachRenderer(renderer,'eco')
  draw(a,.011,1)
  draw(a,.011,0)
  draw(a,.012,1)
  draw(a,.011,1)
  draw(a,.05,1)
  draw(a,.011,1)
  draw(a,.011,0)
  a.setMist(true,{mistGlow:73,mistDensity:110})
  draw(a,.011,0)
  a.setMist(true,{mistGust:117,mistHeight:62})
  draw(a,.011,1)
  const shared=a.atmosphere
  b.attachRenderer(renderer,'eco',a)
  assert.equal(b.atmosphere,shared)
  draw(b,.011,1)
  draw(b,.011,0)
  renderer.restore()
  draw(b,.011,1)
  draw(b,.011,0)
  b.dispose()
  assert.equal(renderer.events.get('webglcontextrestored').size,0)
})

test('capture and close resize once each, including a failed draw and stale tokens',()=>{
  const sizes=[],canvas={},camera=new T.PerspectiveCamera(),scene=new T.Scene()
  const renderer={setDrawingBufferSize:(...args)=>sizes.push(args)}
  const controls={target:new T.Vector3(),maxDistance:10,update(){}}
  const layers=[new T.Group()],times=[]
  const capture=createStageCapture({
    canvas,renderer,camera,scene,controls,
    resize:()=>setStageBuffer(renderer,701,409,.78),
    state:()=>({layers,cinematic:true}),
    renderFrame(time){times.push(time);if(time===2)throw Error('interrupted')}
  })
  const batch=capture.beginCapture(301,151,true)
  assert.equal(layers[0].visible,false)
  for(const t of [.5,.2,.3])assert.equal(batch.frame(t),canvas)
  batch.close()
  assert.equal(layers[0].visible,true)
  const next=capture.beginCapture(303,153)
  batch.close()
  assert.throws(()=>batch.frame(.1),/closed/)
  assert.throws(()=>next.frame(2),/interrupted/)
  next.close()
  assert.deepEqual(times,[.5,.2,.3,2])
  assert.deepEqual(sizes,[[301,151,1],[701,409,.78],[303,153,1],[701,409,.78]])
  capture.dispose()
})

test('warmup includes hidden cast phases but no parked preview, dormant world or duplicate lights',async()=>{
  const renderer=device(),scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const cast=new T.Group(),parked=new T.Group(),world=new T.Group(),ambient=new T.HemisphereLight()
  const phase=new T.Mesh(),receiver=new T.Mesh(),unused=new T.Mesh(),preview=new T.Mesh(),spell=new T.PointLight()
  phase.visible=parked.visible=unused.visible=spell.visible=false
  cast.add(phase,spell)
  parked.add(preview)
  world.add(receiver,unused)
  scene.add(cast,parked,world,ambient)
  const compiled=[],lights=[],parents=scene.children.slice()
  renderer.compile=(source,view,target=source)=>{
    assert.equal(view,camera)
    assert.equal(target,scene)
    const collect=o=>{if(o.isLight)lights.push(o)}
    target.traverseVisible(collect)
    if(source!==target)source.traverseVisible(collect)
    source.traverse((o:import('../src/core/renderNode.js').RenderNode)=>{if(o.material)compiled.push(o)})
  }
  await warmScene(renderer,scene,camera,cast,()=>{})
  assert.deepEqual(compiled,[phase,receiver])
  assert.deepEqual(lights,[spell,ambient])
  assert.deepEqual(scene.children,parents)
  assert.equal(phase.parent,cast)
  assert.equal(phase.visible,false)
  assert.equal(spell.visible,false)
  assert.equal(phase.frustumCulled,true)
  assert.equal(parked.visible,false)
  assert.equal(renderer.getRenderTarget(),null)
  for(const node of [phase,receiver,unused,preview]){node.geometry.dispose();(node.material as T.Material).dispose()}
})

test('unversioned density shaders are never assumed to be static',()=>{
  const renderer=device(),camera=new T.PerspectiveCamera(),triangle=new T.BufferGeometry()
  const grid={span:{value:40},layers:{value:1},cells:{value:144}}
  const volume=mistVolume(renderer,'eco',triangle,grid,new T.Color(),'void main(){gl_FragColor=vec4(0.);}')
  try{
    volume.apply({width:301,height:181},camera)
    volume.apply({width:301,height:181},camera)
    assert.deepEqual(renderer.calls.map(c=>c.pass),['other','density','composite','density','composite'])
  }finally{volume.dispose();triangle.dispose()}
})

test('renderer adapters and active XR sessions retain the guarded size path',()=>{
  const calls=[]
  const baseRenderer={
    setPixelRatio:r=>calls.push(r),setSize:(...args)=>calls.push(args)
  }
  const renderer:typeof baseRenderer & {xr?:{isPresenting:boolean},setDrawingBufferSize?:()=>void}=baseRenderer
  setStageBuffer(renderer,701,409,.78)
  renderer.xr={isPresenting:true}
  renderer.setDrawingBufferSize=()=>assert.fail('XR must use the guarded setSize call')
  setStageBuffer(renderer,311,239,1)
  assert.deepEqual(calls,[.78,[701,409,false],1,[311,239,false]])
})

test('optional film warmup draws one pixel into the HDR target and restores renderer state',t=>{
  const renderer=device(),film=createFilm(renderer)
  t.after(()=>film.dispose())
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),sample=new T.Group()
  film.draw(scene,camera,0,{kind:'sparks'})
  const frame=renderer.calls[0].target
  const destination={}
  renderer.setRenderTarget(destination)
  const viewport=frame.viewport.clone()
  let draws=0
  renderer.compile=()=>assert.equal(renderer.getRenderTarget(),frame)
  renderer.render=(group,eye)=>{
    draws++
    assert.equal(group,sample)
    assert.equal(eye,camera)
    assert.equal(renderer.autoClear,false)
    assert.equal(renderer.getRenderTarget(),frame)
    assert.deepEqual(frame.viewport.toArray(),[0,0,1,1])
    if(draws===2)throw Error('lost context')
  }
  film.prepare(scene,camera,scene)
  assert.equal(draws,0)
  film.prepare(scene,camera,scene,sample)
  assert.equal(draws,1)
  assert.equal(renderer.getRenderTarget(),destination)
  assert.equal(renderer.autoClear,true)
  assert.ok(frame.viewport.equals(viewport))
  renderer.autoClear=false
  assert.throws(()=>film.prepare(scene,camera,scene,sample),/lost context/)
  assert.equal(renderer.getRenderTarget(),destination)
  assert.equal(renderer.autoClear,false)
  assert.ok(frame.viewport.equals(viewport))
})
