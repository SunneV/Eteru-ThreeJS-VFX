import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/blocks/runtime.js'
import {BLOCK_CATALOG,BLOCK_BY_ID} from '../src/blocks/catalog.js'
import {createBlockContext,blockOf,defaultsForBlock} from '../src/core/blocks.js'
import {createComposition} from '../src/core/compose.js'
import {disposeTree} from '../src/core/dispose.js'
import {instancedFrom,instancedFromOwned} from '../src/core/geometry/instanced.js'
import {renderParts} from '../src/core/renderParts.js'
import {frontierCraft} from '../src/shared/frontierCraft.js'
import {glyphOps,maskFragment} from '../src/shared/mythosMasks.js'
import {biome} from '../src/shared/biome.js'
import {shapes} from '../src/shared/biomeShapes.js'

function block(t,kind,params={}){
  const fx=createComposition({format:'eteru-vfx/1',level:'effect',name:kind,duration:1,seed:42,render:{kind,params}})
  t.after(()=>fx.dispose())
  return fx
}

test('forged parts keep all authored bones and independent identity padding at maximum contact counts',()=>{
  const hits=Array.from({length:11},(_,i)=>[i,[.2,.12,3.8],1.3])
  const wards=Array.from({length:8},(_,i)=>[i,[.5,2,.75],1.1,4,1.52])
  const strokes=Array.from({length:12},(_,i)=>({kind:1,t:4,dt:5,fn:u=>[i+u,Math.sin(u),u*u]}))
  for(const [variant,bones] of [[44,21],[41,22],[91,21]]){
    const group=new T.Group()
    const update=frontierCraft(group,{variant,lod:2},{},'',hits,wards,strokes)
    try{
      const mesh:RenderNode=group.children[0]
      const frames=mesh.material.uniforms.frames.value
      const body=mesh.geometry.attributes.metalPart
      const used=new Set<number>()
      for(let i=0;i<body.count;i++)used.add(body.getX(i))
      assert.equal(used.size,bones)
      assert.equal(Math.max(...used),bones-1)
      assert.equal(new Set(frames).size,24)
      update(25)
      const pose=frames.map(m=>m.toArray())
      update(78)
      update(25)
      assert.deepEqual(frames.map(m=>m.toArray()),pose)
      for(const spare of frames.slice(bones))assert.ok(spare.equals(new T.Matrix4()))
    }finally{disposeTree(group)}
  }
})

test('temporary geometry is released after copying, borrowed geometry stays live',()=>{
  const base=new T.TorusGeometry(1,.04,5,8)
  let released=0
  base.addEventListener('dispose',()=>released++)
  const a=instancedFrom(base,2),b=instancedFromOwned(base,3)
  assert.equal(released,1)
  assert.notEqual(a.attributes.position.array,b.attributes.position.array)
  assert.deepEqual(a.attributes.position.array,b.attributes.position.array)
  a.dispose()
  b.dispose()
  assert.equal(released,1)
})

test('block metadata is immutable and the volume and deflection parameters keep their order',()=>{
  for(const block of BLOCK_CATALOG){
    for(const spec of Object.values<import('../src/core/parameterTypes.js').ParameterSpec>(block.params)){
      assert.ok(Object.isFrozen(spec))
      if(spec.enum)assert.ok(Object.isFrozen(spec.enum))
    }
  }
  const {params}=BLOCK_BY_ID['blk-beam-tube']
  assert.deepEqual(Object.keys(params).slice(0,2),['medium','palm'])
  assert.deepEqual(params.medium.enum,['none','lance','recoil'])
  assert.equal(params.palm.default,'')
})

test('static contacts skip uploads and a backwards seek clears old impacts exactly',t=>{
  for(const shape of ['wall','single']){
    const fx=block(t,'blk-hex-barrier',{shape,count:16,impactAt:.35,lastImpactAt:.85})
    const mesh:RenderNode=fx.group.getObjectByName('hex-barrier')
    const hit=mesh.geometry.attributes.aContact
    const initial=hit.version
    fx.update(.21)
    fx.update(.34999999)
    assert.equal(hit.version,initial)
    fx.update(.35)
    assert.equal(hit.getZ(0),1)
    const impact=hit.array.slice()
    fx.update(.35)
    assert.equal(hit.version,initial+1)
    fx.update(.9)
    fx.update(.35)
    assert.deepEqual(hit.array,impact)
    fx.update(.1)
    assert.ok(hit.array.every(v=>v===0))
    assert.ok(mesh.material.vertexShader.includes('vContact'))
  }
  const dome:RenderNode=block(t,'blk-hex-barrier',{shape:'dome'}).group.getObjectByName('hex-barrier')
  assert.ok(!dome.material.fragmentShader.includes('vContact'))
  assert.ok(!dome.material.vertexShader.includes('vContact'))
})

