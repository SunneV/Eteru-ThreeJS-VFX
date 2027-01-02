import type {DisposeSource,RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {planCombat} from '../src/combat/plan.js'
import {createCast} from '../src/combat/cast.js'
import {applyBarriers,createBarriers} from '../src/combat/defenses.js'

const config={type:'volley',count:6,enemies:4,shots:24,defenses:['fracture','shatter','guard','evade']}
const chronological=(plan,target)=>plan.events.filter(e=>e.target===target).sort((a,b)=>a.contact-b.contact||a.id-b.id)

test('144 impacts resolve per defender in arrival order, preserving authored settings and timing',()=>{
  for(const power of ['normal','heavy']){
    const plan=planCombat({...config,power})
    // Deliberately swap launch and arrival order on the weak wall.
    const [a,b]=chronological(plan,1)
    ;[a.contact,b.contact]=[b.contact,a.contact]
    const before=structuredClone(plan)
    assert.equal(applyBarriers(plan),plan)
    assert.deepEqual(plan.config,before.config)
    assert.deepEqual(plan.enemies,before.enemies)
    assert.deepEqual(plan.beats,before.beats)
    assert.deepEqual(plan.events.map(e=>e.contact),before.events.map(e=>e.contact))
    for(const target of [2,3])assert.deepEqual(chronological(plan,target),chronological(before,target))
    for(const target of [0,1]){
      const hits=chronological(plan,target)
      const n=target===0?36:power==='heavy'?1:2
      assert.equal(hits.length,36)
      for(const [i,e] of hits.entries()){
        assert.equal(e.defense,i<n?'ward':'hit')
        assert.deepEqual(e.barrier,i<n?{mode:config.defenses[target],damage:(i+1)/n,breaks:i===n-1}:undefined)
      }
    }
    const resolved=structuredClone(plan)
    assert.deepEqual(applyBarriers(plan),resolved)
  }
})

function fixture(input){
  const plan=applyBarriers(planCombat(input))
  const group=new Group(),cast=createCast(plan,group)
  const barriers=createBarriers(group,plan,cast)
  const update=t=>{cast.update(t);barriers(t);group.updateMatrixWorld(true)}
  const dispose=()=>{barriers.dispose();cast.dispose()}
  return {plan,cast,group,update,dispose}
}

test('one light strike chips a wall and leaves it standing, untouched opponents never allocate panels',()=>{
  const f=fixture({type:'orb',aim:'focus',count:1,enemies:3,defenses:['shatter','fracture','ward']})
  try{
    const e=f.plan.events[0]
    assert.deepEqual(e.barrier,{mode:'shatter',damage:.5,breaks:false})
    assert.equal(f.group.getObjectByName('Barrier fracture 2'),undefined)
    const root=f.group.getObjectByName('Barrier shatter 1'),panel:RenderNode=root.getObjectByName('Barrier pane')
    const {crack,damage}=panel.material.uniforms
    f.update(e.contact-.02)
    assert.equal(crack.value,0)
    f.update(e.contact+.02)
    const initial=damage.value
    assert.ok(initial>0&&crack.value>0)
    f.update(f.plan.duration)
    assert.ok(damage.value>initial)
    assert.ok(Math.abs(damage.value-.5)<.01)
    assert.equal(panel.visible,true)
    assert.equal(root.getObjectByName('Barrier shards').visible,false)
    assert.equal(root.visible,true)
  }finally{f.dispose()}
})

test('beam holds its barrier until the end of the channel and fragments stay on the original plane after replay',()=>{
  const f=fixture({type:'beam',variant:'vortex',count:3,enemies:1,defenses:['fracture']})
  const root=f.group.getObjectByName('Barrier fracture 1')
  const panel:RenderNode=root.getObjectByName('Barrier pane'),shards:RenderNode=root.getObjectByName('Barrier shards')
  // The splinters are the pieces of the pane, not a second set of shapes.
  assert.equal(panel.geometry,shards.geometry)
  const disposed=[]
  const owned=new Set<DisposeSource>()
  root.traverse((obj:RenderNode)=>{if(obj.isMesh)owned.add(obj.geometry).add(obj.material)})
  for(const res of owned)res.addEventListener('dispose',()=>disposed.push(res))
  const u=panel.material.uniforms
  try{
    const [one,two,last]=f.plan.events
    const breach=last.contact+last.hold
    const frame=t=>{
      f.update(t)
      return [root.visible,root.position.toArray(),root.quaternion.toArray(),panel.visible,shards.visible,
        u.damage.value,u.after.value,u.strain.value,u.strikes.value.map(p=>p.toArray())]
    }
    const a=frame(one.contact+.8)
    assert.ok(frame(two.contact+.8)[5]>a[5])
    assert.equal(frame(breach-.001)[4],false)
    const broken=frame(breach+.14)
    assert.equal(broken[3],false)
    assert.equal(broken[4],true)
    assert.deepEqual(broken[1],last.end.toArray())
    assert.equal(frame(f.plan.duration)[0],false)
    assert.equal(frame(0)[0],false)
    assert.deepEqual(frame(breach+.14),broken)
    assert.deepEqual(frame(one.contact+.8),a)
  }finally{f.dispose();f.dispose()}
  assert.equal(root.parent,null)
  assert.equal(disposed.length,owned.size)
})

test('the breaking strike meets the ward and subsequent payloads reach the actual torso',()=>{
  for(const type of ['slash','wave','orb','volley','beam','bow','crossbow']){
    const f=fixture({type,count:3,shots:4,enemies:1,power:'heavy',defenses:['shatter']})
    try{
      const [ward,hit]=chronological(f.plan,0),opponent=f.cast.opponents[0]
      const root=f.group.getObjectByName('Barrier shatter 1')
      f.update(ward.contact)
      assert.ok(ward.end.distanceTo(opponent.ward)<1e-6,type+' intercept')
      assert.ok(root.position.distanceTo(ward.end)<1e-6,type+' panel')
      const normal=new Vector3(0,0,1).applyQuaternion(root.quaternion)
      assert.ok(normal.dot(opponent.front)>.99999,type+' orientation')
      f.update(hit.contact)
      assert.equal(root.getObjectByName('Barrier pane').visible,false,type+' no residual plate')
      const torso=opponent.torso.localToWorld(new Vector3(0,.63,0))
      assert.ok(hit.end.distanceTo(torso)<1e-6,type+' follow-up')
    }finally{f.dispose()}
  }
})
