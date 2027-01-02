import test from 'node:test'
import assert from 'node:assert/strict'
import {CatmullRomCurve3,CylinderGeometry,IcosahedronGeometry,OctahedronGeometry,PlaneGeometry,SphereGeometry,Triangle,TubeGeometry,Vector3} from 'three'
import {reduceSurface} from '../src/export/ports/roblox/geometry/surface/index.js'

function input(geometry){
  const {attributes:{position,uv},index}=geometry
  const result={positions:position.array,uv:uv?.array,indices:index?.array}
  return result as typeof result & {colors?:Float32Array}
}

function check(source,limit){
  const result=reduceSurface(source,limit)
  const {vertices,indices}=result
  assert.ok(vertices instanceof Uint32Array&&indices instanceof Uint32Array)
  assert.ok(vertices.length<=limit&&indices.length%3===0)
  assert.equal(new Set(vertices).size,vertices.length)
  assert.equal(new Set(indices).size,vertices.length)
  assert.ok(vertices.every(i=>i<source.positions.length/3))
  assert.ok(indices.every(i=>i<vertices.length))
  const points=Array.from(vertices,i=>new Vector3().fromArray(source.positions,3*i))
  for(let i=0;i<indices.length;i+=3){
    const tri=new Triangle(points[indices[i]],points[indices[i+1]],points[indices[i+2]])
    assert.ok(tri.getArea()>0,'degenerate face')
  }
  return {...result,points}
}

// Compare physical edges, including the two texture banks on a closed seam.
function topology({points,indices}){
  const key=points.map(p=>p.clone().multiplyScalar(1e6).round().toArray().join(','))
  const edges=new Map()
  for(let i=0;i<indices.length;i+=3){
    for(let n=0;n<3;n++){
      const left=key[indices[i+n]],right=key[indices[i+(n+1)%3]]
      const id=left<right?left+'/'+right:right+'/'+left
      const edge=edges.get(id)??{count:0,direction:0}
      edge.count++
      edge.direction+=left<right?1:-1
      edges.set(id,edge)
    }
  }
  let boundary=0
  for(const {count,direction} of edges.values()){
    if(count===1)boundary++
    else assert.ok(count===2&&direction===0,'non-manifold or inconsistent edge')
  }
  return {boundary,euler:new Set(key).size-edges.size+indices.length/3}
}

test('indexed and unindexed grids preserve the entire outline, winding and area',()=>{
  const geometry=new PlaneGeometry(4,2,39,29)
  for(const grid of [geometry,geometry.toNonIndexed()]){
    const source=input(grid),copy=structuredClone(source)
    const {points,indices,vertices}=check(source,200)
    assert.equal(vertices.length,200)
    assert.deepEqual(source,copy)
    assert.deepEqual(reduceSurface(source,200),{vertices,indices})
    let area=0
    for(let i=0;i<indices.length;i+=3){
      const t=new Triangle(points[indices[i]],points[indices[i+1]],points[indices[i+2]])
      assert.ok(t.getNormal(new Vector3()).z>.999)
      area+=t.getArea()
    }
    assert.ok(Math.abs(area-8)<1e-5)
    assert.equal(topology({points,indices}).euler,1)
  }
})

test('a tenfold sphere reduction keeps the seam closed and the surface convex at its scale',()=>{
  const source=input(new SphereGeometry(1,63,47))
  const reduced=check(source,307)
  assert.deepEqual(topology(reduced),{boundary:0,euler:2})
  const {points,indices,vertices}=reduced
  let area=0
  for(let i=0;i<indices.length;i+=3){
    const t=new Triangle(points[indices[i]],points[indices[i+1]],points[indices[i+2]])
    const mid=t.getMidpoint(new Vector3())
    assert.ok(mid.length()>.966&&t.getNormal(new Vector3()).dot(mid)>.93)
    area+=t.getArea()
    const u=[0,1,2].map(j=>source.uv[2*vertices[indices[i+j]]])
    assert.ok(Math.max(...u)-Math.min(...u)<.5,'edge crossing the UV wrap')
  }
  assert.ok(area>.975*4*Math.PI)
})

test('a bent tube retains both open rims, with no cracks along the wall',()=>{
  const line=new CatmullRomCurve3([new Vector3(),new Vector3(.5,.71,.3),new Vector3(1,1.3,1.3),new Vector3(2,2,2)])
  const source=input(new TubeGeometry(line,69,.13,19,false))
  const r=check(source,192),stats=topology(r)
  assert.equal(stats.euler,0)
  assert.ok(stats.boundary>=12)
  const caps=[...r.vertices].map(i=>source.uv[2*i])
  for(const edge of [0,1])assert.ok(caps.filter(u=>u===edge).length>=6)
})

