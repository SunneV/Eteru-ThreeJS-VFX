import assert from 'node:assert/strict'
import test from 'node:test'
import {flightRows} from '../src/export/ports/roblox/geometry/flight/index.js'
import {feathers} from '../src/export/ports/roblox/geometry/flight/feathers.js'
import {studySail,sails,fingers} from '../src/export/ports/roblox/geometry/flight/sails.js'
import {gather} from '../src/export/ports/roblox/geometry/pose.js'

interface MeshData {
  material?:Record<string,unknown>
  colors?:Float32Array
  world?:Float32Array
  sailMask?:unknown
  active?:number
}


function chart(count,w,h){
  const n=w*h,uv={count:n,getX:i=>(i%w)/(w-1),getY:i=>1-Math.floor(i/w)/(h-1)}
  const geometry={attributes:{uv,seat:{count,itemSize:4}}}
  const result={count,peak:count,n,indices:[0,w,1],geometry,object:{geometry}}
  return result as typeof result & MeshData
}
function check(a,shape,limit){
  const {indices,vertices}=shape
  assert.ok(vertices.length<=limit&&indices.length>0&&indices.length%3===0)
  for(const i of vertices)assert.ok(Number.isInteger(i)&&i>=0&&i<a.n*a.count)
  for(const i of indices)assert.ok(Number.isInteger(i)&&i>=0&&i<vertices.length)
  return new Set(vertices.map(i=>Math.floor(i/a.n)))
}

test('Both hands keep their four hooks and five live panels even at the minimum allocation',()=>{
  const a=chart(10,23,29),b=chart(8,10,35),n=a.n*a.count
  a.material={uniforms:{uWeb:{},uSkin:{}}}
  a.colors=new Float32Array(4*n).fill(1)
  a.world=new Float32Array(4*n).fill(1)
  for(let i=0;i<n;i++)a.world[4*i]=i
  for(let i=0;i<10;i++){
    const start=4*i*a.n
    a.colors.fill(0,start,start+4*23*9)
    studySail(a,i,start)
  }
  for(const budget of [350,661,1126,5567]){
    const x=Math.floor(budget*.31),y=Math.floor(budget*.17)
    const web=sails(a,x),bone=fingers(b,y)
    assert.equal(check(a,web,x).size,10)
    assert.equal(check(b,bone,y).size,8)
    for(const i of web.vertices)assert.ok(a.sailMask[i])
    for(let i=0;i<web.indices.length;i+=3){
      const ids=web.indices.slice(i,i+3).map(k=>web.vertices[k])
      assert.equal(new Set(ids).size,3)
    }
    for(let i=0;i<8;i++)assert.ok(bone.vertices.includes(i*b.n))
  }
  Object.assign(a,{offset:0,active:10})
  const {vertices}=sails(a,204),p=new Float32Array(vertices.length*3),c=new Uint8Array(vertices.length*4)
  const plan={layers:[{first:0,a,chosen:[0],vertices}]}
  for(const y of [0,5,-2,0]){
    a.world[4*vertices.at(-1)+1]=y
    gather(plan,p,c)
    assert.equal(p.at(-2),y)
    assert.equal(c.at(-1),255)
  }
  a.active=0
  gather(plan,p,c)
  assert.ok(!c.some(Boolean))
})

test('Six moving fans keep their own lifted coverts and separate tips',()=>{
  const seats=[]
  for(let pair=0;pair<3;pair++)for(const side of [-1,1])for(const lift of [0,.028,.055,.115]){
    const count=lift>.1?4:8
    for(let i=0;i<count;i++)seats.push([side,i/(count-1),pair,lift])
  }
  const a=chart(seats.length,5,13)
  const seat=Object.assign(a.geometry.attributes.seat,{getX:i=>seats[i][0],getY:i=>seats[i][1],getZ:i=>seats[i][2],getW:i=>seats[i][3]})
  for(const capacity of [117,252,430,700]){
    const shape=feathers(a,capacity)
    check(a,shape,capacity)
    const fan=i=>{const s=Math.floor(i/a.n);return seat.getX(s)*(1+seat.getZ(s))}
    for(let j=0;j<shape.indices.length;j+=3){
      const ids=shape.indices.slice(j,j+3).map(i=>shape.vertices[i])
      assert.equal(new Set(ids).size,3)
      assert.equal(new Set(ids.map(fan)).size,1)
    }
    const tips=shape.vertices.filter(i=>i%a.n===2)
    assert.equal(new Set(tips.map(fan)).size,6)
    assert.deepEqual(feathers(a,capacity),shape)
  }
})

test('A malformed panel or a missing shader leaves the formation to ordinary reduction',()=>{
  const u={uPose:{},uFrame:{},uSkin:{},uWeb:{}}
  const a=chart(10,23,29)
  a.material={uniforms:u,vertexShader:'poseAt(int row) vec3 p=board'}
  a.indices=[0,0,1]
  assert.deepEqual(flightRows([a,{}],assert.fail,assert.fail),[a,{}])
})
