import test from 'node:test'
import assert from 'node:assert/strict'
import {growthGeometry} from '../src/effects/classic/growthGeometry.js'
import {lcg} from '../src/core/rng.js'

const context=({cinematic=false,detail=true,sparseLeaves=false}={})=>({
  tau:2*Math.PI,cinematic,detail,recipe:{sparseLeaves},rnd:lcg(2701),
  hash:k=>Math.abs(Math.sin(k*133.2))%1
})

test('growth rings close on their own stem and each leaf owns its samples',()=>{
  const count=3,sides=10
  for(const [shape,settings,steps,leaves] of [
    [{prison:true},{},8,0],[{spire:true},{},8,0],[{wall:true},{},8,0],
    [{wall:true,energy:true},{},24,0],[{molten:true},{},24,0],
    [{vines:true,roots:true},{},24,12],[{vines:true},{cinematic:true,sparseLeaves:true},39,10],
    [{vines:true},{cinematic:true},39,29],[{blossom:true},{detail:false},16,0],[{blossom:true},{},31,0]
  ] as const){
    const geometry=growthGeometry(context(settings),{...shape,count,sides})
    const {position,uv,normal}=geometry.attributes,index=geometry.index.array
    const rings=sides*(steps+1),stride=rings+leaves*(settings.cinematic?33:4)
    const perStem=3*(steps*sides*2+leaves*(settings.cinematic?40:2))
    assert.equal(index.length,perStem*count)
    for(const attr of [position,normal,uv]){
      assert.equal(attr.count,count*stride)
      assert.ok(attr.array.every(Number.isFinite))
    }
    for(let i=0;i<count;i++){
      const base=stride*i,row=perStem*i
      const used=index.subarray(row,row+perStem)
      assert.ok(used.every(j=>j>=base&&j<base+stride))
      assert.equal(new Set(used).size,stride)
      const seam=(sides-1)*6
      assert.deepEqual([...used.subarray(seam,seam+6)],
        [sides-1,sides*2-1,sides,sides,0,sides-1].map(n=>n+base))
      if(leaves===12){
        const points=new Set()
        for(let j=base+rings;j<base+rings+4;j++)points.add(position.array.slice(j*3,j*3+3).join())
        assert.equal(points.size,4)
      }else if(leaves){
        const k=base+rings
        assert.notEqual(position.getY(k),position.getY(k+33))
        assert.deepEqual([...used.subarray(steps*sides*6,steps*sides*6+12)],
          [0,3,1,1,3,4,1,4,2,2,4,5].map(n=>n+k))
      }
    }
    geometry.dispose()
  }
})

test('growth selects 32-bit indices before the 16-bit restart value is needed',()=>{
  for(const count of [127,128]){
    const geometry=growthGeometry(context(),{blossom:true,count,sides:16})
    const {array}=geometry.index
    assert.equal(array.BYTES_PER_ELEMENT,count===127?2:4)
    let largest=0
    for(const i of array)largest=Math.max(largest,i)
    assert.equal(largest,count*512-1)
    geometry.dispose()
  }
})
