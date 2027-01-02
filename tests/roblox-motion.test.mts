import test from 'node:test'
import assert from 'node:assert/strict'
import {motionCost,motionRanges,MAX_BYTES} from '../src/export/ports/roblox/geometry/motion.js'
import {clipSurfaces} from '../src/export/ports/roblox/geometry/coverage.js'
import {geometryEncoder} from '../src/export/ports/roblox/geometry/codec.js'
import {gather} from '../src/export/ports/roblox/geometry/pose.js'
import {convertThree} from '../src/export/ports/roblox/geometry/index.js'
import {Mesh,BufferGeometry,Float32BufferAttribute,MeshBasicMaterial} from 'three'

function frame(xs,alpha){
  const p=Buffer.alloc(16+xs.length*10)
  p.writeFloatLE(.001,12)
  xs.forEach((v,i)=>{p.writeUInt16LE(v,16+10*i);p[25+10*i]=alpha[i]})
  return p
}
const ids=Uint16Array.of(0,1,2)
const flags=frames=>[...new Uint8Array(motionRanges(ids,{vertices:3},frames,25,1).buffer,4,frames.length)]

test('valid cutout corners move with visible neighbours in both playback directions',()=>{
  const a=frame([0,5,10],[255,0,255])
  const b=frame([40,45,50],[255,0,255])
  assert.deepEqual(flags([a,b]),[3,5])
  assert.deepEqual(flags([a,b,a]),[3,7,5])
})

test('crossing the movement threshold freezes the entire triangle once',()=>{
  const a=frame([0,5,10],[255,255,255])
  const b=frame([140,165,161],[255,255,255])
  assert.deepEqual(flags([a,b]),[1,1])
})

test('a recycled dormant slot is never interpolated through its hidden address',()=>{
  const a=frame([0,5,10],[255,255,255])
  const hidden=frame([40,45,50],[0,0,0])
  const b=frame([60,65,70],[255,255,255])
  assert.deepEqual(flags([hidden,a,hidden,b,hidden]),[0,1,0,1,0])
})

test('shared, scattered and degenerate triangles stay in a single motion range when connected',()=>{
  const a=frame([0,5,10,1,6,11,14,19],[255,255,255,0,0,0,255,0])
  const b=frame([20,25,30,1,6,11,14,19],[255,255,255,0,0,0,255,0])
  const rows=motionRanges(Uint16Array.of(0,1,6,3,4,5,7,7,7),{vertices:8},[a,b],25,1)
  assert.equal(rows[0],1)
  assert.equal(rows[1],8)
})

test('1440-frame maximum density disjoint triangles include the motion header in 48 MiB',()=>{
  const frames=1440,vertices=3*Math.floor((MAX_BYTES-16*frames)/(3*(10*frames+12+motionCost(frames))))
  const frameSize=16+10*vertices,indexBytes=2*vertices
  const keys=Array.from({length:frames},(_,i)=>{
    const data=Buffer.alloc(frameSize+(i===0?indexBytes:0))
    if(i===0)for(let k=0;k<vertices;k++)data.writeUInt16LE(k,k*2)
    const p=i===0?indexBytes:0
    data.writeFloatLE(.001,p+12)
    for(let k=i%2*3;k<vertices;k+=6)data[p+25+10*k]=255
    return data
  })
  const spec={frameSize,indexBytes,frames,box:{span:1},layers:[{vertices,triangles:vertices/3,solid:false}]}
  const out=clipSurfaces({frames:keys,spec})
  assert.equal(out.blocks[0].byteLength,indexBytes+2+(frames+2)*vertices/3)
  assert.equal(out.blocks.reduce((n,r)=>n+r.byteLength,0),out.spec.bytes)
  assert(out.spec.bytes<=MAX_BYTES)
})

test('the exact post-coverage byte guard rejects an oversize animation',()=>{
  const vertices=3500,frames=1440,frameSize=16+10*vertices,indexBytes=6
  const rest=Buffer.alloc(frameSize),first=Buffer.alloc(indexBytes+frameSize)
  rest[25]=first[indexBytes+25]=255
  first.writeUint16LE(1,2)
  first.writeUint16LE(2,4)
  const spec={frameSize,indexBytes,frames,box:{span:1},layers:[{vertices,triangles:1,solid:false}]}
  assert.throws(()=>clipSurfaces({frames:[first,...Array(frames-1).fill(rest)],spec}),/3D cache is full/)
})

function pack(positions,alpha,indices){
  const vertices=alpha.length
  const plan={total:vertices,layers:[{faces:Uint16Array.from(indices),spec:{vertices,solid:false}}]}
  const codec=geometryEncoder(plan)
  const data=Buffer.from(codec.encode(Float32Array.from(positions),Uint8Array.from(alpha.flatMap(a=>[255,255,255,a])),true))
  const {box,indexBytes:j}=codec.finish()
  const at=v=>[0,1,2].map(k=>data.readFloatLE(j+k*4)+data.readFloatLE(j+12)*data.readUint16LE(j+16+10*v+2*k))
  return {at,box}
}
test('a gradient triangle spans all valid corners regardless of their individual alpha',()=>{
  const {at,box}=pack([0,0,0,1,0,0,0,1,0],[255,0,0],[0,1,2])
  const area=at(1)[0]*at(2)[1]*.5
  assert(Math.abs(area-.5)<.00001)
  assert.deepEqual(box.center,[.5,.5,0])
})
test('one ring excludes fully transparent adjacent faces and disconnected dormant instances',()=>{
  const {box}=pack([0,0,0,1,0,0,0,1,0,0,80,0,0,99,0,0,100,0,0,101,0],[255,0,0,0,0,0,0],[0,1,2,1,2,3,4,5,6])
  assert.deepEqual(box.center,[.5,.5,0])
  assert.equal(box.span,1.025)
})
test('an invalid shader address folds to a visible neighbour rather than another distant mesh',()=>{
  const {at}=pack([0,0,0,1,0,0,0,1,0,100,100,0,101,100,0,NaN,0,0],[255,255,255,255,255,255],[0,1,2,3,4,5])
  assert.deepEqual(at(5),at(3))
})
test('absent shader vertices do not inherit positions from a previous frame',()=>{
  const positions=Float32Array.of(100,0,0,200,0,0,300,0,0)
  const rgba=new Uint8Array(12)
  const world=Float32Array.of(0,0,0,0,1,0,0,1,0,1,0,1)
  const colors=new Float32Array(12).fill(1)
  const a={world,colors,n:3,active:1,offset:0}
  gather({layers:[{a,chosen:[0],first:0,vertices:[0,1,2]}]},positions,rgba)
  assert(!Number.isFinite(positions[0]))
  assert.equal(rgba[3],0)
  assert.equal(rgba[7],255)
})
test('the public Three.js conversion preserves an isolated alpha ramp',async()=>{
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3))
  g.setAttribute('color',new Float32BufferAttribute([1,0,0,1,1,0,0,0,1,0,0,0],4))
  const m=new MeshBasicMaterial({transparent:true,vertexColors:true})
  const obj=new Mesh(g,m)
  try{
    const out=await convertThree(obj,{yieldToUI:()=>{}})
    assert.deepEqual(out.spec.box.center,[.5,.5,0])
    assert.equal(out.spec.box.span,1.025)
    assert(out.files[0].data.includes('row.motion'))
  }finally{g.dispose();m.dispose()}
})
