import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {previewCache} from '../src/engine/cache.js'
import {visibleMaterials} from '../src/engine/sceneWarmup.js'
import {stagePreview} from '../src/engine/stagePreview.js'
import {stagePlayback} from '../src/engine/stagePlayback.js'

interface PreviewState {
  film?:Record<string,unknown>
  quality?:string
  fx?:{dispose():void,group:T.Group}
  drawn?:boolean
  sceneDoc?:unknown
  previewActor?:unknown
}


function preview(t,{modest=false,parallel=true,film=true}={}){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const cache=previewCache(),links=[],calls=[]
  const baseState={settings:defaultState(4),world:{group:{visible:false}}}
  const state:typeof baseState & PreviewState=baseState
  if(film)state.film={prepare(group,eye,lighting){
    assert.equal(eye,camera)
    assert.equal(lighting,scene)
    const meshes=[]
    group.traverse(o=>{if(o.isMesh)meshes.push(o)})
    links.push(meshes)
    calls.push('link')
  }}
  const backdrop={
    glow:new T.PointLight(),studio:{visible:false},applyBackdrop(){},
    updatePreviewLight(){calls.push('pose')},updateLights(){}
  }
  const renderer={extensions:{has:name=>parallel&&name==='KHR_parallel_shader_compile'},shadowMap:{}}
  const context={scene,camera,cache,modest,renderer,providers:{},backdrop,controls:{getDistance:()=>10},
    direct:(settings,time,target,draw)=>draw({hit:0}),captureSession:{active:false}}
  const {configure,preparePreview}=stagePreview(state,context,{
    environment(){},setQuality(q){state.quality=q},reset(){},clearDoc(){}
  })
  const {renderFrame}=stagePlayback(state,context,{releaseOutgoing(){},render(){calls.push('draw')}})
  t.after(()=>{state.fx.dispose();cache.clear()})
  configure(state.settings)
  // Whoever follows a link waits for this one, with little memory too.
  renderFrame(.01)
  assert.equal(links.length,parallel&&film?1:0)
  assert.deepEqual(calls,parallel&&film?['pose','link','draw']:['pose','draw'])
  links.length=calls.length=0
  return {state,links,calls,configure,preparePreview,renderFrame}
}

test('an oversized oak fits the preview clearing without rescaling its source or the next effect',t=>{
  const {state,configure,preparePreview}=preview(t)
  const oak={...defaultState(5172),scale:1.6}
  preparePreview(oak)
  configure(oak)
  assert.equal(oak.scale,1.6)
  assert.equal(state.settings.scale,.2)
  const cached=state.fx
  configure({...oak,scale:.8})
  assert.equal(state.fx,cached)
  assert.equal(state.settings.scale,.1)
  assert.equal(state.fx.group.children[0].scale.x,.1)
  const pine=defaultState(5188)
  configure(pine)
  assert.equal(state.settings.scale,pine.scale)
  assert.equal(state.fx.group.children[0].scale.x,pine.scale*pine.size)
})

test('link only the visible pose once, after update and before the first positive-time draw',t=>{
  const {configure,state,links,calls,renderFrame}=preview(t)
  configure(defaultState(4767))
  renderFrame(0)
  assert.equal(links.length,0)
  calls.length=0
  renderFrame(.25)
  assert.deepEqual(calls,['pose','link','draw'])
  const visible=[],all=[]
  state.fx.group.traverseVisible((o:RenderNode)=>{if(o.isMesh&&o.material.visible)visible.push(o)})
  state.fx.group.traverse((o:RenderNode)=>{if(o.isMesh)all.push(o)})
  assert(visible.length>0&&visible.length<all.length)
  assert.deepEqual(links[0].map(o=>o.uuid),visible.map(o=>o.uuid))
  renderFrame(.5)
  configure({...state.settings,seed:123})
  renderFrame(.75)
  assert.equal(links.length,1)
})

test('a first picture of second zero links what it shows, and the rest with the next frame',t=>{
  const {configure,state,links,renderFrame}=preview(t)
  state.drawn=false
  configure(defaultState(4767))
  renderFrame(0)
  renderFrame(.25)
  renderFrame(.5)
  assert.equal(links.length,2)
  assert(links[1].length>=links[0].length)
})

test('revisits, completed hover previews and superseded selections do not queue another batch',t=>{
  const {configure,preparePreview,renderFrame,links}=preview(t)
  const next=defaultState(1)
  preparePreview(next)
  assert.equal(links.length,1)
  configure(next)
  renderFrame(.1)
  configure(defaultState(515))
  configure(defaultState(4))
  renderFrame(.1)
  assert.equal(links.length,1)
})

test('leave the regular draw path intact without parallel linking, film or memory headroom',t=>{
  for(const options of [{parallel:false},{film:false},{modest:true}]){
    const {configure,renderFrame,links,calls}=preview(t,options)
    configure(defaultState(412))
    renderFrame(.1)
    assert.equal(links.length,0)
    assert.equal(calls.at(-1),'draw')
  }
})

test('do not link a standalone preview while a scene or actor owns the frame',t=>{
  const {state,configure,renderFrame,links}=preview(t)
  configure(defaultState(1))
  state.sceneDoc={update(){},duration:2,group:new T.Group()}
  renderFrame(.1)
  state.sceneDoc=null
  state.previewActor={update(){}}
  renderFrame(.1)
  assert.equal(links.length,0)
})

test('the compile view skips hidden descendants, hidden materials and duplicate lights without reparenting',()=>{
  const root=new T.Group(),hidden=new T.Group(),active=new T.Mesh(),muted=new T.Mesh()
  hidden.visible=false
  ;(muted.material as T.Material).visible=false
  hidden.add(new T.Mesh())
  root.add(hidden,active,muted,new T.PointLight())
  const view=visibleMaterials(root),nodes=[]
  view.traverse(o=>nodes.push(o))
  assert.deepEqual(nodes.map(o=>o.uuid),[root.uuid,active.uuid])
  assert.equal(active.parent,root)
  assert.equal(hidden.visible,false)
  assert.equal(view.children.length,0)
  root.traverse((o:RenderNode)=>{o.geometry?.dispose();o.material?.dispose()})
})
