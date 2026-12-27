import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {rockField} from '../src/starfield/rockField.js'

function setup(t,level='high'){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const field=rockField(scene,{level,density:level==='eco'?.39:1})
  const root=scene.getObjectByName('Navigable asteroid belt')
  const [stones,chips]=root.children
  const rock={id:0,x:0,y:0,z:0,vx:0,vz:0,radius:3,spin:.2,phase:2.1,hp:3}
  const battle={time:1,rocks:[rock],seed:931}
  const event={type:'rockHit',point:{x:3,y:0,z:0},time:1,rock:0,serial:32}
  camera.position.set(1,1,25)
  camera.updateMatrixWorld()
  t.after(()=>field.dispose())
  return {root,stones,chips,field,battle,rock,event,camera}
}

test('unoccupied debris slots never draw or upload non-finite transforms',t=>{
  const {field,root,battle,camera,stones,chips,event}=setup(t)
  field.draw(battle,[],camera)
  assert.equal(root.children.length,2)
  assert.equal(stones.count,1)
  assert.equal(chips.count,0)
  assert.equal(chips.visible,false)
  field.draw(battle,[event],camera)
  assert.ok(chips.visible&&chips.count>0)
  assert.ok(chips.instanceMatrix.array.every(Number.isFinite))
  field.draw({...battle},[],camera)
  assert.equal(chips.count,0)
  assert.equal(chips.visible,false)
  field.draw(null,[],camera)
  assert.equal(root.visible,false)
})

test('a glancing impact ejects chips out of the contacted face without changing the asteroid',t=>{
  const {field,battle,camera,chips,event,rock}=setup(t)
  const before=structuredClone(rock)
  field.draw(battle,[event],camera)
  battle.time+=.1
  field.draw(battle,[],camera)
  const m=new T.Matrix4()
  assert.ok(chips.count>1)
  for(let i=0;i<chips.count;i++){
    chips.getMatrixAt(i,m)
    assert.ok(m.elements[12]>event.point.x)
  }
  assert.deepEqual(rock,before)
  battle.time+=5
  field.draw(battle,[],camera)
  assert.equal(chips.count,0)
})

test('fractures have bounded pools, lower Eco geometry and a repeatable silhouette',t=>{
  let high
  for(const mode of ['high','eco']){
    const {field,battle,camera,stones,chips,event,rock}=setup(t,mode)
    rock.hp=0
    event.broken=true
    field.draw(battle,[event],camera)
    const budget=mode==='eco'?22:36
    assert.ok(chips.count>6&&chips.count<=budget)
    const first=chips.instanceMatrix.array.slice()
    if(mode==='high')high=stones.geometry.index.count
    else assert.ok(stones.geometry.index.count<high)
    assert.equal(stones.visible,false)
    field.draw({...battle},[event],camera)
    assert.deepEqual(chips.instanceMatrix.array,first)
    field.draw(battle,Array(12).fill(event),camera)
    assert.ok(chips.count<=128)
    assert.ok(chips.instanceMatrix.array.every(Number.isFinite))
  }
})