test('all seven Atelier instance buffers are released on LOD swaps including nested astrolabe shards',t=>{
  let visited=0
  for(const id of ['aether-loom','chrono-astrolabe','mycelium-bloom','ferro-crucible']){
    const fx=block(t,'blk-'+id)
    const releases=new Map()
    fx.group.traverse((o:RenderNode)=>{
      if(!o.isInstancedMesh)return
      releases.set(o,0)
      o.addEventListener('dispose',()=>releases.set(o,releases.get(o)+1))
      visited++
    })
    fx.setLOD(2)
    for(const [mesh,count] of releases)assert.equal(count,1,mesh.name)
  }
  assert.equal(visited,7)
})

test('forge particles reuse stable buffers, seek through the bounce and keep one flux geometry',t=>{
  const fx=block(t,'blk-ferro-crucible',{sparkCount:180})
  const matrix=(fx.group.getObjectByName('ferro-forge-sparks') as RenderNode).instanceMatrix
  const flux=fx.group.getObjectByName('ferro-flux-cage').children
  assert.equal(new Set(flux.map((mesh:RenderNode)=>mesh.geometry)).size,1)
  fx.update(.2)
  const version=matrix.version
  fx.update(.3)
  assert.equal(matrix.version,version)
  fx.update(.78)
  const track=matrix.array.slice()
  fx.update(.22)
  fx.update(.78)
  assert.deepEqual(matrix.array,track)
})

test('repeated helices share materials without collapsing editable sides or ring parts',t=>{
  const beam=block(t,'blk-beam-tube',{helixCount:4,dashed:0})
  const helices=renderParts(beam.group).get('beam-helix')
  assert.equal(helices.length,4)
  assert.equal(new Set(helices.map(mesh=>mesh.material)).size,1)
  const clash=block(t,'blk-beam-clash',{sphereRadius:1})
  const sides=renderParts(clash.group)
  for(const side of ['clash-helix-l','clash-helix-r']){
    const meshes=sides.get(side)
    assert.equal(meshes.length,2)
    assert.equal(new Set(meshes.map(mesh=>mesh.material)).size,1)
  }
  const rings=block(t,'blk-runic-ring',{stackCount:6})
  assert.deepEqual([...renderParts(rings.group).keys()],Array.from({length:6},(_,i)=>'runic-ring-'+(i+1)))
})

test('separate twin vortex lights track an animated parent transform',t=>{
  const fx=block(t,'blk-twin-vortex',{yaw:0,separation:4,vortexDepth:3})
  const parent=new T.Group()
  parent.add(fx.group)
  parent.position.set(1,2,3)
  fx.update(.5)
  const [a,b]=fx.getLights()
  assert.notEqual(a.position,b.position)
  assert.deepEqual(a.position,[-1,2+3*.48,3])
  assert.deepEqual(b.position,[3,2+3*.48,3])
  parent.position.x=5
  fx.update(.5)
  assert.equal(fx.getLights()[0].position[0],3)
  assert.equal(fx.getLights()[1].position[0],7)
})

test('stacked rings rebind their own dimensions after seek and recompile without changing the editable palette',t=>{
  const fx=block(t,'blk-runic-ring',{stackCount:6,stackSpacing:.13388})
  const layers=[...renderParts(fx.group).values()].map(([obj])=>obj)
  assert.equal(new Set(layers.map(o=>o.material.userData.fxShaderKey)).size,1)
  assert.equal(new Set(layers.map(o=>o.material.customProgramCacheKey())).size,1)
  assert.equal(new Set(layers.map(o=>o.material)).size,6)
  function compile(material){
    const shader={uniforms:material.uniforms}
    material.onBeforeCompile(shader)
    assert.equal(shader.uniforms.uTime,material.uniforms.uTime)
    assert.equal(shader.uniforms.uHigh,material.uniforms.uHigh)
    return shader.uniforms.uRing
  }
  const rings=layers.map(o=>compile(o.material))
  assert.equal(new Set(rings).size,6)
  for(const time of [.4,.9,.4]){
    fx.update(time)
    for(const [i,{material}] of layers.entries()){
      assert.equal(material.uniforms.uTime.value,time)
      const binding=compile(material)
      assert.equal(binding,rings[i])
      assert.deepEqual(binding.value.toArray(),[
        +((i%2?-1:1)*(1+i*.28)).toFixed(3),
        +(1-i*.14).toFixed(3),+(.05+i*.13388).toFixed(3),Math.min(4+i,8)
      ])
    }
  }
})

