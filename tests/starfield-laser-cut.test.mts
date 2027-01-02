import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {buildShip} from '../src/combat/space/ships.js'
import {collapse,girth} from '../src/combat/space/finale.js'
import {disposeTree} from '../src/core/dispose.js'
import {battleFor} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {formation} from '../src/starfield/formation.js'
import {splitHull} from '../src/starfield/laserCutGeometry.js'
import {laserCut} from '../src/starfield/laserCut.js'

function areas(geometry){
  const p=geometry.attributes.position,parts=geometry.attributes.cutPart?.array
  const indices=parts?geometry.index.array:null
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const areas={1:0,2:0,3:0,4:0,'-1':0,'-2':0,'-3':0,'-4':0}
  for(let i=0;i<(indices?.length??p.count);i+=3){
    const j=indices?.[i]??i,k=indices?.[i+1]??i+1,l=indices?.[i+2]??i+2
    const part=parts?.[j]??1
    if(parts&&(part!==parts[k]||part!==parts[l]))assert.fail('Triangle joins two moving halves')
    a.fromBufferAttribute(p,j)
    b.fromBufferAttribute(p,k).sub(a)
    c.fromBufferAttribute(p,l).sub(a)
    areas[part]+=b.cross(c).length()*.5
  }
  return areas
}

// Pair actual edges on the plane, independently on each half. The source
// includes mirrored two-sided plates, so adjacency is independent of winding.
function assertClosed(data,key){
  const {geometry,normal,offset}=data
  const {position,cutPart}=geometry.attributes,p=new T.Vector3(),rim=new Map()
  for(let i=0;i<position.count;i++){
    const side=cutPart.getX(i)
    if(Math.abs(side)===3)continue
    p.fromBufferAttribute(position,i)
    if(Math.abs(p.dot(normal)-offset)<1e-5)
      rim.set(i,Math.sign(side)+':'+p.toArray().map(x=>Math.round(x*1e5)).join(','))
  }
  const open=new Set(),triangles=geometry.index.array
  function pair(i,j){
    const a=rim.get(i),b=rim.get(j)
    if(!a||!b||a===b)return
    const edge=a<b?a+'|'+b:b+'|'+a
    if(!open.delete(edge))open.add(edge)
  }
  for(let i=0;i<triangles.length;i+=3){
    const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
    pair(a,b);pair(b,c);pair(c,a)
  }
  assert.equal(open.size,0,key+' exposed cut edges')
}

test('all hulls conserve their plate area and close the two sides of the actual cut',()=>{
  const root=new T.Group(),p=new T.Vector3()
  try{
    for(const key of Object.keys(classes)){
      const actor={...buildShip(root,key,false),unit:{key,id:1},plan:{config:{seed:529}}}
      const before=areas(actor.armor.geometry)[1]
      const split=splitHull(actor)
      assertClosed(split,key)
      const {geometry,normal,offset,debris}=split
      const after=areas(geometry),{cutPart,position}=geometry.attributes
      assert.ok(Math.abs((after[1]+after[-1])/before-1)<.00001,key)
      assert.ok(Math.min(after[1],after[-1])>.15*before,key)
      assert.ok(after[2]>0&&Math.abs(after[2]-after[-2])<.00001,key)
      assert.ok(debris.attributes.position.count>0,key)
      if(['aureole','meridian','monolith'].includes(key))
        assert.ok(after[4]>0&&after[-4]>0,key+' drive rings')
      assert.ok(geometry.index.count/3<40000,key+' triangle budget')
      for(let i=0;i<position.count;i++){
        const d=p.fromBufferAttribute(position,i).dot(normal)-offset,side=cutPart.getX(i)
        if(!(d*side>=-.00001)||Math.abs(side)===2&&Math.abs(d)>.00001)
          assert.fail(key+' has a misplaced vertex')
      }
      geometry.dispose()
    }
  }finally{disposeTree(root)}
})

test('laser cut stays deterministic in the captured local frame and follows late drift',t=>{
  for(const key of ['shrike','monolith','aureole']){
    const parent=new T.Group(),holder=new T.Group(),drift=new T.Vector3()
    parent.add(holder)
    t.after(()=>disposeTree(parent))
    const actor={...buildShip(parent,key,false),unit:{key,id:1},plan:{config:{seed:529}}}
    const step=laserCut(holder,actor,drift)
    const group=holder.children[0]
    const hull:RenderNode=group.getObjectByName('Bisected armor and exposed bulkheads')
    const uniforms=hull.material.uniforms
    const core=collapse(key)
    assert.ok(group.children.length<=4)
    drift.set(1.7,-.3,1.9)
    step(-.1)
    assert.equal(group.visible,false)
    step(0)
    for(const m of uniforms.pieces.value)assert.ok(m.equals(new T.Matrix4()))
    step(core)
    assert.equal(uniforms.core.value,0)
    assert.ok(group.getObjectByName('Core flash and pressure rings').visible)
    const time=core+.62
    step(time)
    const matrices=uniforms.pieces.value.map(m=>m.clone())
    assert.ok(group.position.distanceTo(drift.clone().multiplyScalar(time))<.000001)
    const separation=matrices.map(m=>new T.Vector3().setFromMatrixPosition(m))
    assert.ok(separation[0].distanceTo(separation[1])>.35*girth(key))
    step(8)
    step(time)
    assert.deepEqual(uniforms.pieces.value,matrices)
    assert.equal(group.visible,true)
  }
})

test('only a confirmed beam kill selects the prebuilt bisection and detaches the live hull',t=>{
  for(const weapon of ['beam','pulse']){
    const scene=new T.Scene(),battle=battleFor(campaign({racks:{shrike:['beam',null]}}),0)
    const flight=formation(scene,battle.units,0,battle)
    t.after(flight.dispose)
    flight.prime()
    const cut=flight.actors[1].bisect
    const name=classes[flight.actors[1].unit.key].name+' · laser bisection'
    const visible=()=>{
      let seen=false
      scene.traverseVisible(o=>{if(o.name===name)seen=true})
      return seen
    }
    const foe=flight.actors[1]
    assert.ok(cut&&scene.getObjectByName(name))
    flight.update(0,.016,[])
    assert.ok(!visible()&&foe.group.visible)
    foe.unit.hp=0
    foe.unit.deadAt=.3
    flight.update(.3,.016,[{type:'destroy',source:0,target:1,weapon,time:.3}])
    assert.equal(foe.group.visible,false)
    assert.equal(visible(),weapon==='beam')
  }
})
