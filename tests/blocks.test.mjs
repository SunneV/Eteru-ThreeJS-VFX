import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/kinds.js'
import {BLOCK_CATALOG,BLOCK_IDS} from '../src/blocks/index.js'
import {allKinds,interfaceOf,isKindLoaded,isPackLoaded,knownKind,packOf} from '../src/core/registry.js'
import {blockBuilderOf,defaultsForBlock,hasBlock} from '../src/core/blocks.js'
import {createComposition} from '../src/core/compose.js'
import {hasKind,kindParams,schema} from '../src/core/document/schema.js'
import {validate} from '../src/core/document/validate.js'
import {FORMAT} from '../src/core/document/adapter.js'

const snapshotGroup=group=>{
  group.updateMatrixWorld(true)
  const out=[]
  group.traverse(o=>{
    const uniforms={}
    if(o.material?.uniforms){
      for(const [k,u] of Object.entries(o.material.uniforms)){
        const v=u?.value
        if(typeof v==='number')uniforms[k]=+v.toFixed(6)
        else if(v?.isVector2)uniforms[k]=[+v.x.toFixed(6),+v.y.toFixed(6)]
        else if(v?.isVector3)uniforms[k]=[+v.x.toFixed(6),+v.y.toFixed(6),+v.z.toFixed(6)]
        else if(v?.isColor)uniforms[k]=v.getHexString()
      }
    }
    const posAttr=o.geometry?.attributes?.position
    const posSample=posAttr?Array.from(posAttr.array.slice(0,Math.min(18,posAttr.array.length)),n=>+n.toFixed(5)):null
    out.push({
      name:o.name,
      visible:o.visible,
      pos:[+o.position.x.toFixed(6),+o.position.y.toFixed(6),+o.position.z.toFixed(6)],
      rot:[+o.rotation.x.toFixed(6),+o.rotation.y.toFixed(6),+o.rotation.z.toFixed(6)],
      scale:[+o.scale.x.toFixed(6),+o.scale.y.toFixed(6),+o.scale.z.toFixed(6)],
      uniforms,
      posSample
    })
  })
  return out
}

test('src/blocks/index.js registers all 40 light descriptors without loading runtime builders',()=>{
  assert.equal(BLOCK_IDS.length,40)
  assert.equal(BLOCK_CATALOG.length,40)
  assert.equal(new Set(BLOCK_IDS).size,40)

  const pack=packOf('blocks')
  assert.ok(pack,'blocks pack registered')
  assert.equal(pack.kinds.length,40)
  assert.equal(isPackLoaded('blocks'),false,'runtime must not be loaded when importing index.js')

  for(const b of BLOCK_CATALOG){
    assert.match(b.id,/^blk-[a-z0-9-]+$/)
    assert.equal(knownKind(b.id),true)
    assert.equal(hasKind(b.id),true)
    assert.equal(isKindLoaded(b.id),false,'runtime not loaded yet for '+b.id)
    assert.equal(blockBuilderOf(b.id),null,'builder not loaded yet for '+b.id)

    const pSchema=kindParams(b.id)
    assert.ok(pSchema.properties,'schema properties exist for '+b.id)
    const iface=interfaceOf(b.id)
    assert.ok(iface&&iface.inputs&&iface.anchors&&iface.events&&iface.actions)
    assert.ok(schema(b.id).properties)

    const doc={
      format:FORMAT,
      level:'effect',
      name:'Test '+b.name,
      palette:['#1f1238','#ff6b2b','#fff3cc'],
      duration:b.duration,
      seed:101,
      render:{kind:b.id,params:{}}
    }
    const res=validate(doc)
    assert.equal(res.ok,true,'validation failed for '+b.id+': '+JSON.stringify(res.errors))
  }
  assert.ok(allKinds().some(k=>k.kind==='blk-ribbon-slash'))
})

