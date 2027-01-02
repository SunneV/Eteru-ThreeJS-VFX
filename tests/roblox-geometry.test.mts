import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {convertThree,exportDoc,get} from '../src/api/index.js'
import {geometrySpec} from '../src/export/ports/roblox/geometry/spec.js'
import {bakeGeometry} from '../src/export/ports/roblox/geometry/bake.js'
import {stripGrid,stripLayout} from '../src/export/ports/roblox/geometry/strips/grid.js'
import {geometryFiles} from '../src/export/ports/roblox/geometry/files.js'

const cube=()=>new T.Mesh(new T.BoxGeometry(1,2,3),new T.MeshBasicMaterial({color:0xe06f34}))
const fast={yieldToUI:()=>{}}
function read(result){
  const {spec,files}=result,model=files.find(f=>f.name==='Eteru3D.rbxmx').data
  const stream=Buffer.concat([...model.matchAll(/<string name="Value">([^<]+)<\/string>/g)].map(m=>Buffer.from(m[1],'base64')))
  assert.equal(stream.length,spec.bytes)
  assert.equal(spec.indexBytes,spec.frameTable+spec.frames*4)
  assert.ok(spec.bytes<=spec.indexBytes+spec.frames*spec.frameSize)
  function vertex(i,j){
    const base=stream.readUInt32LE(spec.frameTable+4*i),start=base+16+j*10
    const unit=stream.readFloatLE(base+12)
    return {xyz:[0,1,2].map(k=>stream.readFloatLE(base+k*4)+stream.readUInt16LE(start+2*k)*unit),
      rgba:[...stream.subarray(start+6,start+10)]}
  }
  return {model,stream,vertex}
}

test('standalone meshes retain world positions, material colours and a persistent static pose',async()=>{
  const parent=new T.Group(),mesh=cube()
  parent.add(mesh)
  parent.position.set(1,-2,4)
  mesh.position.z=-8
  mesh.name='top "handle" ]]> end'
  const result=await convertThree(mesh,fast)
  const {spec}=result,{model,vertex}=read(result)
  assert.equal(spec.frames,1)
  assert.equal(spec.triangles,12)
  assert.deepEqual(spec.box.center,[1,-2,-4])
  assert.equal(spec.layers[0].groups,1)
  assert.match(model,/CreateEditableMesh\(/)
  assert.match(model,/BatchSetValues/)
  assert.match(model,/if N == 1 then show\(0, false\) return end/)
  assert.doesNotMatch(model,/ParticleEmitter|BillboardGui|Decal|HttpService/)
  assert.deepEqual(vertex(0,0).rgba,[224,111,52,255])
  const p=new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,0)
  assert.ok(p.applyMatrix4(mesh.matrixWorld).distanceTo(new T.Vector3(...vertex(0,0).xyz))<.0001)
})

test('absolute time, including the end point, drives instance poses without a camera',async()=>{
  const shape=cube(),mesh=new T.InstancedMesh(shape.geometry,shape.material,2)
  mesh.setMatrixAt(0,new T.Matrix4())
  const options={...fast,update:t=>mesh.setMatrixAt(1,new T.Matrix4().makeTranslation(3*t,0,-8)),duration:2,fps:4}
  const a=await convertThree(mesh,options),b=await convertThree(mesh,options)
  assert.equal(a.spec.frames,9)
  assert.equal(a.spec.triangles,24)
  const {stream,vertex}=read(a)
  assert.deepEqual(stream,read(b).stream)
  for(const i of [0,4,8]){
    const [x,,z]=vertex(i,24).xyz
    assert.ok(Math.abs(x-.5-3*i/4)<.001)
    assert.ok(Math.abs(z+6.5)<.001)
  }
  assert.equal((await convertThree(mesh,{...options,loop:true})).spec.frames,8)
})

test('moving an opaque cutout cannot drag the edge of a visible neighbour',async()=>{
  const g=new T.PlaneGeometry()
  const color=new T.BufferAttribute(new Float32Array(16).fill(1),4)
  g.setAttribute('color',color)
  const sheet=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  const result=await convertThree(sheet,{...fast,duration:1,fps:4,update:t=>color.setW(0,t>=.5?0:1)})
  const {stream,model}=read(result)
  assert.equal(result.spec.layers[0].groups,2)
  assert.equal(result.spec.layers[0].slots,6)
  assert.equal(stream.readUInt16LE(2),3)
  assert.equal(stream.readUInt16LE(12),31)
  assert.match(model,/part.Transparency = def\[5\] and 0/)
  assert.match(model,/DoubleSided = true/)
})

