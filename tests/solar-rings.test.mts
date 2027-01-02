import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {classes} from '../src/combat/space/classes.js'
import {machine} from '../src/combat/space/drydock.js'
import {hoop} from '../src/combat/space/fleets/forms.js'
import {turbineRings} from '../src/combat/space/rotors.js'

test('partial hoops stay finite even when the last sine is slightly below zero',()=>{
  const dock=machine()
  for(const steps of [3,7,13,26,52]){
    hoop(dock,'#997143',{x:-2,r:4,long:.25,deep:.1,from:-.19,to:.19,steps})
  }
  const geo=dock.shape()
  for(const {array} of Object.values(geo.attributes))assert.ok(array.every(Number.isFinite))
  geo.dispose()
})

function solarDrive(compact){
  const scene=new T.Scene(),group=new T.Group()
  const actor={group,unit:{key:'aureole',id:1}}
  const update=turbineRings(scene,[actor],{config:{compact,seed:313},rate:1})
  const mesh=scene.children.find((o:RenderNode)=>o.isInstancedMesh)
  return {scene,update,mesh,group}
}

test('Aureole races turn in opposite directions, hide and rewind with their ship',()=>{
  const {scene,update,mesh,group}=solarDrive(false)
  const pose=()=>{
    const result=[]
    for(let i=0;i<mesh.count;i++){
      const m=new T.Matrix4()
      ;(mesh as RenderNode).getMatrixAt(i,m)
      result.push(m)
    }
    return result
  }
  update(.2)
  const start=pose()
  update(.8)
  const deltas=pose().map((m,i)=>start[i].clone().invert().multiply(m).elements[6])
  assert.ok(deltas.some(d=>d<-.05)&&deltas.some(d=>d>.05))
  assert.ok(deltas.every(d=>Math.abs(d)<.12))
  group.visible=false
  update(6)
  assert.ok(!mesh.visible&&mesh.count===0)
  group.visible=true
  update(.2)
  assert.ok(mesh.visible)
  assert.deepEqual(pose(),start)
  disposeTree(scene)
})

test('the moving crowns and their teeth clear the shield at both detail levels',()=>{
  for(const compact of [false,true]){
    const {scene,update,mesh}=solarDrive(compact)
    const matrix=new T.Matrix4(),p=new T.Vector3(),limit=new T.Vector3(...classes.aureole.radii)
    const {position}=(mesh as RenderNode).geometry.attributes
    for(let frame=0;frame<16;frame++){
      update(.26*frame)
      for(let i=0;i<mesh.count;i++){
        ;(mesh as RenderNode).getMatrixAt(i,matrix)
        for(let j=0;j<position.count;j++){
          p.fromBufferAttribute(position,j).applyMatrix4(matrix).divide(limit)
          assert.ok(p.lengthSq()<1)
        }
      }
    }
    disposeTree(scene)
  }
})