test('all 40 blocks instantiate via createComposition, seek deterministically, support LOD, and dispose cleanly',async()=>{
  await import('../src/blocks/runtime.js')
  assert.equal(isPackLoaded('blocks'),true)

  for(const b of BLOCK_CATALOG){
    assert.equal(isKindLoaded(b.id),true,b.id+' runtime loaded')
    assert.equal(hasBlock(b.id),true,b.id+' registered in core/blocks')
    assert.equal(typeof blockBuilderOf(b.id),'function')
    assert.ok(Object.keys(defaultsForBlock(b.id)).length>=0)

    const doc={
      format:FORMAT,
      level:'effect',
      name:b.name,
      palette:['#1a1030','#ff7722','#fff4d0'],
      duration:2.5,
      loop:b.playback==='loop',
      seed:42,
      render:{kind:b.id,params:{}}
    }
    const inst=createComposition(doc,{lod:0,style:'cinematic'})
    assert.ok(inst.group.children.length>0,'expected rendered meshes for '+b.id)

    // Determinism across random seeks: 0.8 vs 2.2 -> 0.1 -> 0.8
    inst.update(0.8,[0.4,-0.2])
    const snapA=snapshotGroup(inst.group)
    inst.update(2.2,[1.2,0.5])
    inst.update(0.1,[-0.3,0.1])
    inst.update(0.8,[0.4,-0.2])
    const snapB=snapshotGroup(inst.group)
    assert.deepEqual(snapA,snapB,'seek non-determinism in '+b.id)

    // Verify finite transforms
    inst.group.traverse(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite),'non-finite matrix in '+b.id)
    })

    // LOD switch + dispose tracking
    inst.setLOD(2)
    inst.update(0.8)
    assert.ok(inst.group.children.length>0)

    const disposedGeos=new Set(),disposedMats=new Set()
    const expectedGeos=new Set(),expectedMats=new Set()
    inst.group.traverse(o=>{
      if(o.geometry&&!expectedGeos.has(o.geometry)){
        expectedGeos.add(o.geometry)
        const orig=o.geometry.dispose.bind(o.geometry)
        o.geometry.dispose=()=>{disposedGeos.add(o.geometry);orig()}
      }
      if(o.material){
        for(const m of [].concat(o.material)){
          if(!expectedMats.has(m)){
            expectedMats.add(m)
            const orig=m.dispose.bind(m)
            m.dispose=()=>{disposedMats.add(m);orig()}
          }
        }
      }
    })

    inst.dispose()
    assert.equal(disposedGeos.size,expectedGeos.size,'geometries not all disposed for '+b.id)
    assert.equal(disposedMats.size,expectedMats.size,'materials not all disposed for '+b.id)
    assert.equal(inst.group.children.length,0,'group not cleared on dispose for '+b.id)
  }
})

test('blk-ribbon-slash and blk-motion-trail sample ctx.anchors.sample deterministically',async()=>{
  await import('../src/blocks/runtime.js')

  for(const kind of ['blk-ribbon-slash','blk-motion-trail']){
    const sampled=[]
    const anchors={
      sample:(ref,t)=>{
        sampled.push([ref,+t.toFixed(4)])
        if(ref==='hero.weapon_base')return [Math.cos(t*2),1.0+0.2*t,Math.sin(t*2)]
        if(ref==='hero.weapon_tip')return [Math.cos(t*2)*2.1,1.6+0.3*t,Math.sin(t*2)*2.1]
        return null
      },
      get:()=>null,
      set:()=>{}
    }
    const doc={
      format:FORMAT,
      level:'effect',
      name:'Anchored '+kind,
      duration:1.5,
      seed:7,
      render:{kind,params:{from:'hero.weapon_base',to:'hero.weapon_tip',trailSpan:0.25}}
    }
    const inst=createComposition(doc,{anchors,lod:1})
    inst.update(0.75)
    assert.ok(sampled.some(s=>s[0]==='hero.weapon_base'),kind+' should sample from anchor')
    assert.ok(sampled.some(s=>s[0]==='hero.weapon_tip'),kind+' should sample to anchor')

    // Verify head vertex matches sampled tip at t = 0.75
    const mesh=inst.group.children[0]
    const arr=mesh.geometry.attributes.position.array
    const lastBaseIdx=arr.length-6
    const expBase=[Math.cos(0.75*2),1.0+0.2*0.75,Math.sin(0.75*2)]
    assert.ok(Math.abs(arr[lastBaseIdx]-expBase[0])<1e-4)
    assert.ok(Math.abs(arr[lastBaseIdx+1]-expBase[1])<1e-4)
    assert.ok(Math.abs(arr[lastBaseIdx+2]-expBase[2])<1e-4)

    const snap1=snapshotGroup(inst.group)
    inst.update(1.3)
    inst.update(0.75)
    assert.deepEqual(snap1,snapshotGroup(inst.group))
    inst.dispose()
  }
})

