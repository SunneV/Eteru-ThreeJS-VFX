import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {stations} from '../src/starfield/sockets.js'

test('opposing hull hinges stay inside the shield and rewind with the replay clock',t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  const p=new T.Vector3(),original=new T.Vector3()
  for(const key of ['rivet','heron','anvil','solstice'])for(const compact of [false,true]){
    const ship=buildShip(root,key,compact)
    const limit=new T.Vector3(...classes[key].radii)
    const shader={...T.ShaderLib.standard,uniforms:{} as Record<string,import('three').IUniform>}
    ship.armor.material.onBeforeCompile(shader)
    const {position,joint}=ship.armor.geometry.attributes
    const matrices=shader.uniforms.joints.value
    const moving=Array.from<number>(joint.array.keys()).filter(i=>joint.getX(i)!==0)
    assert.ok(moving.length,key)
    ship.power(0,0)
    const start=matrices.map(matrix=>matrix.clone())
    let travelled=0
    for(let k=1;k<=36;k++){
      ship.power(k*.417,.8)
      for(const i of moving){
        const index=joint.getX(i)
        p.fromBufferAttribute(position,i).applyMatrix4(matrices[index])
        travelled=Math.max(travelled,p.distanceToSquared(original.fromBufferAttribute(position,i).applyMatrix4(start[index])))
        assert.ok(p.divide(limit).lengthSq()<1,key+' at step '+k)
      }
    }
    assert.ok(travelled>.01,key)
    ship.power(0,0)
    assert.deepEqual(matrices,start,key)
  }
})

test('the rotating Splinter collimator keeps its emitter seated for a full turn',t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  const [{mounts:[{pivot,size}]}]=stations('splinter')
  const point=new T.Vector3(),v=new T.Vector3(),triangle=new T.Triangle()
  for(const compact of [false,true]){
    const ship=buildShip(root,'splinter',compact)
    const {position,slack,motion}=ship.armor.geometry.attributes
    for(let k=0;k<32;k++){
      const angle=k*Math.PI/16
      let nearest=Infinity
      for(let i=0;i<position.count;i+=3){
        if(!slack.getX(i))continue
        point.copy(pivot).applyAxisAngle(v.fromBufferAttribute(motion,i),-angle)
        triangle.a.fromBufferAttribute(position,i)
        triangle.b.fromBufferAttribute(position,i+1)
        triangle.c.fromBufferAttribute(position,i+2)
        nearest=Math.min(nearest,triangle.closestPointToPoint(point,v).distanceTo(point))
      }
      assert.ok(nearest<.43*size,'collimator step '+k)
    }
  }
})
