import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultState} from '../src/api/state.js'
import {effects} from '../src/catalog/collection.js'
import {geometrySpec} from '../src/export/ports/roblox/geometry/spec.js'
import {grovePort,supportsGrove} from '../src/export/ports/roblox/grove/index.js'
import {gardenAssets} from '../src/export/ports/roblox/grove/source.js'

const settings=(id,change?)=>({...defaultState(id),quality:'eco',...change})
const short=s=>geometrySpec(s,{range:[.18,.43]})

async function exported(s,clip=short(s)){
  const {files,spec}=await grovePort(s,clip)
  const lookup=Object.fromEntries(files.map(({name,data})=>[name,data]))
  const xml=lookup['EteruGrove.rbxmx']
  const chunks=[...xml.matchAll(/<string name="Value">([A-Za-z0-9+/=]+)<\/string>/g)]
  assert.ok(chunks.length>0&&chunks.every(m=>m[1].length<=160000))
  const stream=Buffer.concat(chunks.map(m=>Buffer.from(m[1],'base64')))
  assert.equal(stream.length,spec.bytes)
  assert.deepEqual(JSON.parse(lookup['project.json']).settings,JSON.parse(JSON.stringify(s)))
  const metadata=JSON.parse(lookup['effect.json'])
  assert.equal(metadata.studsPerMeter,3)
  assert.equal(metadata.seed,s.seed)
  return {xml,spec,stream}
}

test('the entire grove uses the plant port, composite scenes keep the general converter',()=>{
  const plants=effects.filter(e=>e.kind==='grove')
  assert.ok(plants.length>=83)
  for(const p of plants)assert.ok(supportsGrove(defaultState(p.id)),p.short)
  const s=settings(5188)
  for(const patch of [{main:false},{mods:[{}]},{walkBehind:1},{cutaway:.8}]){
    assert.equal(supportsGrove({...s,...patch}),false)
  }
  assert.equal(supportsGrove(defaultState(419)),false)
})

test('the plant export rejects broken ranges before allocating animation buffers',async()=>{
  for(const patch of [{start:-1},{duration:Infinity},{frames:999999},{frames:1.5}]){
    await assert.rejects(grovePort(settings(5188),{...short(settings(5188)),start:0,duration:1,frames:24,...patch}),/Invalid plant/)
  }
})

test('native bark, leaf stencils and all oak triangles survive a split into Studio meshes',async()=>{
  const s=settings(5172,{quality:'auto',lod:0}),plant=await gardenAssets(s)
  let triangles=0
  try{
    for(const {name,geometry:g} of plant.group.children as import('../src/core/renderNode.js').RenderNode[]){
      if(!['Wood','Foliage','Flowers and fruit'].includes(name))continue
      triangles+=g.index.count/3*(g.instanceCount??1)
    }
  }finally{plant.dispose()}
  const {spec,xml,stream}=await exported(s)
  assert.ok(triangles>60000)
  assert.equal(spec.triangles,triangles)
  assert.ok(spec.layers.filter(l=>l.name==='Wood').length>=3)
  assert.ok(spec.tracks>0&&spec.tracks<256&&spec.box.span>50)
  assert.ok(spec.textures.some(t=>t.stamps&&t.tiles>t.stamps))
  assert.ok(spec.textures.every(t=>t.width<=1024&&t.height<=1024))
  assert.match(xml,/Enum\.AlphaMode\.Transparency/)
  assert.doesNotMatch(xml,/part\.Transparency\s*=|CurrentCamera|rbxassetid:|CaptureService/)
  let at=spec.textures.reduce((n,t)=>n+(t.side?t.stamps*t.side**2+13*t.tiles:t.width*t.height),0)
  for(const l of spec.layers){
    assert.ok(l.vertices<=60000&&l.triangles<=20000)
    assert.ok(l.center.every(Number.isFinite)&&l.step>0)
    for(let i=0;i<l.vertices;i++,at+=24){
      let sum=0
      for(let j=0;j<4;j++){
        assert.ok(stream[at+16+j]<=spec.tracks)
        sum+=stream[at+20+j]
      }
      assert.equal(sum,255)
    }
    for(let i=0;i<l.triangles*3;i++,at+=2)assert.ok(stream.readUInt16LE(at)<l.vertices)
  }
  assert.equal(at,spec.motionOffset)
  assert.equal(at+6*spec.tracks*(spec.frames+1)+spec.drift.bytes,spec.bytes)
})