test('flame and charge shells share programs and preserve per-layer uniforms',t=>{
  for(const [kind,params,prefix,count,variants] of [
    ['blk-inferno-plume',{flameSheets:12},'inferno-shell-',12,2],
    ['blk-inferno-plume',{flameSheets:7},'inferno-shell-',7,1],
    ['blk-charge-orb',{ringCount:4},'charge-ring-',4,1]
  ] as const){
    const fx=block(t,kind,params)
    const materials=Array.from({length:count},(_,i)=>(fx.group.getObjectByName(prefix+i) as RenderNode).material)
    assert.equal(new Set(materials.map(m=>m.userData.fxShaderKey)).size,variants)
    const draws=materials.map(material=>{
      const shader={uniforms:material.uniforms}
      Reflect.apply(material.onBeforeCompile,material,[shader])
      assert.equal(shader.uniforms.uTime,material.uniforms.uTime)
      assert.ok(!material.uniforms.uRing&&!material.uniforms.uShell)
      return shader.uniforms
    })
    assert.equal(new Set(draws.map(u=>u.uShell??u.uRing)).size,count)
    for(const [i,uniforms] of draws.entries()){
      if(uniforms.uShell)assert.equal(uniforms.uFlowOffset.value,+(i*2.3).toFixed(1))
      else assert.equal(uniforms.uGlyphCount.value,8+4*i)
    }
  }
})

test('a repeated frame avoids buffer uploads while changes to sockets and wind still apply',t=>{
  let shift=0
  const anchors={sample:(key,time)=>key==='left'?[time*3+shift,1.3,1]:[.4,1.1+shift,-1.2]}
  for(const [kind,params,name,attribute] of [
    ['blk-motion-trail',{aura:true,from:'left'},'flight-aura','position'],
    ['blk-aether-loom',{from:'left',to:'right'},'loom-thread-0','position'],
    ['blk-zoltraak-barrage',{from:'left',to:'right',shieldSplash:true},'barrage-impact','aHit']
  ] as const){
    const fx=createComposition({format:'eteru-vfx/1',level:'effect',name:kind,duration:1,seed:42,render:{kind,params}},{anchors})
    t.after(()=>fx.dispose())
    const buffer=(fx.group.getObjectByName(name) as RenderNode).geometry.attributes[attribute]
    fx.update(.46)
    const original=buffer.array.slice(),version=buffer.version
    fx.update(.46)
    assert.equal(buffer.version,version,kind)
    shift=.16
    fx.update(.46)
    assert.ok(buffer.version>version,kind)
    assert.notDeepEqual(buffer.array,original,kind)
    shift=0
    fx.update(.46)
    assert.deepEqual(buffer.array,original,kind)
  }
  const mushrooms=block(t,'blk-mycelium-bloom')
  const cap=(mushrooms.group.getObjectByName('mycelium-chalices') as RenderNode).instanceMatrix
  const spores=(mushrooms.group.getObjectByName('mycelium-medusa-spores') as RenderNode).instanceMatrix
  mushrooms.update(.6,[0,0])
  const capVersion=cap.version,sporeVersion=spores.version
  mushrooms.update(.6,[0,0])
  assert.deepEqual([cap.version,spores.version],[capVersion,sporeVersion])
  mushrooms.update(.6,[.5,0])
  assert.deepEqual([cap.version,spores.version],[capVersion,sporeVersion+1])
})

