import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {planCombat,variants} from '../src/combat/plan.js'
import {applyBarriers,createBarriers} from '../src/combat/defenses.js'
import {applyGroupWard,intercept} from '../src/combat/groupWard.js'
import {createDome} from '../src/combat/wards/dome.js'
import {createCast} from '../src/combat/cast.js'

const resolve=input=>applyBarriers(applyGroupWard(planCombat(input)))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)

test('one shared budget protects four NPCs before individual barriers start counting',()=>{
  const c={type:'volley',shots:24,count:6,enemies:4,defenses:['fracture','shatter','guard','evade']}
  const base=planCombat(c)
  assert.deepEqual(applyGroupWard(planCombat(c)),base)
  const plan=resolve({...c,protector:3,fortitude:40})
  const events=[...plan.events].sort((a,b)=>a.contact-b.contact)
  assert.equal(plan.groupWard.caster,2)
  assert.equal(plan.groupWard.breach,events[39].contact)
  for(const [i,e] of events.entries()){
    if(i<40){
      assert.equal(e.defense,'ward')
      assert.equal(e.barrier,undefined)
      assert.deepEqual(e.groupWard,{primary:true,damage:(i+1)/40,breaks:i===39})
    }else assert.equal(e.groupWard,undefined)
  }
  const personal=i=>events.slice(40).filter(e=>e.target===i)
  assert.equal(personal(0).at(-1).barrier.breaks,true)
  assert.deepEqual(personal(1).slice(0,3).map(e=>e.defense),['ward','ward','hit'])
  assert.equal(personal(2)[0].defense,'guard')
  assert.equal(personal(3)[0].defense,'evade')
  assert.deepEqual(plan.config.defenses,c.defenses)
})

test('a meteor consumes one charge per rock, and strikes the apex regardless of target',()=>{
  const plan=resolve({type:'meteor',count:3,protector:1,fortitude:2,enemies:4})
  const {center,radius,breach}=plan.groupWard
  assert.equal(breach,plan.events[4].contact)
  assert.equal(plan.events.filter(e=>e.groupWard?.primary).length,2)
  for(const e of plan.events){
    if(e.beat>=2){assert.equal(e.defense,'hit');continue}
    assert.equal(e.defense,'ward')
    assert.equal(e.groupWard.breaks,e.beat===1)
    const point=intercept(plan,e,[1,9,0])
    close(point.x,center.x);close(point.y,radius);close(point.z,center.z)
  }
})

test('all formations fit under the same surface used for sword, overhead and ranged contacts',()=>{
  for(const enemies of [1,2,3,4])for(const seed of [0,1,77,731,15832]){
    const plan=resolve({seed,enemies,protector:1,type:'orb',count:4})
    const {center,radius}=plan.groupWard
    for(const e of plan.events){
      const victim=new Vector3().fromArray(plan.enemies[e.target].home)
      assert.ok(victim.setY(2.2).distanceTo(center)<radius)
      const ray=new Vector3(-6,1.58,-2)
      const p=intercept(plan,e,ray)
      close(p.distanceTo(center),radius)
      assert.ok(p.clone().sub(center).dot(ray.clone().sub(p))>0)
      const inside=victim.setY(1.13).clone().add(new Vector3(-.2,0,0))
      close(intercept(plan,e,inside.toArray()).distanceTo(center),radius)
      close(p.distanceTo(ray)+p.distanceTo(victim),ray.distanceTo(victim))
    }
  }
  const sky=resolve({type:'lightning',variant:'thunder',enemies:4,protector:1,fortitude:2})
  for(const e of sky.events.filter(e=>e.groupWard)){
    const p=intercept(sky,e,[-4,1,0])
    const [x,,z]=sky.enemies[e.target].home
    close(p.x,x);close(p.z,z)
    close(p.distanceTo(sky.groupWard.center),sky.groupWard.radius)
  }
  assert.ok(sky.groupWard.breach<=sky.events.find(e=>!e.groupWard).contact)
})

test('all supported attack variants meet the dome after the actor poses are solved',()=>{
  for(const [type,options] of Object.entries(variants))for(const variant of Object.keys(options)){
    const plan=resolve({type,variant,count:3,enemies:4,protector:1,fortitude:12,
      defenses:['fracture','guard','evade','shatter']})
    const cast=createCast(plan,new Group())
    try{
      const {center,radius}=plan.groupWard
      for(const e of plan.events.filter(e=>e.groupWard))close(e.end.distanceTo(center),radius)
    }finally{cast.dispose()}
  }
})

test('the owner feeds the dome from a moving hand and the break is seekable and disposable',()=>{
  const plan=resolve({type:'beam',count:4,enemies:2,protector:2,fortitude:2,defenses:['shatter','fracture']})
  const group=new Group(),cast=createCast(plan,group)
  const update=createDome(group,plan,cast),personal=createBarriers(group,plan,cast)
  const root=group.getObjectByName('Formation ward'),glass:RenderNode=root.getObjectByName('Ward hex')
  const owner=cast.opponents[1],u=glass.material.uniforms
  const disposed=[],resources=[]
  root.traverse((obj:RenderNode)=>{
    if(obj.isMesh)for(const res of [obj.geometry,obj.material]){
      resources.push(res)
      res.addEventListener('dispose',()=>disposed.push(res))
    }
  })
  const frame=t=>{
    cast.update(t);update(t);personal(t)
    const hand=root.getObjectByName('Ward focus').position.clone().add(root.position)
    close(hand.distanceTo(owner.point('hand_R')),0)
    close(u.tap.value.length(),plan.groupWard.radius)
    return [root.visible,u.damage.value,u.gain.value,u.after.value,hand.toArray(),u.strikes.value.map(p=>p.toArray())]
  }
  try{
    const [first,second]=plan.events
    const at=second.contact+second.hold
    assert.equal(plan.groupWard.breach,at)
    for(const e of [first,second])close(e.end.distanceTo(plan.groupWard.center),plan.groupWard.radius)
    const mid=frame(first.contact+.03)
    assert.equal(mid[1],.5)
    assert.equal(group.getObjectByName('Barrier shatter 1').visible,false)
    const broken=frame(at+.16)
    assert.ok(broken[3]>0)
    assert.equal(frame(at+(plan.config.fractureMs??1600)/1000+.01)[0],false)
    frame(0)
    assert.deepEqual(frame(first.contact+.03),mid)
    assert.deepEqual(frame(at+.16),broken)
  }finally{update.dispose();personal.dispose();cast.dispose()}
  assert.equal(root.parent,null)
  assert.equal(disposed.length,resources.length)
})
