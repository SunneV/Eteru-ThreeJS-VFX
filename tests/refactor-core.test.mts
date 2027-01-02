import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {compileScene,instantiateScene} from '../src/core/scene.js'
import {bindEnvelopeTree} from '../src/core/layerEnvelope.js'
import {fxMaterial,compileShaderPair,clearShaderCache,shaderCacheStats,shaderCacheLimit,applyPlayEnvelope} from '../src/core/material.js'
import {encodeTrackMask} from '../src/effects/collections/tracks.js'
import {particles} from '../src/effects/classic/particles.js'
import {disposeTree} from '../src/core/dispose.js'

const sources={vertex:'void main(){gl_Position=vec4(0.);}',fragment:'void main(void){gl_FragColor=vec4(1.);}'}
test('shader cache evicts cold entries without reusing keys across clears',()=>{
  clearShaderCache()
  const hot=compileShaderPair(sources)
  const cold=compileShaderPair({...sources,fragment:'cold'})
  for(let i=2;i<shaderCacheLimit;i++)compileShaderPair({...sources,fragment:String(i)})
  assert.equal(compileShaderPair(sources),hot)
  const extra=compileShaderPair({...sources,fragment:'overflow'})
  assert.equal(shaderCacheStats().entries,shaderCacheLimit)
  assert.equal(compileShaderPair(sources),hot)
  assert.notEqual(compileShaderPair({...sources,fragment:'cold'}).key,cold.key)
  clearShaderCache()
  assert.ok(compileShaderPair(sources).key>extra.key)
  const pair=(vertex,fragment)=>compileShaderPair({vertex,fragment,colorspace:false})
  assert.notEqual(pair('ab','c').key,pair('a','bc').key)
})
// GLSL leaves pow open below zero: phones answer with NaN where a desktop multiplies.
test('whole powers are multiplied out, so a base below zero is safe on every device',()=>{
  const pair=compileShaderPair({vertex:'void main(){float a=pow(uv.x-.5,4.);}',fragment:'void main(){float a=pow(pow (b-1.,2.)-c,3.0)+pow(d,1.5)+pow(d,k);vec3 e=pow(f,vec3(2.));}'})
  assert.match(pair.vertexShader,/float whole4\(float x\)[\s\S]+a=whole4\(uv\.x-\.5\);/)
  assert.ok(pair.fragmentShader.includes('a=whole3(whole2(b-1.)-c)+pow(d,1.5)+pow(d,k);vec3 e=whole2(f);'))
  for(const n of [2,3])assert.equal(pair.fragmentShader.split('float whole'+n+'(float x)').length,2)
  // A finished source that goes through once more keeps one set of helpers.
  const again=compileShaderPair({vertex:pair.vertexShader,fragment:pair.fragmentShader})
  assert.equal(again.vertexShader,pair.vertexShader)
  assert.equal(again.fragmentShader,pair.fragmentShader)
})
test('materials isolate uniform names while preserving live shared cells',()=>{
  const uniforms={time:{value:0}}
  const a=fxMaterial({...sources,uniforms}),b=fxMaterial({...sources,uniforms})
  a.uniforms.extra={value:1}
  uniforms.time.value=5
  assert.equal(a.uniforms.time.value,5)
  a.uniforms.time={value:10}
  assert.equal(b.uniforms.time.value,5)
  assert.ok(!('extra' in b.uniforms))
  const before=a.version
  applyPlayEnvelope(a,{value:.5})
  applyPlayEnvelope(a,{value:0})
  assert.equal(a.version,before+1)
  assert.equal(a.uniforms.uPlayEnvelope.value,.5)
  assert.ok(!b.uniforms.uPlayEnvelope)
  a.dispose()
  b.dispose()
})
test('nested layer fades multiply once and restore the original opaque pass',()=>{
  const outer=new T.Group(),inner=new T.Group()
  outer.add(inner)
  const shader=fxMaterial({...sources,premultipliedAlpha:true}),basic=new T.MeshBasicMaterial({opacity:.8})
  const mesh=new T.Mesh(new T.PlaneGeometry(),[shader,basic])
  inner.add(mesh)
  const a=bindEnvelopeTree(inner),initial=shader.uniforms.uLayerOpacity
  const b=bindEnvelopeTree(outer)
  a.setAlpha(.5)
  b.setAlpha(.5)
  assert.equal(initial.value,.25)
  assert.equal(basic.opacity,.2)
  assert.ok(basic.transparent&&shader.transparent)
  assert.match(shader.fragmentShader,/gl_FragColor\*=uLayerOpacity/)
  const version=shader.version
  b.setAlpha(.75)
  assert.equal(shader.version,version)
  assert.equal(initial.value,.375)
  b.refresh()
  assert.equal(shader.uniforms.uLayerOpacity,initial)
  assert.equal(initial.value,.375)
  b.setAlpha(.5)
  assert.equal(initial.value,.25)
  b.dispose()
  assert.equal(initial.value,.5)
  a.setAlpha(1)
  assert.equal(initial.value,1)
  assert.equal(basic.opacity,.8)
  assert.ok(!basic.transparent&&!shader.transparent)
  mesh.geometry.dispose()
  basic.dispose()
  shader.dispose()
})
test('envelopes reach their exact endpoints and reuse edited materials across LOD swaps',()=>{
  const root=new T.Group(),mesh=new T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>(),original=mesh.material
  root.add(mesh)
  const layer=bindEnvelopeTree(root)
  for(const alpha of [.00005,0,.99995,1]){
    layer.setAlpha(alpha)
    assert.equal(original.opacity,alpha)
  }
  layer.setAlpha(.25)
  const other=new T.MeshBasicMaterial({opacity:.4})
  mesh.material=other
  layer.refresh()
  assert.equal(original.opacity,1)
  assert.equal(other.opacity,.1)
  original.opacity=.5
  original.transparent=true
  mesh.material=original
  layer.refresh()
  assert.equal(original.opacity,.125)
  assert.equal(other.opacity,.4)
  layer.dispose()
  assert.equal(original.opacity,.5)
  assert.equal(original.transparent,true)
  other.dispose()
  disposeTree(root)
})
test('palette tracking survives a refresh with retained colors and replacement meshes',()=>{
  const base=['#000000','#ff0000','#ffffff'],root=new T.Group()
  const layer=()=>new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:base[0]}))
  const retained=layer(),next=layer()
  root.add(retained)
  const binder=bindEnvelopeTree(root,base)
  binder.setPalette(['#00ff00',...base.slice(1)])
  root.add(next)
  binder.refresh()
  binder.setPalette(['#0000ff',...base.slice(1)])
  assert.equal(retained.material.color.getHex(),0x0000ff)
  assert.equal(next.material.color.getHex(),0x0000ff)
  binder.dispose()
  disposeTree(root)
})
test('particle passes own the original grain atlas even after a live texture swap',()=>{
  const root=new T.Group(),replacement=new T.Texture()
  particles(root,{kind:'smoke',colors:['red','gold','orange']})
  const {grain}=(root.children[0] as RenderNode).material.uniforms
  assert.ok(grain.value.isDataTexture)
  let original=0,swapped=0
  grain.value.addEventListener('dispose',()=>original++)
  replacement.addEventListener('dispose',()=>swapped++)
  grain.value=replacement
  disposeTree(root)
  ;(root.children[0] as RenderNode).material.dispose()
  assert.equal(original,1)
  assert.equal(swapped,1)
})
test('SDF uses bounded reads and preserves the exact relief border, pressure and mask thresholds',()=>{
  assert.deepEqual([...encodeTrackMask([0],[1],1).bytes],[128,255,0,0])
  const field=[0,.003,.004,.005,.006,.02,-.1,-.2,.1]
  const press=field.map((_,i)=>i/8)
  const guarded=new Proxy(field,{get(values,key){
    assert.ok(key in values,'Out-of-range sample '+String(key))
    return values[key]
  }})
  const {bytes,edge,core}=encodeTrackMask(guarded,press,3)
  for(let i=0;i<9;i++){
    const border=i<3||i>=6
    const dx=border?0:field[i+1]-field[i-1],dy=border?0:field[i+3]-field[i-3],len=Math.hypot(dx,dy)+.0001
    const enc=n=>Math.round(255*Math.max(0,Math.min(1,n)))
    assert.deepEqual([...bytes.slice(i*4,i*4+4)],[enc(.5+field[i]*5.8),enc(press[i]),border?0:enc(.5+.5*dx/len),border?0:enc(.5+.5*dy/len)])
  }
  const point=i=>[(i%3+.5)/3-.5,(Math.floor(i/3)+.5)/3-.5]
  assert.deepEqual(edge,[1,2].map(point))
  assert.deepEqual(core,[2,3,4,5,8].map(point))
})
test('compiling a barrier only changes schedule-owned fields on the targeted actor',()=>{
  const effect=Object.freeze({level:'effect',loop:true,render:Object.freeze({params:Object.freeze({strength:1})})})
  const actors=[{as:'wall',effect},{as:'second',effect}]
  const schedule=compileScene({actors,outcome:{barrier:'wall',rule:'integrity',result:'break'}})
  const [wall,second]=schedule.actors
  assert.equal(wall.doc.render.params.shieldMode,'break')
  assert.equal(wall.doc.loop,false)
  assert.equal(second.doc,effect)
  assert.equal(Reflect.get(effect.render.params,'damage'),undefined)
  assert.equal(effect.loop,true)
})
test('disposing a scene twice leaves stage and actor resources released once',()=>{
  let count=0,updates=0
  const tick=()=>{updates++}
  function factory(){
    const group=new T.Group(),mesh=new T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>()
    group.add(mesh)
    mesh.geometry.addEventListener('dispose',()=>count++)
    return {group,update:tick,dispose(){mesh.geometry.dispose();mesh.material.dispose()}}
  }
  const mist={set:tick,update:tick,begin:tick,dispose(){}}
  const scene=instantiateScene(compileScene({actors:[{as:'a',rig:{}}],stage:{}}),{createActor:factory,createStage:factory,mist})
  const active=updates
  assert.ok(active>0)
  scene.dispose()
  scene.dispose()
  scene.update(1)
  scene.setMist(true)
  scene.setLOD(2)
  assert.equal(scene.getCamera(),null)
  assert.equal(scene.group.children.length,0)
  assert.equal(updates,active)
  assert.equal(count,2)
})
