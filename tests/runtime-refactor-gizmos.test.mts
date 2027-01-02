import {mockRect} from './lib/layout.mjs'
import type {DisposeSource,RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {parseHTML} from 'linkedom'
import {createCreativeGizmos} from '../src/engine/creativeGizmos.js'
import {moveDraft} from '../src/engine/gizmoDrag.js'
import {createDebugGizmos} from '../src/engine/debugGizmos.js'

test('debug markers and bounds are pooled, update live positions and hide stale entries',()=>{
  const debug=createDebugGizmos()
  const group=new T.Mesh(new T.BoxGeometry(2,2,2),new T.MeshBasicMaterial())
  const instance={group,anchors:new Map([['hero.muzzle',[1,2,3]]])}
  const doc={actors:[{as:'hero',rig:true},...Array.from({length:6},(_,i)=>({as:'actor'+i,rig:true}))]}
  debug.setFlags({anchors:true,bounds:true})
  debug.setDocument(doc)
  debug.update(instance,0)
  const anchors=debug.group.getObjectByName('debugAnchors')
  const bounds=debug.group.getObjectByName('debugBounds')
  assert.equal(anchors.children.length,96)
  assert.equal(new Set(anchors.children.map((o:RenderNode)=>o.geometry)).size,2)
  assert.equal(bounds.children.length,1)
  const ids=anchors.children.map(o=>o.id)
  const box=bounds.children[0]
  const initial=debug.getReadout()
  assert.equal(initial.sockets.length,32)
  assert.deepEqual(initial.bounds.min,[-1,-1,-1])
  const tracked=new Set<DisposeSource>()
  debug.group.traverse((o:RenderNode)=>{
    if(o.geometry)tracked.add(o.geometry)
    if(o.material)tracked.add(o.material)
  })
  let releases=0
  for(const item of tracked)item.addEventListener('dispose',()=>releases++)
  instance.anchors.set('hero.muzzle',[4,5,6])
  group.position.set(1,2,3)
  for(let i=0;i<120;i++)debug.update(instance,i/60)
  assert.equal(releases,0)
  assert.deepEqual(anchors.children.map(o=>o.id),ids)
  assert.equal(bounds.children[0],box)
  const muzzle=readout=>readout.sockets.find(s=>s.name==='hero.muzzle').position
  assert.deepEqual(muzzle(initial),[1,2,3])
  assert.deepEqual(muzzle(debug.getReadout()),[4,5,6])
  assert.deepEqual(debug.getReadout().bounds.min,[0,1,2])
  debug.setDocument(null)
  debug.update({group:new T.Group()},1)
  assert.equal(box.visible,false)
  assert.equal(debug.getReadout().bounds,null)
  assert.equal(anchors.children.filter(o=>o.visible).length,2)
  const fallbackColor=(anchors.children[0] as RenderNode).material
  fallbackColor.addEventListener('dispose',()=>releases++)
  debug.setDocument(doc)
  debug.update(instance,0)
  assert.equal(box.visible,true)
  assert.equal(anchors.children.filter(o=>o.visible).length,96)
  debug.dispose()
  debug.dispose()
  assert.equal(releases,tracked.size+1,'includes the palette entry for the fallback origin')
  group.geometry.dispose()
  group.material.dispose()
})

function creativeFixture({canvas,overlayHost}:{canvas?:HTMLElement,overlayHost?:HTMLElement}={}) {
  const camera = new T.PerspectiveCamera(38,1.5,.1,100)
  camera.position.set(0,4,10)
  camera.lookAt(0,1,0)
  const baseLayer = {as:'arrow',transform:{position:[0,1,0]},
    motion:{mode:'spline',points:[[-2,1,-1],[0,2,0],[2,1,1]]}}
  const layer:typeof baseLayer & {array?:Record<string,unknown>}=baseLayer
  const raw:import('../src/core/editorPorts.js').Project = {level:'composition',layers:[layer]}
  const clones = [[0,0,0],[1,.1,1],[2,1,1]]
  const instance = {
    getLayerStates({motionCurves}) {
      assert.equal(motionCurves,false)
      return [{as:layer.as,active:true,livePosition:[0,1,0],clonePositions:clones.map(p=>p.slice())}]
    }
  }
  const g = createCreativeGizmos({
    canvas,overlayHost,getStage:()=>({camera}),getDoc:()=>({raw}),getSelectedLayer:()=>layer.as
  })
  g.setEnabled(true)
  return {g,clones,raw,layer,frame:()=>g.update(instance)}
}

test('wire uploads respond to real coordinate edits, including in-place spline changes',()=>{
  const {g,frame,layer,clones} = creativeFixture()
  g.setTool('rotate')
  frame()
  const paths = g.group.getObjectByName('creativePaths')
  const handles = g.group.getObjectByName('creativeHandles')
  const [cloneLine,curve] = paths.children.filter((o:RenderNode)=>o.isLine)
  const fan = handles.children.find((o:RenderNode)=>o.isLine)
  const attrs = [cloneLine,curve,fan].map((o:RenderNode)=>o.geometry.attributes.position)
  const versions = attrs.map(a=>a.version)
  for (let i=0;i<120;i++) frame()
  assert.deepEqual(attrs.map(a=>a.version),versions)
  clones[1][1] = 4
  layer.motion.points[1][1] = 9
  layer.array = {arcDeg:150}
  frame()
  assert.deepEqual(attrs.map(a=>a.version),versions.map(v=>v+1))
  assert.equal(attrs[0].getY(1),4)
  assert.equal(attrs[1].getY((attrs[1].count-1)/2),9)
  assert.ok((cloneLine as RenderNode).geometry.boundingSphere.containsPoint(new T.Vector3(...clones[1])))
  let releases = 0
  const old = (cloneLine as RenderNode).geometry
  old.addEventListener('dispose',()=>releases++)
  clones.push([0,2,3])
  frame()
  assert.equal(releases,1)
  assert.notEqual((cloneLine as RenderNode).geometry,old)
  assert.equal((cloneLine as RenderNode).geometry.attributes.position.count,4)
  g.dispose()
  assert.equal(releases,1)
})

test('radius and angle drag previews only replace edited branches of the snapshot',()=>{
  const effect = {render:{params:{maxRadius:1}}}
  const baseInitial = {effect,transform:{position:[0,0,0]}}
  const initial:typeof baseInitial & {array?:Record<string,unknown>}=baseInitial
  const gesture = {initial,tag:'scale:radius',origin:new T.Vector3(),delta:new T.Vector3(),start:new T.Vector3()}
  const draft = () => moveDraft(gesture,{},new T.Vector3(2,0,0),{}).layer
  const first = draft()
  assert.equal(initial.effect.render.params.maxRadius,1)
  assert.equal(first.effect.render.params.maxRadius,2)
  assert.equal(first.transform,initial.transform)
  initial.array = {count:3,radius:5}
  const second = draft()
  assert.equal(second.array.radius,2)
  assert.equal(second.effect,effect)
  gesture.tag = 'angle:arc'
  assert.equal(draft().array.arcDeg,180)
  assert.deepEqual(initial.array,{count:3,radius:5})
})

test('label and guide layout batches reads, tracks moved and replaced panels, and disconnects',()=>{
  const {document} = parseHTML('<body><main></main><div id="hud"><div class="wsDock"></div></div>'+
    '<div id="score"></div><div id="studioProBar"></div><div id="creativeInspector"></div>'+
    '<div id="creativeToolbelt"></div><div id="creativeShelf"></div></body>')
  const view:EventTarget & {ResizeObserver?:new(cb:()=>void)=>object,MutationObserver?:new(cb:()=>void)=>object} = new EventTarget()
  const watching = new Set()
  let resize,change,pending = [],disconnects = 0,reads = 0
  view.ResizeObserver = class {
    constructor(cb){resize=cb}
    observe(target){watching.add(target)}
    unobserve(target){watching.delete(target)}
    disconnect(){watching.clear();disconnects++}
  }
  view.MutationObserver = class {
    constructor(cb){change=cb}
    observe(){}
    takeRecords(){return pending.splice(0)}
    disconnect(){disconnects++}
  }
  const viewport = mockRect(0,0,900,600)
  const panelBox = mockRect(0,0,90,35)
  const canvas = Object.assign(new EventTarget(),{
    ownerDocument:{defaultView:view,querySelector:selector=>document.querySelector(selector)},
    getBoundingClientRect(){reads++;return viewport}
  })
  const host = document.querySelector('main')
  const {g,frame,raw} = creativeFixture({canvas:canvas as unknown as HTMLElement,overlayHost:host})
  const overlay = host.querySelector('#creativeViewportOverlay')
  overlay.getBoundingClientRect = canvas.getBoundingClientRect
  for (const panel of document.querySelectorAll('div:not(#creativeViewportOverlay)')) {
    panel.getBoundingClientRect = () => {reads++;return panelBox}
  }
  frame()
  const label = host.querySelector<HTMLElement>('[data-cr-pin="arrow"]')
  assert.equal(label.style.left,'379.0px')
  assert.equal(label.style.top,'261.0px')
  assert.ok(host.querySelector('[data-guide="height"]'))
  assert.equal(reads,8)
  for (let i=0;i<120;i++) frame()
  assert.equal(reads,8)
  const old = document.querySelector('#creativeInspector')
  old.getBoundingClientRect = () => viewport
  pending.push({target:old})
  frame()
  assert.equal(label.hidden,true)
  const next = document.createElement('div')
  next.id = old.id
  next.getBoundingClientRect = () => panelBox
  old.replaceWith(next)
  change()
  frame()
  assert.equal(label.hidden,false)
  assert.ok(watching.has(next))
  assert.ok(!watching.has(old))
  viewport.width = 1000
  resize()
  frame()
  assert.equal(label.style.left,'429.0px')
  viewport.width = 1020
  view.dispatchEvent(new Event('scroll'))
  frame()
  assert.equal(label.style.left,'439.0px')
  raw.layers[0] = {as:'other'}
  frame()
  assert.equal(label.parentNode,null)
  const before = disconnects
  g.dispose()
  assert.equal(disconnects,before+2)
  assert.equal(watching.size,0)
  assert.equal(host.children.length,0)
})

test('overlapping pins cycle only for clicks, including Alt solo and cancelled drags',t=>{
  const camera = new T.PerspectiveCamera(38,1.5,.1,100)
  camera.position.set(0,0,9)
  camera.lookAt(0,0,0)
  const handlers=new Map(), actions=[]
  const canvas={
    style:{},dataset:{},
    getBoundingClientRect:()=>({left:0,top:0,width:900,height:600}),
    addEventListener(type,fn){handlers.set(type,fn)},
    removeEventListener(type){handlers.delete(type)}
  }
  const doc={level:'composition',layers:['near','far'].map((as,index)=>({
    as,transform:{position:[0,0,1-index*2]}
  }))}
  const g=createCreativeGizmos({
    canvas:canvas as unknown as HTMLElement,getStage:()=>({camera}),getDoc:()=>({raw:doc}),
    onSelectLayer:as=>actions.push('select-'+as),onToggleSolo:as=>actions.push('solo-'+as)
  })
  t.after(()=>g.dispose())
  g.setEnabled(true)
  g.setTool('select')
  g.update(null)
  const send=(type,options={})=>handlers.get(type)({
    pointerId:4,button:0,clientX:450,clientY:300,preventDefault(){},stopImmediatePropagation(){},...options
  })
  send('pointerdown')
  send('pointerup')
  send('pointerdown')
  send('pointermove',{clientX:455})
  send('pointerup')
  send('pointerdown')
  send('pointercancel')
  send('pointerdown',{altKey:true})
  send('pointerup',{altKey:true})
  send('pointerdown')
  send('pointerup',{clientX:454})
  assert.deepEqual(actions,['select-near','solo-far','select-near'])
  g.dispose()
  assert.equal(handlers.size,0)
})