test('the middle of a two-edge ribbon remains available for glow sampling',()=>{
  const original=new T.PlaneGeometry(10,2,12,1)
  const grid=stripGrid(original,stripLayout(original))
  assert.equal(grid.attributes.position.count,39)
  for(let i=1;i<39;i+=3){
    assert.equal(grid.attributes.uv.getY(i),.5)
    assert.equal(grid.attributes.position.getY(i),0)
  }
  assert.equal(original.attributes.position.count,26)
})

test('the public export path retains the seed and packages actual geometry',async()=>{
  const opts={robloxMode:'3d',range:[.4,.42],unpack:true,
    frames:({geometry,settings})=>{
      assert.equal(settings.seed,815)
      assert.ok(geometry.frames>=2)
      return bakeGeometry([cube()],geometry,fast)
    }}
  const doc=await get('fx:4868')
  doc.seed=815
  const {files,spec}=await exportDoc(doc,'roblox',opts)
  assert.ok(files[0].name.endsWith('-roblox-3d.zip'))
  assert.ok(files.some(f=>f.name.endsWith('/Eteru3D.rbxmx')))
  assert.ok(files.every(f=>!f.name.endsWith('.png')))
  assert.equal(spec.seed,815)
  assert.equal(spec.triangles,12)
})

test('bad input, empty ranges and cancelled work fail before delivery',async()=>{
  await assert.rejects(convertThree({}),/Object3D/)
  for(const bad of [{duration:NaN},{fps:0},{maxVertices:0}]){
    await assert.rejects(convertThree(cube(),bad),RangeError)
  }
  await assert.rejects(convertThree(new T.Group(),fast),/visible 3D geometry/)
  await assert.rejects(convertThree(cube(),{signal:AbortSignal.abort()}),{name:'AbortError'})
  assert.throws(()=>geometrySpec({duration:2,rate:1,energy:1},{range:[.7,.1]}),/range/)
  assert.throws(()=>geometryFiles({},{}),/Missing geometry/)
  await assert.rejects(exportDoc('fx:4868','roblox',{robloxMode:'3d'}),/renderer/)
})

test('points, segments and sprites turn into bounded solids',async()=>{
  const geometry=new T.BufferGeometry().setFromPoints([new T.Vector3(-3,0,0),new T.Vector3(3,0,2)])
  for(const [object,tris] of [[new T.Points(geometry),16],[new T.Line(geometry),8],[new T.Sprite(),8]]){
    const {spec}=await convertThree(object,fast)
    assert.equal(spec.triangles,tris)
    assert.ok(spec.box.span>.5)
  }
})

test('visible albedo samples are transferred with their sRGB tint',async()=>{
  const mesh=cube()
  const texture=new T.DataTexture(new Uint8Array([37,183,211,255]),1,1)
  texture.colorSpace=T.SRGBColorSpace
  mesh.material.color.setScalar(1)
  mesh.material.map=texture
  const {vertex}=read(await convertThree(mesh,fast))
  assert.deepEqual(vertex(0,0).rgba,[37,183,211,255])
})

test('matching materials share editable memory, even if a layer starts hidden',async()=>{
  const group=new T.Group()
  for(let i=0;i<18;i++){
    const mesh=cube()
    mesh.position.x=i
    group.add(mesh)
  }
  const last:RenderNode=group.children.at(-1)
  const result=await convertThree(group,{...fast,duration:1,fps:3,update(t){
    last.geometry.setDrawRange(0,t>.5?Infinity:0)
  }})
  assert.equal(result.spec.layers.length,1)
  assert.equal(result.spec.triangles,18*12)
  assert.equal(result.spec.layers[0].groups,2)
  assert.doesNotMatch(read(result).model,/AddTriangle\(lo,hi/)
})

test('an injected renderer cannot add Luau expressions to its numeric metadata',async()=>{
  const bake=await bakeGeometry([cube()],{frames:1,start:0,duration:1,loop:false},fast)
  bake.spec.duration='1, 0, 0'
  assert.throws(()=>geometryFiles({},bake),/metadata/)
})
