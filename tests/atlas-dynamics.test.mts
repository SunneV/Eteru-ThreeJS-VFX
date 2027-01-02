import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Matrix4,Vector3} from 'three'
import {brush} from '../src/packs/atlas/brush.js'
import {dynamics} from '../src/packs/atlas/dynamics.js'

const colors=['#101020','#537fed','#fffadd']
const position=m=>new Vector3().setFromMatrixPosition(m)
const endpoint=(m,side)=>new Vector3(0,side*.5/.51,0).applyMatrix4(m)
const close=(p,q,epsilon=1e-5)=>assert.ok(p.distanceTo(q)<epsilon,p.toArray()+' != '+q.toArray())

function fixture(){
  const group=new Group(),paint=brush(group,{colors})
  const batches=group.children.map(mesh=>({mesh}))
  function draw(apply,t=.6,x=0,z=0){
    paint.begin(t,0,0)
    paint.line(-.5,.1,-.7,1,1.5,.1,.036,2)
    paint.line(1,1.5,.1,1.8,1.4,-1,.014,2)
    paint.ring(0,1.25,0,1.6,.02,1,.43,.12,.17)
    paint.gem(1,1.5,.1,.1,.25,.13,1)
    paint.gem(0,.01,0,.1,.1,.1,1)
    for(let i=0;i<4;i++)paint.fog(1,1.5,.1,.3,.2,.4,1,1,i)
    paint.end()
    apply(batches,t,x,z)
  }
  function read(name,i=0){
    const m=new Matrix4()
    ;(group.getObjectByName(name) as RenderNode).getMatrixAt(i,m)
    return m
  }
  return {draw,read,batches}
}

test('no forces leave the original combat matrices intact, including stroke padding',()=>{
  const {draw,batches}=fixture()
  const snapshot=()=>batches.map(({mesh})=>(mesh as RenderNode).instanceMatrix.array.slice(0,16*mesh.count))
  draw(()=>{})
  const original=snapshot()
  draw(dynamics({}))
  assert.deepEqual(snapshot(),original)
  draw(dynamics({atlasX:3,atlasY:.3,atlasZ:-1,atlasForce:0,atlasGravity:0,atlasMorph:1}))
  assert.deepEqual(snapshot(),original)
})

test('wind advects all media, moves mist farther than solids and keeps joints closed',()=>{
  const {draw,read}=fixture()
  draw(dynamics({}),.75,2.4,-1)
  const rock=position(read('crystal')),mist=position(read('Medium',1))
  assert.ok(1<rock.x&&rock.x<mist.x&&mist.x<1.15)
  assert.ok(mist.z<rock.z&&rock.z<.1)
  for(let i=0;i<4;i++)assert.ok(position(read('Medium',i)).x>1)
  close(rock,endpoint(read('Filaments'),1))
  close(rock,endpoint(read('Filaments',1),-1))
})

test('gravity accelerates downwards, reverses and compresses near the floor',()=>{
  const {draw,read}=fixture()
  const gravity=dynamics({atlasGravity:1})
  draw(gravity,.25)
  const early=position(read('crystal')).y
  draw(gravity,.5)
  const late=position(read('crystal')).y
  assert.ok(early<1.5&&1.5-late>2*(1.5-early))
  assert.ok(position(read('crystal',1)).y>0)
  draw(dynamics({atlasGravity:-1}),.5)
  assert.ok(position(read('crystal')).y>1.5)
})

test('signed field pushes away or attracts towards the specified point with distance falloff',()=>{
  const {draw,read}=fixture()
  const at={atlasX:1,atlasY:1.5,atlasZ:1.1}
  draw(dynamics({...at,atlasForce:2}))
  const near=position(read('crystal')).z
  assert.ok(near<.1)
  draw(dynamics({...at,atlasForce:2,atlasZ:4}))
  const far=position(read('crystal')).z
  assert.ok(near<far&&far<.1)
  draw(dynamics({...at,atlasForce:-2}))
  const pulled=position(read('crystal')).z
  assert.ok(.1<pulled&&pulled<at.atlasZ)
})

test('morph deforms the medium basis, retaining finite local volume and continuous tilted rings',()=>{
  const {draw,read,batches}=fixture()
  draw(dynamics({atlasMorph:0}))
  const low=read('Medium')
  draw(dynamics({atlasMorph:2}))
  const high=read('Medium')
  assert.ok(position(low).y<position(high).y)
  assert.ok(low.elements[5]<high.elements[5])
  assert.notEqual(low.elements[2],high.elements[2])
  for(const sign of [-1,1]){
    const apply=dynamics({atlasForce:2*sign,atlasGravity:2*sign,atlasMorph:1-sign,turbulence:2})
    draw(apply,.72,-12,18)
    const ref=read('Medium')
    draw(apply,.13,0,1)
    draw(apply,.72,-12,18)
    assert.deepEqual(read('Medium'),ref)
    for(const {mesh} of batches){
      for(let i=0;i<mesh.count;i++){
        const m=read(mesh.name,i)
        assert.ok(m.elements.every(Number.isFinite)&&m.determinant()>0)
        if(mesh.name!=='Filaments'||i<2)continue
        const next=i+1===mesh.count?2:i+1
        close(endpoint(m,1),endpoint(read('Filaments',next),-1))
      }
    }
  }
})
