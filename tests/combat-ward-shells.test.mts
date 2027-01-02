import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {planCombat} from '../src/combat/plan.js'
import {applyGroupWard,intercept} from '../src/combat/groupWard.js'
import {createDome} from '../src/combat/wards/dome.js'
import {attackDamage} from '../src/combat/damage.js'
import {createCast} from '../src/combat/cast.js'

test('HP accounts for the primary payload once and removes the intercepted splash only',()=>{
  const plan=applyGroupWard(planCombat({type:'orb',variant:'supernova',count:4,enemies:4,
    protector:3,fortitude:1,durability:'hp',wardHp:145,power:'normal'}))
  assert.equal(plan.groupWard.hp,145)
  const first=plan.events[0],second=plan.events[1]
  assert.equal(first.groupWard.damage,attackDamage(plan.config,first)/145)
  assert.equal(second.beat,1)
  assert.equal(second.groupWard.damage,1)
  assert.equal(second.groupWard.breaks,true)
  assert.ok(plan.events.some(e=>e.secondary&&e.beat===2))
  assert.ok(plan.events.every(e=>!e.secondary||!e.groupWard&&e.beat>=2))
  assert.ok(plan.events.every(e=>e.beat<2||!e.groupWard))
})

test('the surface changes geometry while the owner, contact plane and configured break time stay fixed',()=>{
  const counts=new Set()
  for(const [shell,fractureMs] of [['hex',350],['prism',900],['glass',3000],['tide',1600]] as const){
    const plan=applyGroupWard(planCombat({type:'orb',enemies:3,count:4,protector:1,fortitude:3,shell,fractureMs}))
    const group=new Group(),cast=createCast(plan,group)
    plan.wardPalette=['#080808','#ff0055','#ffefdb']
    const draw=createDome(group,plan,cast)
    try{
      const {breach,radius}=plan.groupWard
      const surface:RenderNode=group.getObjectByName('Ward '+shell)
      const u=surface.material.uniforms
      counts.add(surface.geometry.attributes.position.count)
      assert.equal(u.mid.value.getHexString(),'ff0055')
      const frame=t=>{cast.update(t);draw(t);return [u.fraction.value,u.gain.value]}
      const mid=frame(breach+fractureMs/2000)
      assert.ok(Math.abs(mid[0]-.5)<1e-6&&mid[1]>0)
      assert.equal(frame(breach+fractureMs/1000+.01)[1],0)
      assert.deepEqual(frame(breach+fractureMs/2000),mid)
      if(shell==='glass'){
        const mesh:RenderNode=group.getObjectByName('Glass fracture branches')
        const {position,growth}=mesh.geometry.attributes
        let opened=0,late=0
        for(let i=0;i<position.count;i++){
          assert.ok(Math.abs(new Vector3().fromBufferAttribute(position,i).length()-radius)<.001)
          const age=growth.getX(i)-plan.events[0].contact
          if(age<.12)opened++
          if(age>.4&&age<1)late++
        }
        assert.ok(opened>0&&late>0)
        assert.ok((group.getObjectByName('Glass chips') as RenderNode).geometry.instanceCount>0)
      }
    }finally{draw.dispose();cast.dispose()}
  }
  assert.equal(counts.size,4)
})

test('sky channels and cloud strikes intercept vertically over their intended targets',()=>{
  for(const [type,variant] of [['beam','pillar'],['lightning','cloud']]){
    const p=applyGroupWard(planCombat({type,variant,protector:2,enemies:3}))
    for(const e of p.events){
      const at=intercept(p,e,[-4,1.3,1])
      const [x,,z]=p.enemies[e.target].home
      assert.equal(at.x,x)
      assert.equal(at.z,z)
      assert.ok(at.y>1.3)
    }
  }
})
