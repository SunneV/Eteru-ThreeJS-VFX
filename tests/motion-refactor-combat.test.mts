import type {DisposeSource,RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCombat} from '../src/combat/runtime.js'
import {createBarrierOverlay} from '../src/combat/barrierOverlay.js'
import {barrierCatalog} from '../src/combat/barrierCatalog.js'
import {createAngelImpact} from '../src/combat/angelImpact.js'
import {byBeat,byTarget,lastContact} from '../src/combat/events.js'
import {elements,planCombat} from '../src/combat/plan.js'
import {mistForces} from '../src/combat/mistForces.js'
import {strip,sparks} from '../src/combat/surfaces.js'
import {createLightning} from '../src/combat/lightning.js'
import {disposeTree} from '../src/core/dispose.js'

const colors=elements.fire.colors.map(value=>new T.Color(value))
const volley={type:'volley',variant:'rain',count:6,enemies:10,shots:24,seed:46,compact:true}

test('volley buckets retain original references and order, including ties and overtakes',()=>{
  const plan=planCombat(volley)
  assert.equal(plan.events.length,144)
  const beats=byBeat(plan),targets=byTarget(plan)
  for(const [i,events] of beats.entries()){
    assert.deepEqual(events,plan.events.filter(e=>e.beat===i))
    for(const e of events)assert.equal(e,plan.events[e.id])
  }
  for(const [i,events] of targets.entries()){
    assert.deepEqual(events,plan.events.filter(e=>e.target===i))
    const sorted=events.toSorted((a,b)=>a.contact-b.contact)
    for(const {contact} of sorted)for(const t of [contact-.01,contact,contact+.01]){
      assert.equal(lastContact(sorted,t),sorted.findLastIndex(e=>e.contact<=t))
    }
  }
  assert.equal(lastContact([],1),-1)
  assert.equal(lastContact([{contact:1},{contact:1},{contact:2}],1),1)
})

test('camera snapshots and launch sockets remain independent across seeks and parent movement',t=>{
  const fx=createCombat({type:'special',camera:'cinema',count:1})
  t.after(()=>fx.dispose())
  const {hero}=fx.cast
  const p=hero.point('weapon_tip'),held=p.clone(),out=new T.Vector3()
  assert.equal(hero.point('weapon_tip',out),out)
  assert.deepEqual(out,p)
  const parent=new T.Group()
  parent.add(fx.group)
  parent.position.set(1,-2,3)
  assert.ok(hero.point('weapon_tip').distanceTo(out.copy(p).add(parent.position))<1e-8)
  assert.deepEqual(hero.point('missing'),hero.point('origin'))
  const beat=fx.plan.beats[0],at=beat.angel.hover
  fx.update(at)
  const camera=fx.getCamera(at),copy=structuredClone(camera)
  for(const value of [0,beat.release,beat.angel.contact,at]){
    fx.update(value)
    fx.getCamera(value)
  }
  assert.deepEqual(camera,copy)
  assert.deepEqual(p,held)
})

test('paused plumage follows the back and updates skinning only when the local pose changes',t=>{
  for(const compact of [false,true]){
    const fx=createCombat({type:'special',compact})
    t.after(()=>fx.dispose())
    const b=fx.plan.beats[0],at=b.angel.hover
    fx.update(at)
    const [root]=fx.angel.roots,mesh:RenderNode=root.children[0]
    assert.ok(root.visible)
    const before=mesh.instanceMatrix.array.slice(),version=mesh.instanceMatrix.version
    fx.update(at)
    assert.equal(mesh.instanceMatrix.version,version)
    fx.angel.setOptions({wingSpan:1.35,wingMotion:'butterfly'})
    fx.update(at)
    assert.ok(mesh.instanceMatrix.version>version)
    assert.notDeepEqual(mesh.instanceMatrix.array,before)
    fx.angel.setOptions({wingSpan:1,wingMotion:'falcon'})
    fx.update(0)
    fx.update(at)
    assert.deepEqual(mesh.instanceMatrix.array,before)
  }
})

test('sparks replace the pending GPU range after a seek and respect pool capacity',t=>{
  const group=new T.Group(),dust=sparks(group,16),point=new T.Vector3(),axis=new T.Vector3(1,0,0)
  t.after(()=>disposeTree(group))
  const mesh:RenderNode=group.children[0]
  for(const count of [3,1,0,10,19,4]){
    dust.clear()
    const version=mesh.instanceMatrix.version
    for(let i=0;i<count;i++)dust.emit(point.set(i,i+2,i-3),axis,.2,1.3,colors[0])
    dust.flush()
    const n=Math.min(count,16)
    assert.equal(mesh.visible,n>0)
    assert.equal(mesh.count,n)
    assert.equal(mesh.instanceMatrix.version,version+Number(n>0))
    if(n===0)continue
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
      assert.deepEqual(attr.updateRanges,n===16?[]:[{start:0,count:n*attr.itemSize}])
    }
    const matrix=new T.Matrix4()
    mesh.getMatrixAt(n-1,matrix)
    assert.deepEqual(new T.Vector3().setFromMatrixPosition(matrix),new T.Vector3(n-1,n+1,n-4))
  }
})

