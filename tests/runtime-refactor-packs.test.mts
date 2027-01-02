import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {effects} from '../src/catalog/collection.js'
import {stateFor} from '../src/core/document/state.js'
import {disposeTree} from '../src/core/dispose.js'
import {vault} from '../src/packs/vault/index.js'
import {variants} from '../src/packs/vault/variants.js'
import {bastion} from '../src/packs/bastion/renderer.js'
import {projectSurface} from '../src/packs/bastion/flatSurface.js'
import {bolide} from '../src/packs/bolide/index.js'
import {headAt,flights} from '../src/packs/bolide/motion.js'
import {judgment} from '../src/packs/judgment/index.js'
import {centerAt} from '../src/packs/judgment/motion.js'
import {pattern,flightRail} from '../src/packs/judgment/flatPaths.js'

const packs={vault,bastion,bolide,judgment}
const recipe=id=>({...stateFor(effects.find(e=>e.id===id)),lod:0})

test('the Vault dispatch table covers precisely the non-sculpted effects',()=>{
  const catalog=effects.filter(e=>e.kind==='vault')
  const ids=catalog.filter(e=>!e.reliquaryMode&&e.markStyle!=='vault-prism').map(e=>e.variant)
  assert.equal(catalog.length,100)
  assert.deepEqual(Object.keys(variants).map(Number),ids)
  assert.equal(new Set(Object.values(variants)).size,ids.length)
  for(const fn of Object.values(variants))assert.ok(fn.name)
})

test('Vault reuses the index until stroke boundaries change and coalesces pending seeks',t=>{
  const group=new T.Group(),state=recipe(2732),tick=vault(group,state)
  t.after(()=>disposeTree(group))
  const lines=(group.getObjectByName('Vault · filigree') as RenderNode).geometry
  const {index}=lines
  const uploaded=index.array.slice()
  function draw(){
    for(const {start,count} of index.updateRanges){
      assert.equal(start%6,0)
      assert.equal(count%6,0)
      uploaded.set(index.array.subarray(start,start+count),start)
    }
    assert.deepEqual(uploaded,index.array)
    index.clearUpdateRanges()
  }
  tick(state.duration*.27)
  assert.ok(lines.drawRange.count>0)
  draw()
  const stable=index.version
  tick(state.duration*.27,-.8,.14)
  assert.equal(index.version,stable)
  assert.deepEqual(index.updateRanges,[])
  for(const phase of [.39,.43,.48,.56,.63,.74])tick(state.duration*phase)
  assert.ok(index.version>stable+1)
  assert.equal(index.updateRanges.length,1)
  assert.ok(index.updateRanges[0].count<index.array.length)
  draw()
  tick(0)
  assert.equal(lines.drawRange.count,0)
  tick(state.duration*.39)
  draw()
  for(let j=0;j<lines.drawRange.count;j+=6){
    const first=j/3
    if(uploaded[j]===uploaded[j+1])assert.ok(uploaded.subarray(j,j+6).every(x=>x===first))
    else assert.deepEqual(Array.from(uploaded.subarray(j,j+6)),[first,first+1,first+2,first+2,first+1,first+3])
  }
})

test('Vault keeps emitter-local static goblet bands and shared chain geometry across both pans',()=>{
  const cup=new T.Group(),balance=new T.Group()
  const cfg=recipe(2711),tick=vault(cup,cfg)
  const rings=[]
  cup.traverse((o:RenderNode)=>{if(o.isInstancedMesh&&o.instanceMatrix.count===150)rings.push(o)})
  assert.equal(rings.length,1)
  const {instanceMatrix}=rings[0]
  const version=instanceMatrix.version
  for(const phase of [.13,.41,.69,.31])tick(cfg.duration*phase)
  assert.equal(rings[0].count,32)
  assert.equal(instanceMatrix.version,version)
  vault(balance,recipe(2761))
  const chains=[]
  balance.traverse((o:RenderNode)=>{
    if(o.geometry?.type==='TubeGeometry'&&o.geometry.parameters.tubularSegments===2)chains.push(o.geometry)
  })
  assert.equal(chains.length,6)
  assert.equal(new Set(chains).size,3)
  disposeTree(cup)
  disposeTree(balance)
})

