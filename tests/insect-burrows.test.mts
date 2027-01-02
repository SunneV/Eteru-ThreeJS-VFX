import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {play} from '../src/core/choreography/stage.js'
import {varyStage} from '../src/core/choreography/variation.js'
import {disposeTree} from '../src/core/dispose.js'
import {stages} from '../src/packs/insects/burrows/stages.js'
import {scores} from '../src/packs/insects/burrows/scores.js'
import {pages,tracks} from '../scripts/insect-review/burrows.js'

test('burrow studies have distinct entry points and ordered close-ups inside the take',()=>{
  assert.deepEqual(scores.map(r=>r.id),[5211,5214,5215,5217])
  for(const {form,duration} of scores){
    const {title,latin,focus,moments,motions,phases}=pages[form]
    assert.ok(title&&latin&&focus.label&&focus.at>0&&focus.at<duration)
    for(const [items,count] of [[moments,6],[motions,4]]){
      assert.equal(items.length,count)
      assert.equal(new Set(items.map(([label])=>label)).size,count)
      assert.equal(new Set(items.map(([,at])=>at)).size,count)
      assert.ok(items.every(([label,at])=>label&&at>=0&&at<duration))
    }
    for(const keys of [phases,tracks[form]]){
      assert.equal(keys[0][0],0)
      for(let i=1;i<keys.length;i++)assert.ok(keys[i][0]>keys[i-1][0]&&keys[i][0]<=duration)
    }
    assert.equal(tracks[form].at(-1)[0],duration)
    assert.ok(tracks[form].every(k=>k.length===5&&k.every(Number.isFinite)&&k[1]>0))
  }
})

function inspect(meshes){
  const cells=new Set<import('three').IUniform<unknown>>()
  let vertices=0
  for(const {name,geometry,material} of meshes){
    vertices+=geometry.attributes.position.count*geometry.instanceCount
    for(const [attribute,a] of Object.entries<import('three').BufferAttribute>(geometry.attributes)){
      assert.ok(a.array.every(Number.isFinite),name+' / '+attribute)
    }
    for(const source of [material.vertexShader,material.fragmentShader]){
      for(const [,declarations] of source.matchAll(/uniform\s+\w+\s+([^;]+);/g)){
        for(const entry of declarations.split(',')){
          const key=entry.split('[')[0].trim(),cell=material.uniforms[key]
          assert.ok(cell?.value!==undefined,name+' / '+key)
          cells.add(cell)
        }
      }
    }
  }
  assert.ok(meshes.length>0&&meshes.length<=12)
  assert.ok(vertices>0&&vertices<150000)
  return {vertices,cells}
}

function build(record,seed,hitPower,lod){
  const group=new Group(),art=stages[record.form],recipe={...record,seed,hitPower,lod,density:1}
  const tick=play(group,recipe,record,s=>art.default(varyStage(s,art.plan(seed))))
  try{
    const {vertices,cells}=inspect(group.children)
    const snapshot=t=>{
      tick(t)
      return JSON.stringify([group.userData,...Array.from(cells,u=>u.value)],(name,v)=>{
        if(typeof v==='number')assert.ok(Number.isFinite(v),record.form+' / '+name+' / '+t)
        return v
      })
    }
    const at=record.hit+.164,pose=snapshot(at)
    snapshot(record.duration-.12)
    snapshot(0)
    assert.ok(pose===snapshot(at),record.form+' changed after a seek')
    return {vertices,pose}
  }finally{
    tick.dispose()
    disposeTree(group)
  }
}

for(const record of scores)test(record.form+' keeps both geometry and shader inputs finite across LODs',()=>{
  for(const [seed,power] of [[0,.4],[record.id,1],[4294967295,1.6]]){
    const near=build(record,seed,power,0),mid=build(record,seed,power,1),far=build(record,seed,power,2)
    assert.ok(near.vertices>mid.vertices&&mid.vertices>far.vertices)
    assert.ok(far.vertices<near.vertices*.4)
    assert.ok(near.pose===mid.pose&&near.pose===far.pose,'level of detail changed the pose')
  }
})