test('a moving endpoint still invalidates a ribbon sampled at the same timestamp',t=>{
  const group=new T.Group(),ribbon=strip(group,colors,1,8)
  t.after(()=>disposeTree(group))
  const pos=ribbon.mesh.geometry.attributes.position as import('three').BufferAttribute
  let anchor=1
  const sample=(u,a,b)=>{a.set(u,1.13,0);b.set(u,u===1?anchor:1,3)}
  ribbon.draw(.4,.8,sample)
  const first=pos.version
  ribbon.draw(.4,.6,sample)
  assert.equal(pos.version,first)
  anchor=2
  ribbon.draw(.4,.6,sample)
  assert.equal(pos.version,first+1)
  assert.equal(pos.getY(pos.count-1),2)
})

test('a changing lightning fork updates live index ranges, including regrowth before render',t=>{
  const group=new T.Group(),draw=createLightning(group,colors,()=>{})
  t.after(()=>disposeTree(group))
  const geo=(group.children[0] as RenderNode).geometry,beat={ready:0,release:1,power:1}
  const origin=new T.Vector3(-3,1,0)
  const shot={variant:'arc',origin,end:new T.Vector3(4,1,1),launch:1,contact:1.16,flight:.16,
    hold:.23,defense:'hit',radius:1,seed:43,index:0}
  const update=time=>draw(time,beat,origin,[shot])
  update(1.16)
  const count=geo.drawRange.count,indices=geo.index.array.slice(0,count)
  const first=geo.index.version
  update(1.16)
  assert.equal(geo.index.version,first)
  update(1.03)
  assert.ok(geo.drawRange.count<count)
  const shortened=geo.index.version
  update(1.16)
  assert.ok(geo.index.version>shortened)
  assert.deepEqual(geo.index.updateRanges,[{start:0,count}])
  assert.deepEqual(geo.index.array.slice(0,count),indices)
})

test('the mist clock reaches the last volley hit and rewinds without retaining stale wake events',t=>{
  const fx=createCombat(volley)
  t.after(()=>fx.dispose())
  const events=fx.plan.events,seen=[]
  const force=mistForces(fx.plan,fx.cast,(...args)=>{
    const pulse=args[9]
    if(pulse?.band&&Number.isInteger(pulse.seed))seen.push(pulse.seed)
  })
  for(const i of [143,1,42,0,143]){
    const at=events[i].contact+.02
    seen.length=0
    force.reset(at-1/60)
    force.step(at,1/60)
    assert.ok(seen.includes(i))
    assert.ok(seen.every(id=>events[id].contact<=at&&events[id].contact+1.17>=at))
  }
})

test('mist storage is transferred only once and released on quality or device change',()=>{
  const renderer={extensions:{has:()=>true},capabilities:{maxTextureSize:2048}}
  const a=createCombat({type:'wave',count:1,mist:true}),b=createCombat({type:'wave',count:1,mist:true})
  const watches=[]
  function watch(fx){
    const volume=fx.atmosphere,release=volume.dispose
    const slot=watches.push(0)-1
    volume.dispose=()=>{watches[slot]++;release()}
    return volume
  }
  try{
    a.attachRenderer(renderer,'eco')
    const original=watch(a)
    b.attachRenderer(renderer,'eco',a)
    b.attachRenderer(renderer,'eco',a)
    assert.equal(a.atmosphere,undefined)
    assert.equal(b.atmosphere,original)
    a.dispose()
    assert.deepEqual(watches,[0])
    b.attachRenderer(renderer,'ultra')
    watch(b)
    assert.deepEqual(watches,[1,0])
    b.attachRenderer({extensions:{has:()=>false}},'auto')
    assert.equal(b.atmosphere,undefined)
    assert.equal(b.mistSupported,false)
    b.attachRenderer(renderer,'auto')
    watch(b)
  }finally{a.dispose();b.dispose();b.dispose()}
  assert.deepEqual(watches,[1,1,1])
  b.attachRenderer(renderer,'auto')
  assert.equal(b.atmosphere,undefined)
})

test('standalone impact and overlay owners detach only their own subtree and release it once',()=>{
  const parent=new T.Group(),sibling=new T.Group()
  parent.add(sibling)
  const impact=createAngelImpact(parent,colors)
  const overlay=createBarrierOverlay(parent,barrierCatalog.find(e=>!e.native).id)
  const releases=new Map()
  parent.traverse((node:RenderNode)=>{
    for(const asset of [node.geometry,node.material,node.isInstancedMesh?node:null] as DisposeSource[]){
      if(!asset||releases.has(asset))continue
      releases.set(asset,0)
      asset.addEventListener('dispose',()=>releases.set(asset,releases.get(asset)+1))
    }
  })
  assert.ok(releases.size>5)
  impact.dispose()
  overlay.dispose()
  impact.dispose()
  overlay.dispose()
  assert.deepEqual(parent.children,[sibling])
  for(const [asset,count] of releases)assert.equal(count,asset.userData.shared?0:1,asset.type)
})
