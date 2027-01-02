import test from 'node:test'
import assert from 'node:assert/strict'
import {fitted,tile} from '../src/export/ports/roblox/framing.js'
import {sharpenTile} from '../src/export/ports/roblox/matte.js'

// An invisible bright colour must not tint the outside of an opaque leaf.
test('a transparent texel cannot introduce a coloured halo on a silhouette',()=>{
  const side=13,pixels=new Uint8Array(side*side*4)
  for(let i=0;i<side**2;i++)pixels.set(i%side<6?[255,0,255,0]:[18,127,64,200],i*4)
  sharpenTile(pixels,side)
  for(let i=0;i<side**2;i++){
    const [r,g,b,a]=pixels.subarray(i*4,i*4+4)
    if(i%side<6)assert.equal(a,0)
    else assert.deepEqual([r,g,b],[18,127,64])
  }
})

test('sharpening compensates for linear filtering and leaves flat interiors alone',()=>{
  const side=16,base=new Uint8Array(4*side**2)
  for(let i=0;i<side**2;i++){
    const level=i%side<8?90:180
    base.set([level,level,level,255],i*4)
  }
  const crisp=sharpenTile(base.slice(),side)
  const at=x=>(x+8*side)*4
  const difference=data=>(data[at(8)]-data[at(7)])*.5
  assert.ok(difference(crisp)>difference(base))
  for(let i=0;i<base.length;i+=4){
    assert.equal(crisp[i+3],255)
    assert.equal(crisp[i],crisp[i+1])
    assert.equal(crisp[i],crisp[i+2])
    if(i/4%side<7||i/4%side>8)assert.equal(base[i],crisp[i])
    assert.ok(Math.abs(base[i]-crisp[i])<=24)
  }
})

test('glances have a fixed memory ceiling, even for long takes',async()=>{
  for(const side of [124,252,508]){
    const times=Array.from({length:1344},(_,i)=>i/8)
    const calls=[]
    const result=await fitted(async(at,{width,height,window},each)=>{
      calls.push({width,height,count:at.length})
      assert.equal(at[0],0)
      assert.equal(at.at(-1),times.at(-1))
      const data=new Uint8Array(width*height*4)
      data.set([190,128,20,255],4*(Math.floor(height/2)*width+Math.floor(width/2)))
      if(width!==height){
        for(const _ of at)assert.equal(each({data}),undefined)
        return {list:[]}
      }
      assert.equal(window.size,.4)
      return {list:[each({data})],view:{height:4,origin:[.35,.9]}}
    },times,side)
    assert.equal(calls.length,2)
    assert.ok(calls[0].count<=96)
    assert.equal(calls[1].count,1344)
    assert.ok(calls[1].width>=2*side&&calls[1].width<=1024)
    assert.equal(result.list[0].data.length,side*side*4)
    assert.equal(result.frame.width,4)
    assert.ok(Math.abs(result.frame.across-.6)<1e-5)
    assert.ok(Math.abs(result.frame.up-1.6)<1e-5)
  }
})

test('an invalid capture fails before allocating a large output or starting the renderer',async()=>{
  const never=()=>assert.fail('renderer ran')
  await assert.rejects(fitted(never,[],252),/capture/)
  for(const size of [0,513,-4,NaN]){
    await assert.rejects(fitted(never,[0,1],size),/capture/)
    assert.throws(()=>tile({data:new Uint8Array()},size),/dimensions/)
  }
  assert.throws(()=>tile({data:new Uint8Array(4)},252),/dimensions/)
})