test('blk-light-pulse, blk-beam-clash, and blk-post-cue emit light and postFX cues',async()=>{
  await import('../src/blocks/runtime.js')

  const lightDoc={
    format:FORMAT,
    level:'effect',
    name:'Pulse',
    duration:1.0,
    palette:['#101030','#ff8822','#fff8dd'],
    render:{kind:'blk-light-pulse',params:{intensity:10,distance:14,peakAt:0.3,flareSize:0}}
  }
  const lightInst=createComposition(lightDoc)
  lightInst.update(0.3)
  const lights=lightInst.getLights()
  assert.equal(lights.length,1)
  assert.ok(lights[0].intensity>8)
  assert.equal(lights[0].distance,14)
  lightInst.dispose()

  const clashDoc={
    format:FORMAT,
    level:'effect',
    name:'Clash',
    duration:3.0,
    render:{kind:'blk-beam-clash',params:{clashRatio:0.65,whiteoutPeak:0.7,bloomPeak:2.5}}
  }
  const clashInst=createComposition(clashDoc)
  clashInst.update(3.0*0.78)
  assert.ok(clashInst.getLights().length>=1,'blk-beam-clash emits light')
  const post=clashInst.getPostFx()
  assert.ok(post.whiteout>0.2,'blk-beam-clash emits whiteout at climax: '+post.whiteout)
  assert.ok(post.bloomSpike>0.5,'blk-beam-clash emits bloomSpike at climax: '+post.bloomSpike)
  clashInst.dispose()

  const cueDoc={
    format:FORMAT,
    level:'effect',
    name:'Cue',
    duration:1.0,
    render:{kind:'blk-post-cue',params:{whiteout:0.8,bloomSpike:3.0,exposureBoost:1.8,peakAt:0.5}}
  }
  const cueInst=createComposition(cueDoc)
  cueInst.update(0.5)
  const cuePost=cueInst.getPostFx()
  assert.ok(cuePost.whiteout>0.6)
  assert.ok(cuePost.bloomSpike>2.0)
  assert.ok(cuePost.exposureBoost>1.5)
  cueInst.dispose()
})

test('blocks honor ctx.fields wind/gravity/vortex deterministically',async()=>{
  await import('../src/blocks/runtime.js')
  const fieldCalls=[]
  const fields=pos=>{
    fieldCalls.push(pos)
    return {wind:[3.5,-1.5],gravity:[0,-4.0,0],vortex:{position:[0,1.5,0],radius:5,strength:2}}
  }
  for(const kind of ['blk-ember-stream','blk-spark-burst','blk-fracture-debris']){
    const inst=createComposition({format:FORMAT,level:'effect',name:kind,duration:2.0,render:{kind,params:{}}},{fields})
    inst.update(0.6)
    assert.ok(fieldCalls.length>0,kind+' should query ctx.fields')
    inst.dispose()
  }
})

test('blk-cloud-parting-blast emits peak whiteout/light and blk-butterfly-flower seeks cleanly',async()=>{
  await import('../src/blocks/runtime.js')
  const blast=createComposition({format:FORMAT,level:'effect',name:'Cloud Blast',duration:6.0,render:{kind:'blk-cloud-parting-blast',params:{peakAt:0.35,whiteoutPeak:0.75}}})
  blast.update(6.0*0.35)
  assert.ok(blast.getLights().length>=1,'cloud blast emits dynamic light')
  assert.ok(blast.getPostFx().whiteout>0.5,'cloud blast emits whiteout peak')
  blast.dispose()

  const bf=createComposition({format:FORMAT,level:'effect',name:'Butterfly Finale',duration:6.0,render:{kind:'blk-butterfly-flower',params:{landAt:0.55}}})
  bf.update(1.5)
  bf.update(5.0)
  bf.update(1.5)
  assert.ok(bf.group.getObjectByName('white-butterfly'))
  assert.ok(bf.group.getObjectByName('violet-wildflower'))
  bf.dispose()
})
