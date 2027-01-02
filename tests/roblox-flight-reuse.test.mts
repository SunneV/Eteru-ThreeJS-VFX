import assert from 'node:assert/strict'
import test from 'node:test'
import {flightReader} from '../src/export/ports/roblox/geometry/flight/reuse.js'

test('An identical atmospheric pass reuses the GPU read until its transform diverges',()=>{
  const geometry={},parent={},matrixWorld={equals:m=>m===matrixWorld}
  const uniforms={uPose:{},uSkin:{},uPane:{},uPaneWay:{}}
  const createRow=()=>{const value={geometry,object:{parent,matrixWorld},active:1,count:1,n:30,
    material:{uniforms,fragmentShader:'inTheOpen()',vertexShader:'poseAt()',transparent:true}};return value as typeof value & {offset?:number}}
  const a=createRow(),twin=createRow(),other=createRow()
  other.material.uniforms={...uniforms}
  let releases=0
  const reader=flightReader(null,null,[a,twin,other],(_,__,items)=>{
    items.forEach((v,i)=>{v.offset=i*v.n})
    return {read:()=>items.length,dispose(){releases++}}
  })
  assert.equal(reader.read(),2)
  assert.equal(twin.offset,a.offset)
  assert.notEqual(other.offset,a.offset)
  twin.object.matrixWorld={equals:()=>false}
  assert.equal(reader.read(),3)
  assert.notEqual(twin.offset,a.offset)
  assert.equal(reader.read(),3)
  reader.dispose()
  assert.equal(releases,2)
})
