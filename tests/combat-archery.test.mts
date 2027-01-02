import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {createCombat} from '../src/combat/runtime.js'
import {projectileMesh} from '../src/combat/archery.js'
import {disposeTree} from '../src/engine/engine.js'

const world=node=>node.getWorldPosition(new T.Vector3())
function near(a,b,epsilon=1e-6){
  const gap=a.distanceTo(b)
  assert.ok(gap<epsilon,'World position mismatch of '+gap+' m')
}

for(const [type,name,length] of [['bow','arrow',.78],['crossbow','bolt',.56]] as const){
  test(type+' projectiles face +Z, with the point at the origin and full-length shaft',t=>{
    const group=new T.Group()
    t.after(()=>disposeTree(group))
    const dart=projectileMesh(group,type,[0x141829,0x1e8adc,0xb7eaff])
    const bounds=new T.Box3().setFromObject(dart,true)
    assert.equal(dart.name,name)
    assert.ok(Math.abs(bounds.max.z)<1e-6)
    assert.ok(Math.abs(bounds.min.z+length)<1e-6)
    const head:RenderNode=dart.getObjectByName('broadhead')
    const pos=head.geometry.attributes.position
    const points=Array.from({length:pos.count},(_,i)=>head.localToWorld(new T.Vector3().fromBufferAttribute(pos,i)))
    assert.ok(points.some(p=>p.length()<1e-6))
  })

  test(type+' draw moves both limb tips and keeps the string taut and attached after seeking',t=>{
    const take=createCombat({type,count:1,seed:0,enemies:1})
    t.after(()=>take.dispose())
    const {hero}=take.cast
    const rail=hero.rig.group.getObjectByName('combat_'+type)
    const loaded=rail.getObjectByName('loaded_'+name)
    const [beat]=take.plan.beats
    const lengths=[]
    const sample=time=>{
      take.update(time)
      assert.ok(loaded.visible)
      const nock=hero.point('weapon_base')
      near(world(loaded),hero.point('weapon_tip'))
      near(loaded.localToWorld(new T.Vector3(0,0,-length)),nock)
      const limbs=rail.children.filter(n=>n.getObjectByName('limb_nock'))
      assert.equal(limbs.length,2)
      const ends=limbs.map(joint=>{
        const node=world(joint.getObjectByName('limb_nock'))
        const string=joint.getObjectByName('bowstring')
        near(string.localToWorld(new T.Vector3(0,.5,0)),node)
        near(string.localToWorld(new T.Vector3(0,-.5,0)),nock)
        lengths.push(node.distanceTo(nock))
        return rail.worldToLocal(node)
      })
      const axis=ends[0].sub(ends[1])
      if(type==='bow'){
        assert.ok(Math.abs(axis.y)>1.2&&Math.abs(axis.x)<1e-6)
        assert.ok(hero.point('hand_L').distanceTo(nock)<.04)
      }else assert.ok(Math.abs(axis.x)>.8&&Math.abs(axis.y)<1e-6)
      for(const side of ['L','R'])near(hero.point('hand_'+side),world(hero.rig.group.getObjectByName('dummy_hand_'+side)))
      return {spread:axis.length(),z:rail.worldToLocal(nock).z}
    }
    const rest=sample(beat.ready)
    const draw=sample(beat.release-.065)
    assert.ok(draw.z<rest.z-.35&&draw.spread<rest.spread)
    take.update(take.duration)
    assert.deepEqual(sample(beat.release-.065),draw)
    assert.ok(Math.max(...lengths)-Math.min(...lengths)<1e-6)
  })
}

for(const [type,variant] of [['bow','direct'],['bow','lob'],['bow','spiral'],['crossbow','direct'],['crossbow','pierce'],['crossbow','burst']]){
  test(type+' '+variant+' hands off the projectile at the true tip and reaches the intended target',t=>{
    const take=createCombat({type,variant,count:4,enemies:4,defenses:['hit','guard','ward','evade'],motion:'teleport',seed:543})
    t.after(()=>take.dispose())
    const {hero,opponents,destination}=take.cast
    const name=type==='bow'?'arrow':'bolt'
    const loaded=hero.rig.group.getObjectByName('loaded_'+name)
    const shots=take.group.children.filter(child=>child.name===name)
    assert.equal(shots.length,variant==='burst'?3:1)
    for(const e of [...take.plan.events].reverse()){
      const dart=shots[e.index]
      take.update(e.launch-.00001)
      assert.ok(loaded.visible&&!dart.visible)
      near(world(loaded),e.origin,.0001)
      take.update(e.launch)
      assert.ok(dart.visible&&!loaded.visible)
      near(world(dart),e.origin)
      near(hero.point('weapon_tip'),e.origin)
      const axis=e.origin.clone().sub(hero.point('weapon_base')).normalize()
      near(axis,e.end.clone().sub(e.origin).normalize())
      take.update(e.contact)
      const o=opponents[e.target]
      near(world(dart),e.end)
      near(e.end,destination(o))
      if(o.evading)assert.ok(e.end.distanceTo(o.torso.localToWorld(new T.Vector3(0,.63,0)))>1)
    }
  })
}
