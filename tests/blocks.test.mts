import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Euler,Vector3} from 'three'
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
      for(const [k,u] of Object.entries<import('three').IUniform>(o.material.uniforms)){
        const v=u?.value
        if(typeof v==='number')uniforms[k]=+v.toFixed(6)
        else if(v?.isVector2)uniforms[k]=[+v.x.toFixed(6),+v.y.toFixed(6)]
        else if(v?.isVector3)uniforms[k]=[+v.x.toFixed(6),+v.y.toFixed(6),+v.z.toFixed(6)]
        else if(v?.isColor)uniforms[k]=v.getHexString()
      }
    }
    const posAttr=o.geometry?.attributes?.position
    const posSample=posAttr?Array.from(posAttr.array.slice(0,Math.min(18,posAttr.array.length)),(n:number)=>+n.toFixed(5)):null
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

test('src/blocks/index.js registers all light descriptors without loading runtime builders',()=>{
  assert.equal(BLOCK_IDS.length,59)
  assert.equal(BLOCK_CATALOG.length,BLOCK_IDS.length)
  assert.equal(new Set(BLOCK_IDS).size,BLOCK_IDS.length)

  const pack=packOf('blocks')
  assert.ok(pack,'blocks pack registered')
  assert.equal(pack.kinds.length,BLOCK_IDS.length)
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

test('all blocks instantiate via createComposition, seek deterministically, support LOD, and dispose cleanly',async()=>{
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
    inst.group.traverse((o:RenderNode)=>{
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
    const mesh:RenderNode=inst.group.children[0]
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

  const charge=combatEffect('blk-charge-orb',{lightIntensity:0.1})
  charge.update(0.89)
  assert.equal(charge.getLights()[0].intensity,0.1)
  charge.dispose()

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

function combatEffect(kind,params,anchors?){
  return createComposition({format:FORMAT,level:'effect',name:kind,duration:1,render:{kind,params}},{anchors})
}

test('a barrage samples the release pose and stops in the tilted contact plane even under time warp',async()=>{
  await import('../src/blocks/runtime.js')
  const centre=new Vector3(-3,1.1,1.5)
  const normal=new Vector3(0,0,1).applyEuler(new Euler(-Math.PI/6,Math.PI/2,0,'YXZ'))
  const shots=combatEffect('blk-zoltraak-barrage',{
    from:'caster.staff_orb',to:'shield.origin',count:3,impactAt:0.6,lastImpactAt:0.8,
    yaw:90,pitch:30,spread:0.35,groundFurrow:true
  },{sample:(ref,t)=>ref==='caster.staff_orb'?[5,t,0]:centre.toArray()})
  shots.group.position.set(1,-2,3)
  shots.group.rotation.y=0.25
  const wakes=[]
  const mist={trail(a,b,r,light,tail,head){
    wakes.push({start:a.clone().lerp(b,tail),end:a.clone().lerp(b,head),r,light})
  }}
  const seek=t=>{
    wakes.length=0
    shots.update(t,[],{mist,actor:{at:[0.2,0.6],speed:1},schedule:{duration:10,displayToSim:d=>d*0.5}})
  }
  const {aHead,aTail}=(shots.group.getObjectByName('barrage-bolts') as RenderNode).geometry.attributes
  const {aHit}=(shots.group.getObjectByName('barrage-impact') as RenderNode).geometry.attributes
  const at=(attr,i)=>shots.group.localToWorld(new Vector3().fromBufferAttribute(attr,i))
  seek(0.13)
  assert.ok(at(aTail,0).distanceTo(new Vector3(5,1,0))<1e-5)
  assert.ok(at(aTail,1).distanceTo(new Vector3(5,1.2,0))<1e-5)
  assert.equal(wakes.length,2,'only released bolts interact with mist')
  for(const [i,wake] of wakes.entries()){
    assert.ok(wake.start.distanceTo(at(aTail,i))<1e-5)
    assert.ok(wake.end.distanceTo(at(aHead,i))<1e-5)
  }
  seek(0.78)
  assert.ok(at(aHead,2).sub(centre).dot(normal)>0)
  assert.ok(aHit.getW(2)<0)
  seek(0.82)
  for(let i=0;i<3;i++){
    assert.ok(at(aHead,i).distanceTo(at(aHit,i))<1e-5)
    assert.ok(wakes[i].start.distanceTo(at(aHit,i))<1e-5)
    assert.ok(wakes[i].end.clone().sub(centre).dot(normal)>0,'mist rolls back toward the caster')
    assert.ok(Math.abs(at(aHead,i).sub(centre).dot(normal))<1e-5)
  }
  const heads=aHead.array.slice()
  seek(0.23)
  seek(0.82)
  assert.deepEqual(aHead.array,heads)
  shots.dispose()
})

test('thirteen panels react in sequence while a single emergency shield has one impact site',async()=>{
  await import('../src/blocks/runtime.js')
  for(const shape of ['wall','single']){
    const shield=combatEffect('blk-hex-barrier',{
      shape,breach:true,breachAt:0.76,radius:1,spread:0.57,count:shape==='wall'?7:1,impactAt:0.3,lastImpactAt:0.6
    })
    const mesh:RenderNode=shield.group.getObjectByName('hex-barrier')
    assert.equal(mesh.geometry.instanceCount,shape==='wall'?13:1)
    assert.ok(shield.group.getObjectByName('hex-breach-shards'))
    assert.ok(!shield.group.getObjectByName('hex-barrier-ring'))
    const pulse=mesh.geometry.attributes.aContact
    shield.update(0.29)
    assert.ok(pulse.array.every(v=>v===0))
    shield.update(0.3)
    assert.equal(pulse.getZ(0),1)
    if(shape==='wall'){
      assert.equal(pulse.getZ(1),0)
      shield.update(0.35)
      assert.ok(pulse.getZ(1)>pulse.getZ(0))
    }
    shield.update(0.29)
    assert.ok(pulse.array.every(v=>v===0))
    shield.dispose()
  }
})

test('reflected beam waits for contact and obeys the world-space law of reflection',async()=>{
  await import('../src/blocks/runtime.js')
  const beam=combatEffect('blk-beam-tube',{
    from:'staff',to:'shield',reflectLength:7,normalYaw:90,normalPitch:0,sootSheath:0.9,dashed:0.3
  },{sample:ref=>ref==='staff'?[4,4,0]:[0,1,0]})
  const bounced:RenderNode=beam.group.getObjectByName('beam-reflection-core')
  beam.group.position.set(2,-1,3)
  beam.group.rotation.x=0.5
  const wakes=[]
  const mist={trail(a,b,r,light,tail=0,head=1){
    if(light>0)wakes.push(a.clone().lerp(b,head))
  }}
  beam.update(0.15,[],{mist})
  assert.equal(bounced.parent.visible,false)
  assert.equal(wakes.length,1)
  wakes.length=0
  beam.update(0.42,[],{mist})
  assert.ok(bounced.parent.visible)
  assert.ok(bounced.getWorldPosition(new Vector3()).distanceTo(new Vector3(0,1,0))<1e-6)
  const end=bounced.localToWorld(new Vector3(0,0,bounced.material.uniforms.uLength.value))
  assert.ok(end.distanceTo(new Vector3(5.6,-3.2,0))<1e-6)
  assert.equal(wakes.length,2)
  assert.ok(wakes.some(point=>point.distanceTo(end)<1e-6))
  beam.dispose()
})

test('inferno scales from the moving socket to a world anchor inside a transformed composition',async()=>{
  await import('../src/blocks/runtime.js')
  const flame=combatEffect('blk-inferno-plume',{from:'staff',to:'wall'},{sample:(ref,t)=>ref==='staff'?[t,2,1]:[5,0,-1]})
  flame.group.position.set(2,-1,3)
  flame.group.rotation.y=0.43
  const core:RenderNode=flame.group.getObjectByName('inferno-furnace-core')
  for(const t of [0.4,0.7,0.4]){
    flame.update(t)
    assert.ok(core.getWorldPosition(new Vector3()).distanceTo(new Vector3(t,2,1))<1e-6)
    const end=core.localToWorld(new Vector3(0,0,core.material.uniforms.uReach.value))
    assert.ok(end.distanceTo(new Vector3(5,0,-1))<1e-6)
  }
  flame.dispose()
})

test('atelier blocks enforce stasis/rewind physics, socket stitching, clearCenter, and floor ricochets',async()=>{
  await import('../src/blocks/runtime.js')

  // 1. blk-aether-loom tracks moving sockets and emits mist wakes
  const loom=combatEffect('blk-aether-loom',{from:'staff',to:'guard',stitchCount:6,snapAt:0.74},{
    sample:(ref,t)=>ref==='staff'?[-2,1.5,t*0.2]:[4,1.3,0]
  })
  const loomWakes=[]
  loom.update(0.5,[],{tScene:1.4,mist:{trail(a,b,r,light){if(light>0)loomWakes.push([a.clone(),b.clone(),r])}}})
  assert.equal(loomWakes.length,1)
  assert.ok(loomWakes[0][0].distanceTo(new Vector3(-2,1.5,0.28))<1e-5)
  assert.ok(loomWakes[0][1].distanceTo(new Vector3(4,1.3,0))<1e-5)
  loom.dispose()

  // 2. blk-chrono-astrolabe freezes shards during stasis and rewinds them back to core
  const astroDoc={
    format:FORMAT,level:'effect',name:'Astrolabe',palette:['#0d1b3e','#4aa8ff','#fff1b8'],
    duration:4.0,loop:false,seed:77,render:{kind:'blk-chrono-astrolabe',params:{freezeAt:0.25,rewindAt:0.70,shardCount:24}}
  }
  const astro=createComposition(astroDoc,{lod:0,style:'cinematic'})
  const shards:RenderNode=astro.group.getObjectByName('astrolabe-chrono-shards')
  const meanRadius=t=>{
    astro.update(t)
    const m=shards.instanceMatrix.array
    let sum=0
    for(let i=0;i<shards.count;i++)sum+=Math.hypot(m[i*16+12],m[i*16+13],m[i*16+14])
    return sum/shards.count
  }
  const rEarly=meanRadius(0.25)
  const rStasisA=meanRadius(1.55)
  const rStasisB=meanRadius(2.45)
  const rRewound=meanRadius(3.92)
  assert.ok(rStasisA>rEarly*1.4,'shards must expand into stasis')
  assert.ok(Math.abs(rStasisA-rStasisB)<0.08,'shards must hold nearly motionless during stasis')
  assert.ok(rRewound<rStasisA*0.25,'shards must rewind back toward the core')
  astro.dispose()

  // 3. blk-mycelium-bloom respects clearCenter around hero props
  const mycDoc={
    format:FORMAT,level:'effect',name:'Mycelium',palette:['#062426','#1ee6b8','#ffe999'],
    duration:6.0,loop:true,seed:88,render:{kind:'blk-mycelium-bloom',params:{radius:1.6,clearCenter:0.45,capCount:8}}
  }
  const myc=createComposition(mycDoc,{lod:0,style:'cinematic'})
  myc.update(2.0)
  const caps:RenderNode=myc.group.getObjectByName('mycelium-chalices')
  for(let i=0;i<caps.count;i++){
    const m=caps.instanceMatrix.array
    const dist=Math.hypot(m[i*16+12],m[i*16+14])
    assert.ok(dist>=0.45,'chalices must leave clearCenter open, got '+dist)
  }
  myc.dispose()

  // 4. blk-ferro-crucible keeps ricocheting forge sparks above the floor
  const ferroDoc={
    format:FORMAT,level:'effect',name:'Crucible',palette:['#12080a','#ff4518','#ffe699'],
    duration:3.6,loop:false,seed:99,render:{kind:'blk-ferro-crucible',params:{eruptAt:0.50,sparkCount:32}}
  }
  const ferro=createComposition(ferroDoc,{lod:0,style:'cinematic'})
  const forgeSparks:RenderNode=ferro.group.getObjectByName('ferro-forge-sparks')
  for(const t of [1.9,2.4,3.1]){
    ferro.update(t)
    const m=forgeSparks.instanceMatrix.array
    for(let i=0;i<forgeSparks.count;i++)assert.ok(m[i*16+13]>=0.019,'spark dipped below floor at t='+t)
  }
  ferro.dispose()
})
