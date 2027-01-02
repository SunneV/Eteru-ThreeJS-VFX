import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {gestureBuffers} from '../src/packs/gesture/buffers.js'
import {beams} from '../src/packs/dragons/duel/beams.js'
import {detailOf} from '../src/core/formKit/recipe.js'
import {beamOrder} from '../src/export/ports/roblox/geometry/duel/beams.js'
import {stripLayout,stripGrid,luminousGrid} from '../src/export/ports/roblox/geometry/strips/grid.js'
import {tubes} from '../src/export/ports/roblox/geometry/strips/topology.js'
import {linkedStroke} from '../src/export/ports/roblox/geometry/strips/links.js'
import {gather} from '../src/export/ports/roblox/geometry/pose.js'
import {occupants} from '../src/export/ports/roblox/geometry/pool.js'
import {quadPackets,quadGrid} from '../src/export/ports/roblox/geometry/gpu/quads.js'

test('both plane directions retain the stroke centre, while a cylinder keeps its seam',()=>{
  for(const [w,h] of [[36,1],[1,36]]){
    const src=new T.PlaneGeometry(1,1,w,h)
    const strips=stripLayout(src)
    assert.deepEqual(strips.ends,[37])
    const grid=stripGrid(src,strips)
    for(let i=1;i<111;i+=3)assert.equal(grid.attributes.uv.getComponent(i,w===1?0:1),.5)
    assert.equal(grid.attributes.position.count,111)
  }
  assert.equal(stripLayout(new T.CylinderGeometry(1,.5,4,36,1,true)),null)
})

test('an index gap separates closed tubes, each with depth on both sides',()=>{
  const src=new T.PlaneGeometry(1,4,1,7)
  src.setIndex([...src.index.array.slice(0,18),...src.index.array.slice(24)])
  const layout=stripLayout(src)
  assert.deepEqual(layout.ends,[4,8])
  const grid=stripGrid(src,layout)
  const shape=tubes(layout,32)
  assert.deepEqual(shape.ends,[16,32])
  for(let i=0;i<shape.indices.length;i+=3){
    const tri=shape.indices.slice(i,i+3)
    assert.equal(Math.max(...tri)<16,Math.min(...tri)<16)
  }
  const p=grid.attributes.position
  const world=new Float32Array(p.count*4),colors=new Float32Array(p.count*4).fill(1)
  for(let i=0;i<p.count;i++)world.set([p.getX(i),p.getY(i),0,1],4*i)
  const a={world,colors,n:p.count,active:1,offset:0}
  const xyz=new Float32Array(96),rgba=new Uint8Array(128)
  gather({layers:[{a,...shape,chosen:[0],first:0}]},xyz,rgba)
  for(let i=0;i<32;i+=4){
    assert.ok(xyz[i*3+5]*xyz[i*3+11]<0)
    assert.equal(rgba[4*i+7],255)
  }
  for(const n of [4,8,20,27])assert.ok(tubes(layout,n).vertices.length<=n)
})

test('a luminous grid samples inner columns, rejecting incomplete and normal-mapped shapes',()=>{
  const shader={vertexShader:'vec3 surface(vec2 p){return cross(go,toEye);}'}
  for(const cols of [3,4]){
    const src=new T.PlaneGeometry(1,3,cols-1,12)
    assert.equal(luminousGrid(src,shader),null)
    src.deleteAttribute('normal')
    const strip=luminousGrid(src,shader)
    assert.deepEqual(strip.ends,[13])
    const g=stripGrid(src,strip)
    assert.equal(g.attributes.uv.count,39)
    assert.equal(g.attributes.uv.getX(1),.5)
    src.setDrawRange(0,12)
    assert.equal(luminousGrid(src,shader),null)
  }
})

test('packed quads retain each centre and do not rewrite shaders using vertex identity',()=>{
  const g=new T.BufferGeometry()
  const corners=[0,0,0,2,0,0,2,2,0,0,2,0,6,0,0,8,0,0,6,2,0,8,2,0]
  g.setAttribute('position',new T.Float32BufferAttribute(corners,3))
  g.setAttribute('ink',new T.Float32BufferAttribute([1,1,1,1,2,2,2,2],1))
  g.setIndex([0,1,2,0,2,3,4,5,6,6,5,7])
  assert.equal(quadPackets(g,{vertexShader:''}),2)
  assert.equal(quadPackets(g,{vertexShader:'int id=gl_VertexID;'}),0)
  const grid=quadGrid(g,2,2)
  assert.deepEqual([4,13].map(i=>grid.attributes.position.getX(i)),[1,7])
  assert.deepEqual([4,13].map(i=>grid.attributes.ink.getX(i)),[1,2])
  g.index.array[6]=0
  assert.equal(quadPackets(g,{vertexShader:''}),0)
})

test('retired identities leave a completely empty pose before a new owner appears',()=>{
  const pool=occupants({a:{count:5},ids:[0,1,2,3],n:2})
  const read=(...ids)=>Array.from(pool.frame(i=>ids.includes(i)))
  assert.deepEqual(read(2,1),[1,2])
  assert.deepEqual(read(0,1,2),[1,2])
  assert.deepEqual(read(0,2),[-1,2])
  assert.deepEqual(read(0,2),[0,2])
  assert.deepEqual(read(0,4),[0,-1])
  assert.deepEqual(read(0,4),[0,4])
})

test('each chain link closes within its own ring, without triangles crossing a gap',()=>{
  const {geometry:g}=gestureBuffers({id:1,sequence:['chains','spark'],seed:73},0,0)
  const strips=stripLayout(g)
  const a={object:{geometry:g},strips,geometry:stripGrid(g,strips),
    pool:Array.from({length:g.instanceCount},(_,i)=>i)}
  const {main,rest,shape}=linkedStroke(a,9200)
  assert.ok(main.length&&rest.length)
  const n=shape.links.circle.length*3
  assert.equal(shape.links.rings,17)
  assert.equal(shape.vertices.length,17*n)
  assert.ok(main.length*shape.vertices.length<=9200)
  for(let i=0;i<shape.indices.length;i+=3)
    assert.equal(new Set(shape.indices.slice(i,i+3).map(v=>Math.floor(v/n))).size,1)
  assert.equal(linkedStroke(a,24),null)
})

test('beam cores are present before duplicated light shells spend the budget',()=>{
  const group=new T.Group()
  beams(group,{detail:detailOf({}),uniforms:{}})
  const pool=[0,6,12,1,7,13]
  assert.deepEqual(beamOrder(group.children[0],pool.slice()),[0,1,6,7,12,13])
  assert.deepEqual(beamOrder(new T.Mesh(),pool.slice()),pool)
})