test('mask programs stay bounded by three families and script retains its own glyphs',()=>{
  const keys=['sun','void','clock','pearl','veil','seal','gate','eye','heal','star','lune','glyph','script','detonate']
  assert.deepEqual(glyphOps,keys)
  const fragment=(...keys)=>maskFragment(keys.flatMap(key=>[0,0,0,1,0,1,key,0,0,0,0,0]))
  const programs=new Set()
  for(let i=0;i<16;i++)for(let j=i;j<16;j++)for(let k=j;k<16;k++)programs.add(fragment(i,j,k))
  assert.equal(programs.size,7)
  assert.match(fragment(12),/if\(key==12\.\)/)
  assert.doesNotMatch(fragment(2,5,12),/silk\(/)
  assert.doesNotMatch(fragment(14,15),/inscription/)
  assert.equal(fragment(15,1,10,1),fragment(1,10,15))
})

test('field-dependent blocks reuse one probe per instance and read the current field',()=>{
  const seen=new Set()
  for(const id of ['blk-spark-burst','blk-ember-stream','blk-fracture-debris']){
    for(const seed of [34,325]){
      let sample,point,frame=0
      const ctx=createBlockContext({seed,duration:1,fields:(position,out)=>{
        assert.ok(out)
        if(!sample){
          assert.ok(!seen.has(out))
          seen.add(out)
          sample=out
          point=position
        }
        assert.equal(sample,out)
        assert.equal(point,position)
        out.wind=[.26*frame,-.37*frame]
        out.gravity=[0,-9.6*frame,0]
        return out
      }})
      const effect=blockOf(id).build(ctx,defaultsForBlock(id))
      try{
        frame=1
        effect.update(.41)
        assert.ok(sample)
        const uniforms=(ctx.group.children[0] as RenderNode).material.uniforms
        const initial=id==='blk-fracture-debris'?uniforms.uGravity.value:uniforms.uWind.value.x
        frame=2
        effect.update(.41)
        assert.equal(id==='blk-fracture-debris'?uniforms.uGravity.value:uniforms.uWind.value.x,initial*2)
      }finally{effect.dispose()}
    }
  }
  assert.equal(seen.size,6)
})

test('changing a furnace coolant source at a fixed clock refreshes pressure after moving the parent',()=>{
  const ctx=createBlockContext({duration:4,seed:330})
  const parent=new T.Group()
  parent.add(ctx.group)
  const name='blk-inferno-plume'
  const params={...defaultsForBlock(name),breath:true,quenchSource:'water.crest',
    pitch:0,yaw:90,plumeReach:6,radius:2,from:'',to:''}
  const inst=blockOf(name).build(ctx,params)
  const baseWater={as:'water',position:[0,0,0],at:[.35,.96],speed:1,scale:1,
    doc:{duration:2.5,render:{params:{coilHeight:4,radius:2.4,turns:1.55}}}}
  const water:typeof baseWater & {muted?:boolean}=baseWater
  const distant={...water,as:'far',position:[40,0,0]}
  const extra={schedule:{duration:4,actors:[water,distant]},tScene:2.84,tDisplay:2.84}
  const uniforms=(ctx.group.getObjectByName('furnace-breath') as RenderNode).material.uniforms
  function pressure(){
    inst.update(2.84,extra)
    return uniforms.uPressure.value
  }
  try{
    const original=pressure()
    assert.ok(original>.1)
    params.quenchSource='far.crest'
    assert.equal(pressure(),0)
    params.quenchSource='water'
    assert.equal(pressure(),original)
    parent.position.set(0,0,43)
    assert.equal(pressure(),0)
    parent.position.set(0,0,0)
    assert.equal(pressure(),original)
    water.muted=true
    assert.equal(pressure(),0)
  }finally{inst.dispose()}
})

test('biome paths return independent points for in-place rotation and endpoint tangents',()=>{
  for(const [id,[,,,path]] of Object.entries(shapes)){
    const sample=()=>path(.41,.19,-.4,.62,-1,3)
    const a=sample(),b=sample()
    assert.notEqual(a,b,id)
    assert.deepEqual(a,b,id)
    assert.ok(a.every(Number.isFinite),id)
  }
})

test('biome preserves both strip edges and the shared dust timeline on seek',t=>{
  const group=new T.Group()
  t.after(()=>disposeTree(group))
  const update=biome(group,{variant:0,id:1,duration:4,lod:0,style:'cinematic',
    colors:['#123456','#abcdef','#ffffff']},{fallback:()=>[{cues:'hail:10:85'}]})
  const [lines,dust]=group.children
  const {position,axis,profile,schedule}=(lines as RenderNode).geometry.attributes
  const [count,mode,,path]=shapes.hail
  const segments=position.count/(count*2)-1
  const sample=i=>{
    const [x,y,z]=path(i/segments,0,-1,0,1,0)
    return [x,2.46+y,z]
  }
  for(const i of [0,1,segments-1,segments]){
    const prev=sample(Math.max(0,i-1)),next=sample(Math.min(segments,i+1))
    for(let edge=0;edge<2;edge++){
      const j=i*2+edge
      assert.deepEqual(Array.from(position.array.slice(j*3,j*3+3)),sample(i).map(Math.fround))
      assert.deepEqual(Array.from(axis.array.slice(j*3,j*3+3)),next.map((x,k)=>Math.fround(x-prev[k])))
      assert.equal(profile.getY(j),edge?1:-1)
      assert.equal(schedule.getY(j),Math.fround(.85))
      assert.equal(schedule.getZ(j),mode)
    }
  }
  const before=position.array.slice()
  for(const s of [.19,.82,.22]){
    update(4*s,.3,-.4)
    assert.equal((lines as RenderNode).material.uniforms.phase.value,s)
    assert.equal((dust as RenderNode).material.uniforms.phase.value,s)
    assert.deepEqual(position.array,before)
  }
})
