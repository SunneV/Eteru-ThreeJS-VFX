import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Group,Mesh,MeshBasicMaterial} from 'three'
import {clipSurfaces} from '../src/export/ports/roblox/geometry/coverage.js'
import {geometryEncoder} from '../src/export/ports/roblox/geometry/codec.js'
import {convertThree} from '../src/export/ports/roblox/geometry/index.js'
import {occupancy,MAX_BYTES} from '../src/export/ports/roblox/geometry/motion.js'

const fast={yieldToUI:()=>{}}

test('direct seeks keep complete active islands, including transparent edges and holes between layers',()=>{
  const plan={total:12,layers:[false,true].map(solid=>({
    faces:Uint16Array.of(0,1,2,3,4,5),spec:{solid,vertices:6,triangles:2}
  }))}
  const measure=occupancy(plan)
  const codec=geometryEncoder(plan),frames=[]
  const masks=[[0,1,2,3],[1,3],[],[0,2],[0,1,3],[3],[0,1,2,3]]
  const xyz=new Float32Array(36)
  for(const ids of masks){
    const rgba=new Uint8Array(48)
    for(const id of ids)for(let k=0;k<3;k++){
      const i=id*3+k
      xyz[3*i]=i+frames.length
      rgba[4*i]=1+i
      rgba[4*i+1]=frames.length
      rgba[4*i+3]=id<2&&k===1?0:255
    }
    assert.equal(measure(rgba),ids.length*3)
    frames.push(codec.encode(xyz,rgba,!frames.length))
  }
  const input={frames,spec:{...codec.finish(),frames:frames.length,layers:plan.layers.map(a=>a.spec)}}
  const out=clipSurfaces(input),{spec}=out
  const stream=Buffer.concat(out.blocks)
  assert.equal(clipSurfaces(input,true),stream.length)
  assert.equal(spec.bytes,stream.length)
  assert.ok(stream.length<spec.indexBytes+spec.frames*spec.frameSize)
  assert.equal(stream.readUInt32LE(spec.frameTable),spec.indexBytes)
  const address=i=>i===frames.length?stream.length:stream.readUInt32LE(spec.frameTable+4*i)
  for(const i of [3,0,2,6,5,4,1]){
    const a=address(i),b=address(i+1)
    assert.equal(b-a,16+masks[i].length*30)
    const raw=frames[i].subarray(i===0?input.spec.indexBytes:0)
    assert.deepEqual(stream.subarray(a,a+16),Buffer.from(raw.subarray(0,16)))
    masks[i].forEach((id,j)=>{
      const start=a+16+j*30,k=16+id*30
      assert.deepEqual(stream.subarray(start,start+30),Buffer.from(raw.subarray(k,k+30)))
    })
  }
})

test('temporary actors can share the time budget without losing sample rate or world-space detail',async()=>{
  const group=new Group(),material=new MeshBasicMaterial({transparent:true})
  const shape=new BoxGeometry(1,1,1,8,8,8)
  for(let i=0;i<12;i++){
    const actor=new Mesh(shape,material)
    actor.position.x=2*i
    group.add(actor)
  }
  const result=await convertThree(group,{...fast,fps:120,duration:12,update(t){
    const step=Math.min(3,Math.floor(t/3))
    group.children.forEach((obj,i)=>{obj.visible=i%4===step})
  }})
  const {vertices,bytes,frames,frameSize}=result.spec
  assert.equal(frames,1440)
  assert.equal(vertices,12*shape.attributes.position.count)
  assert.ok(frameSize*frames>MAX_BYTES)
  assert.ok(bytes<MAX_BYTES*.55)
  assert.match(result.files[0].data,/local start = read32\(stream,offset/)
  assert.match(result.files[0].data,/range.bits\+other/)
})

test('large models scale the pivot and all axes together inside Roblox part bounds',async()=>{
  const mesh=new Mesh(new BoxGeometry(866,4,5),new MeshBasicMaterial())
  mesh.position.set(182,2,9)
  const out=await convertThree(mesh,fast)
  const {box,studsPerMeter}=out.spec
  assert.deepEqual(box.center,[182,2,9])
  assert.equal(studsPerMeter*box.span,2048)
  assert.match(out.files[0].data,/math.min\(UNIT \* requested, 2048 \/ EXTENT\)/)
  assert.match(out.files[0].data,/CFrame.new\(CENTER \* scale/)
})
