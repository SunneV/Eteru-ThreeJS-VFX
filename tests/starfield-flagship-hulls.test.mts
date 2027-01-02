import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {buildShip} from '../src/combat/space/ships.js'
import {turbineRings} from '../src/combat/space/rotors.js'
import {disposeTree} from '../src/core/dispose.js'
import {yard} from '../src/starfield/catalog.js'
import {reactor} from '../src/starfield/sockets.js'
import {pilotRig} from '../src/starfield/thrusters.js'

test('both shipyard detail levels leave each drive throat open through the full stern',()=>{
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(-1,0,0))
  const size=new T.Vector3()
  for(const {key} of yard)for(const compact of [false,true]){
    const root=new T.Group()
    try{
      const ship=buildShip(root,key,compact,pilotRig(key))
      root.updateMatrixWorld()
      const {geometry}=ship.armor
      geometry.computeBoundingBox()
      geometry.boundingBox.getSize(size)
      // The bomber retains its full flying wing. All other hulls occupy
      // at least four fifths of the fore-aft extent of their shields.
      assert.ok(size.x>=classes[key].radii[0]*(key==='manta'?1.45:1.6),key)
      for(const [x,y,z,r] of ship.jets){
        for(const [a,b] of [[0,0],[.5,0],[0,.5],[-.5,0],[0,-.5]]){
          ray.ray.origin.set(x-.023,y+r*a,z+r*b)
          assert.equal(ray.intersectObject(ship.armor).length,0,key+' exhaust '+[x,y,z])
        }
      }
    }finally{disposeTree(root)}
  }
})

test('the titan carries two opposed pairs of turning rings on the physical reactor axis',()=>{
  for(const compact of [false,true]){
    const root=new T.Group()
    try{
      const model=buildShip(root,'meridian',compact)
      const update=turbineRings(root,[{...model,unit:{key:'meridian',id:0}}],{config:{compact,seed:79},rate:1})
      const mesh:RenderNode=root.getObjectByName('Differential drive rings')
      const axis=new T.Vector3(),center=new T.Vector3(),matrix=new T.Matrix4()
      const anchor=reactor('meridian')
      const snapshots=[]
      for(const t of [0,.45]){
        update(t)
        assert.equal(mesh.count,4)
        const angles=[],rows=[]
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix)
          axis.set(0,0,1).transformDirection(matrix)
          center.setFromMatrixPosition(matrix)
          assert.ok(Math.abs(center.x-anchor.x)<1e-5&&Math.abs(center.z-anchor.z)<1e-5)
          assert.ok(axis.y*Math.sign(center.y)>.999)
          angles.push(Math.atan2(matrix.elements[2],matrix.elements[0]))
          rows.push(Math.sign(center.y))
        }
        assert.deepEqual(rows.sort(),[-1,-1,1,1])
        snapshots.push(angles)
      }
      const deltas=snapshots[1].map((a,i)=>Math.sin(a-snapshots[0][i]))
      assert.ok(deltas[0]*deltas[1]<0&&deltas[2]*deltas[3]<0)
    }finally{disposeTree(root)}
  }
})

test('the titan escort lanes pass through the forward hangars without crossing the prow',()=>{
  for(const compact of [false,true]){
    const root=new T.Group()
    try{
      const ship=buildShip(root,'meridian',compact,pilotRig('meridian'))
      root.updateMatrixWorld()
      for(const s of [-1,1]){
        const direction=new T.Vector3(3.13,.31,.5*s).normalize()
        for(const dy of [-.16,0,.16])for(const dz of [-.23,0,.23]){
          const start=new T.Vector3(2.94,-.08+dy,1.23*s+dz)
          assert.equal(new T.Raycaster(start,direction).intersectObject(ship.group,true).length,0)
        }
      }
    }finally{disposeTree(root)}
  }
})
