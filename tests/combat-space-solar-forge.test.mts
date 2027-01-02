import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {classes} from '../src/combat/space/classes.js'
import {buildShip} from '../src/combat/space/ships.js'
import {sunDrive} from '../src/combat/space/fleets/sunDrive.js'

const hulls=['rivet','heron','solstice','anvil','aureole','crucible']

test('both hull grades leave five clear exhaust rays at every Solar and Forge nozzle',t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  const ray=new T.Raycaster()
  ray.ray.direction.set(-1,0,0)
  for(const key of hulls)for(const compact of [false,true]){
    const {armor,jets}=buildShip(root,key,compact)
    armor.updateWorldMatrix(true,false)
    for(const [x,y,z,r] of jets)for(const [u,v] of [[0,0],[.5,0],[0,.5],[-.5,0],[0,-.5]]){
      ray.ray.origin.set(x-.023,y+u*r,z+v*r)
      assert.equal(ray.intersectObject(armor).length,0,key+' at '+[x,y,z])
    }
  }
})

test('travelling lamps follow their rigid carriers within the field and the nozzles stay fixed',t=>{
  const root=new T.Group(),p=new T.Vector3()
  t.after(()=>disposeTree(root))
  for(const key of hulls)for(const compact of [false,true]){
    const ship=buildShip(root,key,compact)
    const shader={...T.ShaderLib.standard,uniforms:{} as Record<string,import('three').IUniform>}
    ship.armor.material.onBeforeCompile(shader)
    const matrices=shader.uniforms.joints.value
    const light=ship.group.children.find(item=>item.geometry.attributes.nozzle)
    const {nozzle,joint}=light.geometry.attributes
    assert.ok(nozzle.array.some((value,i)=>i%4===3&&value<0),key+' powered guides')
    const bounds=new T.Vector3(...classes[key].radii)
    if(joint){
      assert.equal(light.material.uniforms.joints.value,matrices)
      assert.match(light.material.vertexShader,/joints\[int\(joint\)\]/)
      assert.ok(joint.array.some(index=>index!==0))
      for(let i=0;i<nozzle.count;i++)if(nozzle.getW(i)>0)assert.equal(joint.getX(i),0)
    }
    const moving=[]
    for(const mesh of [ship.armor,light]){
      const {joint,position}=mesh.geometry.attributes
      if(!joint)continue
      for(let i=0;i<joint.count;i++)if(joint.getX(i)){
        moving.push({i,position,matrix:matrices[joint.getX(i)]})
      }
    }
    ship.power(.7,.82)
    const reference=matrices.map(m=>m.clone())
    for(let n=0;n<16;n++){
      ship.power(n*.53,.82)
      for(const {i,position,matrix} of moving){
        p.fromBufferAttribute(position,i).applyMatrix4(matrix).divide(bounds)
        assert.ok(p.lengthSq()<1,key)
      }
    }
    assert.ok(matrices.some((m,i)=>!m.equals(reference[i])),key+' movement')
    ship.power(.7,.82)
    assert.deepEqual(matrices,reference,key+' rewind')
  }
})

test('Aureole uses opposite differential speeds in one draw and rewinds the light sequence',t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  for(const compact of [false,true]){
    const actor={group:new T.Group(),unit:{key:'aureole',id:1}}
    const update=sunDrive(root,[actor],{config:{compact,seed:529},rate:1})
    const wheel:RenderNode=root.children.at(-1),matrix=new T.Matrix4()
    const {channel}=wheel.geometry.attributes
    const angle=i=>{
      wheel.getMatrixAt(i,matrix)
      return Math.atan2(matrix.elements[6],matrix.elements[5])
    }
    update(0)
    const a=angle(0),b=angle(4)
    const initial=wheel.instanceMatrix.array.slice(),lamps=channel.array.slice()
    update(.6)
    assert.equal(wheel.count,8)
    const outer=Math.sin(angle(0)-a),inner=Math.sin(angle(4)-b)
    assert.ok(outer>0&&inner<0&&Math.abs(inner)>outer)
    assert.notDeepEqual(channel.array,lamps)
    actor.group.visible=false
    update(.8)
    assert.equal(wheel.count,0)
    actor.group.visible=true
    update(0)
    assert.deepEqual(wheel.instanceMatrix.array,initial)
    assert.deepEqual(channel.array,lamps)
  }
})
