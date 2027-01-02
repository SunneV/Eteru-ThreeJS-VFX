import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSpaceCombat} from '../src/combat/space/runtime.js'
import {deployments} from '../src/combat/space/plan.js'

const missile={...deployments.duel,weaponId:5039,fieldId:5026,distance:85,force:180,spread:100}
const includes=(mesh,point)=>mesh.intersectsFrustum({intersectsSphere:s=>s.containsPoint(point)})
const offscreen=new T.Vector3(500,500,500)

test('each missile and the live muzzle stay inside their own camera bounds on a reverse seek',()=>{
  const take=createSpaceCombat(missile)
  try{
    const {path,salvo,from}=take.ships.packets[0]
    const body:RenderNode=take.group.getObjectByName('Guided missile')
    const flame=take.group.getObjectByName('Muzzle and payload')
    assert.ok(body.frustumCulled&&flame.frustumCulled)
    const center=new T.Vector3(),edge=new T.Vector3()
    for(const shot of salvo.shots.toReversed()){
      const {index,launch,flight}=shot
      take.update(launch-.1)
      take.group.updateMatrixWorld()
      assert.ok(includes(flame,from))
      for(const f of [.97,.59,.22,.59]){
        take.update(launch+flight*f)
        take.group.updateMatrixWorld()
        const u=.58*f+.42*f**3
        center.lerpVectors(path.releases[index],path.intercepts[index],u)
        edge.copy(center).addScaledVector(body.material.uniforms.up.value,3*Math.sin(Math.PI*u))
        assert.ok(includes(body,edge))
        assert.ok(includes(flame,edge))
        // The first impact starts a conservative full pass during the
        // handoff from the fixed trajectory to the moving shield.
        if(launch+flight*f<salvo.contact-.001)assert.ok(!includes(body,offscreen))
      }
    }
  }finally{take.dispose()}
})

test('the last shield impact survives earlier hits, rotation and a camera change',()=>{
  const take=createSpaceCombat(missile)
  try{
    const {contacts,defender,salvo}=take.ships.packets[0]
    const flash=defender.group.getObjectByName('Contact star')
    const waves=defender.group.getObjectByName('Pressure waves')
    const shot=salvo.shots.at(-1)
    const snapshot=age=>{
      take.update(shot.contact+age)
      take.group.updateMatrixWorld()
      const location=contacts.points[shot.index]
      assert.equal(includes(flash,offscreen),false)
      return [includes(flash,location),includes(waves,location)]
    }
    assert.deepEqual(snapshot(.01),[true,true])
    assert.deepEqual(snapshot(1),[true,false])
    assert.deepEqual(snapshot(1.13),[false,false])
    assert.deepEqual(snapshot(.01),[true,true])
  }finally{take.dispose()}
})

test('wide and close cameras can query the same battle without touching visibility or sorting',()=>{
  const take=createSpaceCombat({...deployments.line,seed:105})
  try{
    const skip=[]
    const frustum=new T.Frustum()
    const camera=new T.PerspectiveCamera(42,16/9,.035,260)
    for(const t of [3.7,4.4,5.1]){
      take.update(t)
      take.group.updateMatrixWorld()
      const ship=take.ships.defender.group
      camera.position.copy(ship.position).add(new T.Vector3(0,7,10))
      camera.lookAt(ship.position)
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      let culled=0
      take.group.traverseVisible((mesh:RenderNode)=>{
        if(!mesh.isMesh||!Object.hasOwn(mesh,'intersectsFrustum'))return
        const sortingBounds=mesh.geometry.boundingSphere
        const seen=mesh.intersectsFrustum(frustum)
        if(!seen)culled++
        mesh.intersectsFrustum(Object.assign(new T.Frustum(),{intersectsSphere:()=>true}))
        assert.equal(mesh.intersectsFrustum(frustum),seen)
        assert.equal(mesh.geometry.boundingSphere,sortingBounds)
        assert.ok(mesh.visible)
      })
      skip.push(culled)
    }
    assert.ok(Math.max(...skip)>15)
  }finally{take.dispose()}
})
