import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {PerspectiveCamera,Vector3} from 'three'
import {effects,byId} from '../src/catalog/collection.js'
import {createVFX} from '../src/engine/engine.js'
import {hitSurface} from '../src/engine/picking.js'
import {flatTarget} from '../src/effects/ballistics/pick.js'
import {surfacePoint} from '../src/effects/ballistics/plan.js'

test('angled camera picks the original shield cell at four detail levels',()=>{
  const camera=new PerspectiveCamera(38,1.42,.1,95)
  camera.position.set(-2.2,5.1,13);camera.lookAt(0,2.7,0);camera.updateMatrixWorld()
  for(const id of [4503,4549,4550,4551,4552,4553]){
    const s={...effects[id-1],style:'cinematic',height:.47,scale:.82,density:1,rate:1,turbulence:1,seed:id}
    const fx=createVFX(s)
    for(const level of [0,1,2,3]){
      fx.setLOD(level);fx.update(.82)
      let mesh
      fx.group.traverse(o=>{if(o.userData.pickShield)mesh=o})
      assert.ok(mesh)
      mesh.updateWorldMatrix(true,false)
      const pos=mesh.geometry.attributes.position
      const p=new Vector3().fromBufferAttribute(pos,Math.floor(pos.count*.52))
      const [x,y,z]=s.kind==='volley'?surfacePoint(.48,-.9,s.target):p.toArray()
      const projected=mesh.localToWorld(new Vector3(x,y,z)).project(camera)
      const uv=hitSurface(fx.group,camera,s,(1+projected.x)*.5,(1-projected.y)*.5)
      const expected=s.kind==='volley'?[.24,-.45]:[x*.5,(y-2.73)*.5]
      assert.ok(uv&&Math.hypot(uv[0]-expected[0],uv[1]-expected[1])<.005)
      if(s.kind==='volley'){
        const [u,v]=flatTarget(s,x,y)
        assert.ok(Math.hypot(u-.24,v+.45)<.0001)
      }
      assert.equal(hitSurface(fx.group,camera,s,0,0),undefined)
    }
    fx.dispose()
  }
})

test('front and rear clicks on the same sphere light their own layer of glass',()=>{
  const base={...byId.get(4505),style:'cinematic',height:0,scale:1,density:1,rate:1,turbulence:1,seed:4505,shieldMode:'impact'}
  const sphere=createVFX(base)
  try{
    for(const direction of [1,-1]){
      const camera=new PerspectiveCamera(38,1.42,.1,95)
      camera.position.set(0,2.84,13*direction);camera.lookAt(0,2.84,0);camera.updateMatrixWorld()
      const [x,y,z]=hitSurface(sphere.group,camera,base,.5,.5)
      assert.ok(z*direction>2.7,'wrong side of spherical shell')
      const attack=createVFX({...base,impactX:x,impactY:y,impactZ:z})
      try{
        const site=(attack.group.getObjectByName('Rigid contact surface') as RenderNode).material.uniforms.site.value
        assert.ok(site.distanceTo(new Vector3(x*2,y*2+2.73,z))<.002)
        attack.update(attack.duration*.31,[2,0])
        assert.ok(attack.group.getObjectByName('Converging lance').visible)
        assert.equal(attack.group.getObjectByName('Compression shell').visible,false)
        attack.update(attack.duration*.42,[2,0])
        assert.ok(attack.group.getObjectByName('Compression shell').visible)
        attack.update(attack.duration*.31,[2,0])
        assert.equal(attack.group.getObjectByName('Compression shell').visible,false)
      }finally{attack.dispose()}
    }
  }finally{sphere.dispose()}
})

test('bastion and siege secondary batches honor spall amount and wave radius',()=>{
  for(const id of [4503,4662]){
    const s={...effects[id-1],style:'cinematic',height:0,scale:1,density:1,rate:1,turbulence:1,seed:id,shieldMode:'impact'}
    const count=f=>{
      const fx=createVFX({...s,spall:f,shockRadius:1.55})
      try{
        const mesh:RenderNode=fx.group.getObjectByName('Refractive spall')
        const shell:RenderNode=fx.group.getObjectByName('Compression shell')
        assert.equal(shell.material.uniforms.reach.value,1.55)
        return mesh?.geometry.instanceCount??0
      }finally{fx.dispose()}
    }
    assert.equal(count(0),0)
    assert.ok(count(1.7)>count(.4))
  }
})