test('pack meshes release each local geometry, material and instance buffer exactly once',()=>{
  for(const id of [2701,2711,2732,2733,2761,2773,2778,4501,4536,4561,4599,4601,4640]){
    const state=recipe(id),root=new T.Group(),tick=packs[state.kind](root,state)
    const calls=new Map()
    const watch=resource=>{
      if(!resource||resource.userData?.shared||calls.has(resource))return
      calls.set(resource,0)
      resource.addEventListener('dispose',()=>calls.set(resource,calls.get(resource)+1))
    }
    root.traverse((o:RenderNode)=>{
      watch(o.geometry)
      if(o.isInstancedMesh)watch(o)
      for(const m of [o.material].flat())watch(m)
    })
    tick(state.duration*.65,-.18,.36)
    assert.ok(calls.size>2)
    assert.ok(Array.from(calls.values()).every(n=>n===0))
    disposeTree(root)
    for(const [object,count] of calls)assert.equal(count,1,id+' '+object.type)
  }
})

test('rock subdivision samples never expose shared mutable buffers to active emitters',t=>{
  for(const lod of [0,1,2,3]){
    function rock(){
      const state={...recipe(4601),lod},root=new T.Group()
      t.after(()=>disposeTree(root))
      bolide(root,state)
      return (root.getObjectByName('Bolide / Ablating mantle') as RenderNode).geometry
    }
    const first=rock(),second=rock()
    const ref=new T.IcosahedronGeometry(1,[17,12,8,5][lod])
    for(const [name,attribute] of Object.entries(ref.attributes)){
      const a=first.getAttribute(name),b=second.getAttribute(name)
      assert.equal(a.constructor,attribute.constructor)
      assert.notEqual(a.array.buffer,b.array.buffer)
      a.array.fill(-7)
      assert.deepEqual(b.array,attribute.array)
    }
    ref.dispose()
  }
})

test('projected panels reuse static contours and refresh on damage, seed and resolution changes',()=>{
  const project=(damage,seed,split=true,low=false)=>projectSurface(39,low,split,damage,seed,i=>(Math.sin(i+seed)+1)/2)
  const original=project(.7,21),x=original.X.slice(),edges=original.edges.slice(),runs=original.runs.slice()
  assert.equal(project(.7,21),original)
  assert.notDeepEqual(project(.7,22).X,x)
  assert.notDeepEqual(project(.22,21).X,x)
  const intact=project(.7,21,false).X.slice()
  assert.notDeepEqual(intact,x)
  assert.deepEqual(project(.1,22,false).X,intact)
  const restored=project(.7,21)
  assert.deepEqual(restored.X,x)
  assert.deepEqual(restored.runs,runs)
  assert.deepEqual(restored.edges,edges)
  assert.notEqual(project(.7,21,true,true),original)
  assert.deepEqual(project(.7,21).X,x)
})

test('canvas motion samples respect optional targets and preserve independent return values',()=>{
  const state=recipe(4634),body=flights(state).at(-1)
  const point=headAt(state,.35,body),scratch=[]
  assert.notEqual(point,headAt(state,.35,body))
  assert.equal(headAt(state,.35,body,scratch),scratch)
  assert.deepEqual(point,scratch)
  for(const effect of effects.filter(e=>e.kind==='judgment')){
    const state=recipe(effect.id),cache=pattern(state.seed)
    const rail=flightRail(state,.82,.39,85,cache)
    for(let i=0;i<86;i++){
      const d=.82*i/85,k=i*4
      const [x,y,z]=centerAt(state,d)
      assert.equal(rail[k],x)
      assert.equal(rail[k+1],y-z*.094)
      assert.equal(rail[k+2],d)
    }
  }
})