test('the heaviest snowy oak fits a Play client without replacing its crown',async()=>{
  const s=settings(5175,{quality:'auto',lod:0,growthStage:2,snowLoad:1,repeat:false})
  const {spec,xml}=await exported(s)
  assert.ok(spec.layers.length<=6)
  assert.ok(spec.layers.some(l=>l.name==='Snow'))
  assert.ok(spec.layers.some(l=>l.name==='Foliage'&&l.triangles>14000))
  assert.ok(spec.layers.some(l=>l.name==='Flowers and fruit'))
  assert.equal(spec.loop,false)
  assert.ok(!('maxVertices' in spec))
  assert.match(xml,/FixedSize = true/)
  assert.match(xml,/CollisionFidelity = Enum\.CollisionFidelity\.Box/)
  assert.match(xml,/BatchSetValues/)
  const attributes=Buffer.from(xml.match(/<BinaryString name="AttributesSerialize">([^<]+)/)[1],'base64')
  assert.equal(attributes[attributes.indexOf('Loop')+5],0)
})

test('snow weight lowers and damps the spruce during the same gust',async()=>{
  const s=settings(5112)
  const dry=await exported(s),snow=await exported({...s,snowLoad:1})
  assert.ok(!dry.spec.layers.some(l=>l.name==='Snow'))
  assert.ok(snow.spec.layers.some(l=>l.name==='Snow'&&l.triangles>100))
  assert.ok(snow.spec.motionStep<dry.spec.motionStep)
  assert.ok(snow.spec.drift.items>dry.spec.drift.items)
  assert.ok(snow.spec.box.span<dry.spec.box.span)
})

test('a seed reproduces the same mesh and clip, another seed or growth stage changes the layout',async()=>{
  const s=settings(5140,{seed:11})
  const a=await exported(s),b=await exported(s)
  assert.ok(a.stream.equals(b.stream))
  for(const other of [{seed:0},{growthStage:2}]){
    const c=await exported({...s,...other})
    assert.notDeepEqual(a.spec.box,c.spec.box)
    assert.ok(!a.stream.equals(c.stream))
  }
})

test('still air leaves rigid geometry, height and scale independent of the playback camera',async()=>{
  const s=settings(5188,{wind:0}),a=await exported(s)
  const b=await exported({...s,height:3,scale:2})
  assert.equal(a.spec.tracks,0)
  assert.ok(a.spec.layers.every(layer=>!layer.skinned))
  assert.ok(Math.abs(a.spec.box.span*2-b.spec.box.span)<1e-5)
  assert.ok(Math.abs(a.spec.box.center[1]*2+3-b.spec.box.center[1])<1e-5)
})

test('the three original plants and a cliff retain volume and support deterministic seeks',async()=>{
  for(const id of [4928,4929,4930,5186]){
    const s=settings(id),{spec,stream}=await exported(s,geometrySpec(s))
    assert.ok(spec.layers.some(l=>l.name==='Foliage'))
    if(id===5186)assert.ok(spec.layers.some(l=>l.name==='Cliff'))
    const at=spec.motionOffset,stride=spec.tracks*6
    assert.ok(stride>0)
    assert.ok(!stream.subarray(at,at+stride).equals(stream.subarray(at+72*stride,at+73*stride)))
    assert.ok(stream.subarray(at,at+stride).equals(stream.subarray(at+spec.frames*stride,at+(spec.frames+1)*stride)))
    const air=spec.drift
    let pos=spec.bytes-air.bytes+air.items*8
    for(let f=0;f<=air.frames;f++){
      const count=stream.readUInt16LE(pos)
      pos+=2
      let previous=0
      for(let i=0;i<count;i++,pos+=14){
        const particle=stream.readUInt16LE(pos)
        assert.ok(particle>previous&&particle<=air.items)
        previous=particle
      }
    }
    assert.equal(pos,spec.bytes)
  }
})
