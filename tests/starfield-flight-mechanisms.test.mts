import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {buildShip} from '../src/combat/space/ships.js'
import {classes} from '../src/combat/space/classes.js'
import {scanner} from '../src/combat/space/caldera.js'
import {lightMechanisms} from '../src/combat/space/lightMechanisms.js'
import {midMechanisms} from '../src/combat/space/midMechanisms.js'
import {expansionMounts} from '../src/starfield/expansionMounts.js'

function fixture(t,key,compact,animate){
  const scene=new T.Group()
  t.after(()=>disposeTree(scene))
  const {group,armor}=buildShip(scene,key,compact)
  const unit={key,id:0,velocity:.34,spec:{speed:1}}
  const tick=animate(scene,[{unit,group}],{rate:1,config:{compact,seed:0}})
  const mesh=scene.children.find((c:RenderNode)=>c.isInstancedMesh)
  assert.ok(mesh,key)
  return {armor,group,mesh,tick}
}

function transform(triangle,matrix){
  triangle.a.applyMatrix4(matrix)
  triangle.b.applyMatrix4(matrix)
  triangle.c.applyMatrix4(matrix)
  return triangle
}

for(const compact of [false,true]){
  test('the complete Caldera scanner slews clear of the arch, compact='+compact,t=>{
    const {mesh,tick,armor}=fixture(t,'caldera',compact,midMechanisms)
    const [x,y,r]=scanner,{scale}=classes.caldera
    // Reject distant hull faces once, then test in each shoe's moving frame.
    const center=new T.Vector3(x,y,0).multiplyScalar(scale)
    const swept=new T.Box3().setFromCenterAndSize(center,new T.Vector3().setScalar(3.2*r*scale))
    const local=new T.Matrix4(),probe=new T.Triangle(),faces=[]
    const positions=armor.geometry.attributes.position
    for(let i=0;i<positions.count;i+=3){
      const face=new T.Triangle().setFromAttributeAndIndices(positions,i,i+1,i+2)
      if(swept.intersectsTriangle(face))faces.push(face)
    }
    ;(mesh as RenderNode).geometry.computeBoundingBox()
    assert.ok(faces.length>0)
    for(let frame=0;frame<48;frame++){
      tick(frame*.347)
      for(let piece=0;piece<mesh.count;piece++){
        ;(mesh as RenderNode).getMatrixAt(piece,local)
        local.invert()
        for(const face of faces){
          transform(probe.copy(face),local)
          if((mesh as RenderNode).geometry.boundingBox.intersectsTriangle(probe))assert.fail('scanner touches the hull at frame '+frame)
        }
      }
    }
  })

  test('fighter vanes and bomber flaps clear every new gun saddle, compact='+compact,t=>{
    for(const key of ['shrike','kestrel','manta']){
      const {mesh,tick}=fixture(t,key,compact,lightMechanisms)
      const mounts=expansionMounts(key).flatMap(seat=>seat.mounts)
      const blade=new T.Triangle(),world=new T.Matrix4(),pivot=new T.Vector3(),near=new T.Vector3()
      const vertices=(mesh as RenderNode).geometry.attributes.position
      let clearance=Infinity
      for(let frame=0;frame<64;frame++){
        tick(frame*.09)
        for(let piece=0;piece<mesh.count;piece++){
          ;(mesh as RenderNode).getMatrixAt(piece,world)
          for(let i=0;i<vertices.count;i+=3){
            blade.setFromAttributeAndIndices(vertices,i,i+1,i+2)
            transform(blade,world)
            for(const mount of mounts){
              pivot.copy(mount.pivot)
              blade.closestPointToPoint(pivot,near)
              clearance=Math.min(clearance,pivot.distanceTo(near)/mount.size)
            }
          }
        }
      }
      assert.ok(Number.isFinite(clearance)&&clearance>.5,key+' vane clearance: '+clearance)
    }
  })

  test('each mechanical rig rewinds and skips hidden ships, compact='+compact,t=>{
    for(const key of ['shrike','kestrel','manta','caldera','arbalest','vesper','aerie']){
      const light=['shrike','kestrel','manta'].includes(key)
      const {group,mesh,tick}=fixture(t,key,compact,light?lightMechanisms:midMechanisms)
      tick(.34)
      const start=(mesh as RenderNode).instanceMatrix.array.slice()
      assert.equal(mesh.count,(mesh as RenderNode).instanceMatrix.count,key)
      tick(1.47)
      assert.notDeepEqual((mesh as RenderNode).instanceMatrix.array,start,key)
      group.visible=false
      tick(2)
      assert.equal(mesh.count,0,key)
      group.visible=true
      tick(.34)
      assert.deepEqual((mesh as RenderNode).instanceMatrix.array,start,key)
    }
  })
}
