import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {rockField} from '../src/starfield/rockField.js'
import {stoneCut} from '../src/starfield/rockSdf.js'

function setup(t,level='high'){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const field=rockField(scene,{level,density:level==='eco'?.39:1})
  const root=scene.getObjectByName('Navigable asteroid belt')
  const [stones,chips]=root.children
  const baseRock={id:0,x:0,y:0,z:0,vx:0,vz:0,radius:3,spin:.2,phase:2.1,hp:3}
  const rock:typeof baseRock & {cuts?:Record<string,number>[]}=baseRock
  const battle={time:1,rocks:[rock],seed:931}
  const baseEvent={type:'rockHit',point:{x:3,y:0,z:0},time:1,rock:0,serial:32}
  const event:typeof baseEvent & {broken?:boolean,leaveAt?:number,exit?:import('three').Vector3Like}=baseEvent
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
  assert.ok((chips as RenderNode).instanceMatrix.array.every(Number.isFinite))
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
    ;(chips as RenderNode).getMatrixAt(i,m)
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
    const first=(chips as RenderNode).instanceMatrix.array.slice()
    if(mode==='high')high=(stones as RenderNode).geometry.index.count
    else assert.ok((stones as RenderNode).geometry.index.count<high)
    assert.equal(stones.visible,false)
    field.draw({...battle},[event],camera)
    assert.deepEqual((chips as RenderNode).instanceMatrix.array,first)
    field.draw(battle,Array(12).fill(event),camera)
    assert.ok(chips.count<=128)
    assert.ok((chips as RenderNode).instanceMatrix.array.every(Number.isFinite))
  }
})

test('opening a crater replaces only its body and frees each superseded GPU mesh',t=>{
  const {root,stones,field,battle,rock,camera}=setup(t)
  battle.rocks.push({...rock,id:1,x:12})
  const point={x:3,y:0,z:0},direction={x:-1,y:0,z:0}
  rock.cuts=[stoneCut(rock,1,point,direction,1,.65)]
  field.draw(battle,[],camera)
  assert.equal(stones.count,1)
  const body:RenderNode=root.children[2],first=body.geometry
  assert.equal(body.material,(stones as RenderNode).material)
  const released=[]
  first.addEventListener('dispose',()=>released.push('crater'))
  body.addEventListener('dispose',()=>released.push('instance'))
  root.updateMatrixWorld(true)
  const ray=new T.Raycaster(new T.Vector3(6,0,0),new T.Vector3(-1,0,0))
  const floor=ray.intersectObject(body)[0].point
  assert.ok(Math.abs(floor.x-2)<.18,'the crater retains a solid floor')
  const before=body.matrix.clone()
  battle.time+=.1
  field.draw(battle,[],camera)
  assert.equal(body.geometry,first)
  assert.ok(!body.matrix.equals(before))
  rock.cuts.push(stoneCut(rock,battle.time,point,direction,6,.47,true))
  field.draw(battle,[],camera)
  root.updateMatrixWorld(true)
  assert.equal(ray.intersectObject(body).length,0,'the second shot passes through')
  assert.deepEqual(released,['crater'])
  body.geometry.addEventListener('dispose',()=>released.push('bore'))
  rock.hp=0
  field.draw(battle,[],camera)
  assert.equal(root.children.length,2)
  assert.deepEqual(released,['crater','bore','instance'])
  battle.rocks[1].cuts=rock.cuts
  field.draw(battle,[],camera)
  assert.equal(root.children.length,3)
  field.draw(null,[],camera)
  assert.equal(root.children.length,2)
})

test('the exit cone waits for the projectile and follows its oblique heading',t=>{
  const {field,battle,rock,event,camera,chips}=setup(t,'eco')
  const d=new T.Vector3(-.84,.32,.45).normalize()
  Object.assign(event,{normal:new T.Vector3(1,0,0),direction:d,exit:d.clone().multiplyScalar(3),
    through:true,leaveAt:event.time+.08})
  const m=new T.Matrix4(),p=new T.Vector3()
  field.draw(battle,[event],camera)
  const entryCount=chips.count
  assert.ok(entryCount>0)
  battle.time=event.leaveAt-.001
  field.draw(battle,[],camera)
  assert.equal(chips.count,entryCount)
  battle.time=event.leaveAt+.12
  field.draw(battle,[],camera)
  assert.ok(chips.count>entryCount)
  for(let i=0;i<chips.count;i++){
    ;(chips as RenderNode).getMatrixAt(i,m)
    p.setFromMatrixPosition(m)
    if(i<entryCount)assert.ok(p.x>event.point.x)
    else assert.ok(p.sub(event.exit).normalize().dot(d)>.88)
  }
  assert.equal(rock.hp,3)
})

test('a hull scrape throws finite fragments without mutating the collision or its cut',t=>{
  const {field,battle,rock,camera,chips}=setup(t)
  const point={x:3,z:0},normal={x:1,z:0}
  const impact={type:'collision',point,normal,time:1,rock:0,serial:32,magnitude:.36}
  rock.cuts=[stoneCut(rock,1,point,{x:-1,z:0},.26,.34)]
  const original=structuredClone([impact,rock])
  field.draw(battle,[impact],camera)
  assert.ok(chips.count&&(chips as RenderNode).instanceMatrix.array.every(Number.isFinite))
  assert.deepEqual([impact,rock],original)
})
