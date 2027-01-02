import test from 'node:test'
import assert from 'node:assert/strict'
import {DataTexture,Group,PerspectiveCamera,PointLight,Scene,Vector4} from 'three'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {footprint,previewCache} from '../src/engine/cache.js'
import {awaitFrame,warmScene} from '../src/engine/sceneWarmup.js'
import {stagePreview} from '../src/engine/stagePreview.js'
import {stagePlayback} from '../src/engine/stagePlayback.js'

interface WarmupState {
  quality?:string
  fx?:{dispose():void,group:Group}
  cold?:boolean
  prepareSelection?:(...args:never[])=>unknown
  warming?:boolean
}


function preview(t){
  const scene=new Scene(),camera=new PerspectiveCamera(),cache=previewCache(),calls=[]
  const filmTarget={},prior={}
  let target=prior
  const baseRenderer={
    shadowMap:{},getRenderTarget:()=>target,setRenderTarget:value=>{target=value},
    compile(){assert.equal(target,filmTarget);calls.push('compile')},
    initTexture(map){calls.push(map)}
  }
  const renderer:typeof baseRenderer & {compileAsync?:(...args:never[])=>unknown}=baseRenderer
  const backdrop={
    glow:new PointLight(),studio:{visible:false},applyBackdrop(){},
    updatePreviewLight(_,time){calls.push(time)}
  }
  const context={scene,camera,renderer,cache,backdrop,controls:{getDistance:()=>10},providers:{} as {whenAssetsReady?:()=>Promise<void>},
    direct:(_s,_t,_p,draw)=>draw({hit:0}),captureSession:{active:false}}
  const baseState={settings:defaultState(4767),prepared:new WeakSet(),world:{group:{visible:false}},
    film:{preparePasses(){
      return {target:filmTarget,upload(){
        assert.equal(target,filmTarget)
        calls.push('sample')
      }}
    }}}
  const state:typeof baseState & WarmupState=baseState
  const {configure}=stagePreview(state,context,{
    environment(){},reset(){},clearDoc(){},setQuality(value){state.quality=value}
  })
  const {prewarm}=stagePlayback(state,context,{
    releaseOutgoing(){},render(){assert.equal(target,prior);calls.push('draw')}
  })
  configure(state.settings)
  t.after(()=>{state.fx.dispose();cache.clear()})
  return {state,context,configure,prewarm,calls}
}

test('the first selected LOD is ready before playback, cached picks skip it and seeds keep their own buffers',async t=>{
  const {state,context,configure,prewarm,calls}=preview(t)
  const late=new Group()
  const map=new DataTexture(new Uint8Array(32),4,2)
  late.visible=false
  late.userData.warmTextures=()=>[map,map]
  state.fx.group.add(late)
  assert.equal(footprint(late),32)
  assert.equal(state.cold,true)
  const {compile}=context.renderer
  context.renderer.compile=()=>{
    assert.equal(late.visible,true)
    assert.equal(late.frustumCulled,false)
    compile()
  }
  await prewarm(phase=>calls.push(phase),.25)
  assert.deepEqual(calls,[0,'shaders','compile','upload',map,'sample','frame',.25,'draw'])
  assert.equal(late.visible,false)
  assert.equal(late.frustumCulled,true)
  assert.equal(state.cold,false)
  assert.equal(state.prepareSelection,false)
  const previous=state.fx,original=state.settings
  configure({...original,scale:1.2})
  assert.equal(state.cold,false)
  configure(defaultState(4))
  assert.equal(state.cold,true)
  configure(original)
  assert.equal(state.fx,previous)
  assert.equal(state.cold,false)
  configure({...original,seed:original.seed+1})
  assert.equal(state.cold,true)
})

test('a render-only backend never waits on unsupported shader precompilation',async t=>{
  const {state,context,configure,prewarm,calls}=preview(t)
  delete context.renderer.compile
  configure(defaultState(4))
  assert.equal(state.cold,false)
  await prewarm()
  assert.deepEqual(calls,[])
  configure(defaultState(4767))
  assert.equal(state.cold,false)
})

for(const phase of ['assets','shaders'])test('a later choice can interrupt pending '+phase,{timeout:5000},async t=>{
  const {state,context,configure,prewarm,calls}=preview(t)
  const entered=Promise.withResolvers<void>(),pending=Promise.withResolvers<void>()
  const start=()=>{entered.resolve();return pending.promise}
  if(phase==='assets')context.providers.whenAssetsReady=start
  else context.renderer.compileAsync=start
  const first=prewarm()
  await entered.promise
  configure(defaultState(4))
  await first
  assert.ok(!calls.includes('draw'))
  assert.equal(state.cold,true)
  delete context.providers.whenAssetsReady
  delete context.renderer.compileAsync
  await prewarm()
  pending.resolve()
  assert.equal(state.cold,false)
  assert.equal(calls.filter(v=>v==='draw').length,1)
  assert.equal(state.warming,null)
})

test('the direct canvas path restores its viewport and an actor even when a draw fails',async()=>{
  const scene=new Scene(),effect=new Group(),actor=new Group()
  scene.add(effect,actor)
  actor.visible=false
  let viewport=new Vector4(2,3,640,480),target={}
  const previous=target,stored=viewport.clone()
  const renderer={
    shadowMap:{},setRenderTarget:value=>{target=value},getRenderTarget:()=>target,
    getViewport:out=>out.copy(viewport),setViewport:(...values)=>{viewport=values.length===1?values[0]:new Vector4(...values)},
    compile(){assert.equal(target,null)},
    render(){
      assert.equal(actor.visible,true)
      assert.deepEqual(viewport,new Vector4(0,0,1,1))
      throw Error('failed upload')
    }
  }
  await assert.rejects(warmScene(renderer,scene,new PerspectiveCamera(),effect,()=>{},null,{film:false,actor}),/failed upload/)
  assert.equal(target,previous)
  assert.deepEqual(viewport,stored)
  assert.equal(actor.visible,false)
})

test('the GPU fence is polled without a blocking wait and is released on success, failure and cancellation',async()=>{
  for(const end of ['ready','failed','aborted']){
    const owner=new AbortController(),fence={}
    let polls=0,deleted=0
    const gl={ALREADY_SIGNALED:1,CONDITION_SATISFIED:2,WAIT_FAILED:3,
      isContextLost:()=>false,fenceSync:()=>fence,flush(){},
      clientWaitSync(item,flags,timeout){
        assert.equal(item,fence)
        assert.equal(flags,0)
        assert.equal(timeout,0)
        if(++polls===1){
          if(end==='aborted')owner.abort()
          return 0
        }
        return end==='ready'?2:3
      },
      deleteSync(item){assert.equal(item,fence);deleted++}
    }
    const result=awaitFrame({getContext:()=>gl},owner.signal)
    if(end==='failed')await assert.rejects(result,/GPU frame/)
    else await result
    assert.equal(deleted,1)
    assert.equal(polls,end==='aborted'?1:2)
  }
})
