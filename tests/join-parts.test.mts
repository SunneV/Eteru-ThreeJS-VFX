import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,PlaneGeometry} from 'three'
import {joinParts} from '../src/core/geometry/joinParts.js'

test('joining indexed and loose triangles keeps part tags, corner normals and ownership',()=>{
  const base=new BoxGeometry(1,2,3),loose=base.toNonIndexed(),plane=new PlaneGeometry()
  base.dispose()
  const released=[]
  const sources=[plane,loose]
  for(const g of sources)g.addEventListener('dispose',()=>released.push(g))
  const mesh=joinParts(sources,[8,514])
  assert.deepEqual(released,sources)
  assert.ok(mesh.index.array instanceof Uint16Array)
  assert.equal(mesh.attributes.position.count,4+36)
  assert.deepEqual([...mesh.index.array],[...plane.index.array,...Array.from({length:36},(_,i)=>4+i)])
  assert.deepEqual([...mesh.attributes.part.array],[...Array(4).fill(8),...Array(36).fill(514)])
  for(const key of ['normal','position']){
    const expected=sources.flatMap(g=>[...g.attributes[key].array])
    assert.deepEqual([...mesh.attributes[key].array],expected)
  }
  mesh.dispose()
})

test('large assemblies promote the index before the reserved 16-bit restart index',()=>{
  const a=new PlaneGeometry(1,1,255,255),b=new PlaneGeometry()
  const g=joinParts([a,b],[0,1])
  assert.ok(g.index.array instanceof Uint32Array)
  assert.deepEqual([...g.index.array.slice(-6)],[...b.index.array].map(i=>65536+i))
  g.dispose()
})
