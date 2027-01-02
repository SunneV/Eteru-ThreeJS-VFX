import type {RenderNode} from '../src/core/renderNode.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {jump} from '../src/starfield/jump.js'
import {jumpBeat,jumpDuration} from '../src/starfield/transit.js'

function setup(t){
  const scene=new Scene(),quality={density:1}
  const tunnel=jump(scene,quality)
  t.after(tunnel.dispose)
  const mesh:RenderNode=scene.getObjectByName('Slipstream')
  const actor={x:2,y:-1,z:4,radius:3,heading:Math.PI,axis:new Vector3(3,4,0)}
  const frame=(progress,hold=0)=>tunnel.update((1-progress)*jumpDuration,actor,0,hold)
  type Cell<V>=import('three').IUniform<V>
  const uniforms=mesh.material.uniforms as {
    time:Cell<number>,stream:Cell<number>,drive:Cell<import('three').Vector4>,gate:Cell<import('three').Vector4>
    bow:Cell<Vector3>,eco:Cell<boolean>,sheet:Cell<import('three').DataTexture>,ether:Cell<import('three').Data3DTexture>
  }
  return {actor,frame,quality,tunnel,mesh,...uniforms}
}

test('the jump follows the tilted bow and holds its camera beat through preparation',t=>{
  const {actor,frame,time,stream,drive,gate,bow}=setup(t)
  frame(0,.39)
  const distance=drive.value.w
  frame(0,.62)
  assert.equal(time.value,0)
  assert.ok(stream.value>0&&drive.value.w>distance)
  assert.equal(drive.value.x+drive.value.y+drive.value.z+gate.value.x,0)
  assert.ok(bow.value.distanceTo(new Vector3(.6,.8,0))<1e-8)
  assert.deepEqual(actor.axis.toArray(),[3,4,0])
  frame(jumpBeat.focus)
  assert.ok(drive.value.x>.999&&drive.value.y<.001)
  frame(jumpBeat.impact)
  assert.ok(drive.value.y>.999&&drive.value.x<.001)
})

test('the handover is fully covered even at low frame rates and lanes never reverse',t=>{
  const {frame,mesh,drive,gate}=setup(t)
  for(const fps of [8,30,144]){
    let distance=-1
    for(let i=0;i<fps*jumpDuration*jumpBeat.fade;i++){
      const progress=i/(fps*jumpDuration)
      frame(progress)
      assert.ok(mesh.visible&&drive.value.w>distance)
      distance=drive.value.w
      if(progress>=jumpBeat.crossing&&progress<jumpBeat.open)
        assert.deepEqual(gate.value.toArray(),[1,0,1,1])
    }
  }
  for(const delta of [-.03,0,.03]){
    frame(jumpBeat.crossing+delta)
    assert.deepEqual(gate.value.toArray(),[1,0,1,1])
  }
  frame(jumpBeat.reveal+.001)
  assert.ok(mesh.visible&&gate.value.z===0&&gate.value.w>0)
  assert.equal(mesh.geometry.drawRange.start,6)
  frame(jumpBeat.fade+.001)
  assert.equal(mesh.visible,false)
})

test('eco shares the same corridor, trims whole lanes and releases both textures once',t=>{
  const {frame,mesh,quality,tunnel,ether,sheet,eco}=setup(t)
  frame(.3)
  const geometry=mesh.geometry
  const full=geometry.drawRange.count
  assert.equal(full,geometry.index.count)
  assert.equal(eco.value,false)
  assert.equal(sheet.value.image.data.buffer,ether.value.image.data.buffer)
  quality.density=.39
  frame(.31)
  const count=geometry.drawRange.count
  assert.equal(eco.value,true)
  assert.ok(count>6&&count<full*.65)
  assert.equal((count-6)%18,0)
  assert.equal(mesh.geometry,geometry)
  quality.density=1
  frame(.32)
  assert.equal(eco.value,false)
  assert.equal(geometry.drawRange.count,full)
  const releases=[0,0]
  ether.value.addEventListener('dispose',()=>releases[0]++)
  sheet.value.addEventListener('dispose',()=>releases[1]++)
  tunnel.dispose()
  tunnel.dispose()
  assert.deepEqual(releases,[1,1])
})