test('a displaced periodic seam keeps identical samples along both UV banks',()=>{
  const source=input(new CylinderGeometry(1,1,1,42,20,true))
  const {positions:p,uv}=source
  for(let i=0;i<uv.length/2;i++)if(uv[2*i]===1)p[3*i]+=Math.sin(i)*.000055
  const {vertices}=check(source,124)
  const banks=[0,1].map(u=>Array.from(vertices).filter(i=>uv[2*i]===u).map(i=>uv[2*i+1]).sort())
  assert.ok(banks[0].length>=2)
  assert.deepEqual(...banks as Parameters<typeof assert.deepEqual>)
})

test('vertex IDs still address the animated wing, UVs and colors after bending',()=>{
  const source=input(new PlaneGeometry(1,1,43,22))
  const {positions:p,uv}=source
  source.colors=new Float32Array(p.length/3*4)
  for(let i=0;i<p.length/3;i++){
    const u=uv[2*i],v=uv[2*i+1]
    p[3*i]=3*u
    p[3*i+1]=(.22+.57*Math.sin(Math.PI*u))*v
    p[3*i+2]=.41*u*u+.131*Math.sin(v*Math.PI)*u
    source.colors.set([u,v,1-u,.6+.4*v],i*4)
  }
  const r=check(source,144)
  assert.equal(topology(r).euler,1)
  const posed=Array.from(r.vertices,i=>new Vector3(p[3*i],p[3*i+1],p[3*i+2]-.54*uv[i*2]**2))
  for(let i=0;i<r.indices.length;i+=3){
    const t=new Triangle(...[0,1,2].map(k=>posed[r.indices[i+k]]))
    assert.ok(t.getNormal(new Vector3()).z>0)
  }
})

test('faceted triangle colors can share geometry while incompatible texture banks stay split',()=>{
  const source=input(new PlaneGeometry(2,1,2,1).toNonIndexed())
  const {uv,positions}=source
  for(let i=6;i<12;i++)uv[i*2]+=.5
  source.colors=Float32Array.from({length:48},(_,i)=>i/48)
  const {vertices,indices}=check(source,8)
  assert.equal(indices.length,12)
  const seam=Array.from(vertices).filter(i=>positions[3*i]===0)
  assert.equal(seam.length,4)
  assert.deepEqual(new Set(seam.map(i=>uv[i*2])),new Set([.5,1]))
})

test('a tiny solid retains all twelve corners even when its pole UVs exceed the budget',()=>{
  for(const g of [new IcosahedronGeometry(),new OctahedronGeometry()]){
    const source=input(g)
    const result=check(source,12)
    assert.equal(result.indices.length,source.positions.length/3)
    assert.deepEqual(topology(result),{boundary:0,euler:2})
  }
})

test('small detached details cannot consume the main body budget',()=>{
  const g=new SphereGeometry(1,20,12).toNonIndexed()
  const p=Array.from(g.attributes.position.array)
  const first=p.length/3
  for(let i=0;i<180;i++){
    const x=(i-90)*.003
    p.push(x,1,0,x+.001,1,0,x,1.01,0)
  }
  const r=check({positions:Float32Array.from(p)},128)
  const body=r.points.filter((p,i)=>r.vertices[i]<first)
  assert.ok(body.length>90)
  for(const axis of ['x','y','z']){
    assert.ok(Math.max(...body.map(v=>v[axis]))>.95)
    assert.ok(Math.min(...body.map(v=>v[axis]))<-.95)
  }
})

test('isolated, equally sized particles are sampled across the plume',()=>{
  const p=[]
  for(let i=0;i<120;i++)p.push(i,0,0,i+.5,0,0,i,.5,0)
  const r=check({positions:Float32Array.from(p)},30)
  const x=r.points.map(v=>v.x)
  assert.equal(r.vertices.length,30)
  assert.ok(Math.min(...x)<10&&Math.max(...x)>110)
})

test('bad shader positions discard only their faces, even below the vertex budget',()=>{
  const positions=Float32Array.of(0,0,0,1,0,0,1,1,0,0,1,0,NaN,0,0,0,Infinity,0)
  const indices=Uint16Array.of(0,1,2,0,2,3,1,4,0,1,2,5,0,1,1)
  const colors=new Float32Array(24).fill(NaN)
  for(const limit of [3,20]){
    const r=check({positions,indices,colors},limit)
    assert.equal(r.vertices.length,Math.min(4,limit))
    assert.ok(r.vertices.every(i=>i<4))
  }
})

test('empty samples and impossible budgets return empty typed arrays',()=>{
  for(const limit of [0,1,2]){
    assert.equal(check(input(new PlaneGeometry()),limit).vertices.length,0)
  }
  assert.equal(check({positions:new Float32Array()},16).indices.length,0)
  assert.throws(()=>reduceSurface({positions:new Float32Array(9),indices:[0,1,3]},5),RangeError)
})
