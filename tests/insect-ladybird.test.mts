import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {play} from '../src/core/choreography/stage.js'
import {varyStage} from '../src/core/choreography/variation.js'
import show from '../src/packs/insects/ladybird/stage.js'
import {flight,leafHeight} from '../src/packs/insects/ladybird/motion.js'
import {rig} from '../src/packs/insects/ladybird/rig.js'
import {ladybird,plan,lift,land,unlock,spread} from '../src/packs/insects/ladybird/score.js'

const seeds=[0,1,7,9,24,5190,4294967295]

test('hindwings align first, then three abdominal strokes feed the tips under the locked elytra',()=>{
  for(const seed of seeds)for(const weight of [.4,1,1.6]){
    const sample=flight(plan(seed),weight)
    const align=sample(land+.49,{})
    assert.ok(align.sweep<.001&&align.fan<.001&&Math.min(align.left,align.right)>.15)
    assert.equal(align.feed,0)
    let pulses=0,previous=align
    for(let i=0;i<129;i++){
      const f=sample(2.07+i/120,{})
      assert.ok(f.feed>=previous.feed)
      if(f.feed>.001)assert.ok(f.left===0&&f.right===0)
      if(f.press>.65&&previous.press<=.65){
        pulses++
        assert.ok(f.feed>previous.feed)
      }
      if(f.feed>.26)assert.ok(Math.max(f.inner,f.outer)<.02)
      previous=f
    }
    assert.equal(pulses,3)
    assert.equal(previous.feed,1)
  }
})

test('wing covers clear the folded fan before the inner and outer hinges open in order',()=>{
  for(const seed of seeds){
    const sample=flight(plan(seed),1)
    const closed=sample(unlock-.1,{}),armed=sample(spread,{}),open=sample(lift,{}),partial=sample(spread+.247,{})
    assert.equal(closed.sweep,0)
    assert.ok(armed.left>.9&&armed.right>.9)
    assert.ok(partial.inner>partial.outer+.3&&partial.drive===0)
    assert.ok(Math.abs(open.outer-1)<.01&&Math.abs(open.inner-1)<.01)
    assert.ok(Math.abs(Math.cos(sample(lift+.05,{}).phase)+1)<1e-5)
  }
})

test('ladybird feet hold alternating tripods, then clear the rebound under every load',()=>{
  const toe=new Vector3()
  for(const seed of seeds)for(const weight of [.4,1,1.6]){
    const own=plan(seed),s={own,uniforms:{} as Record<string,import('three').IUniform>},pose=rig(s,flight(own,weight))
    const {uBones,uAttitude,uChest,uPads}=s.uniforms
    for(let i=0;i<930;i++){
      const t=1.02+i/120,f=pose(t)
      let contacts=0
      for(let leg=0;leg<6;leg++){
        toe.copy(uBones.value[leg*5+4]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
        assert.ok(toe.distanceTo(uPads.value[leg])<1e-8)
        const gap=toe.y-leafHeight(toe.x*own.direction,toe.z,f.stem)
        if(gap<-.00001)assert.fail('through blade at '+t+' seed '+seed)
        if(gap<.00001)contacts++
      }
      if(t>land&&t<lift)assert.ok(contacts>=(t>5.4?6:3))
    }
  }
})

test('the centre of mass alternates with planted tripods and the shell stays closed on the walk',()=>{
  for(const seed of seeds){
    const p=plan(seed),sample=flight(p,1)
    let peak=-Infinity,trough=Infinity
    for(let i=0;i<200;i++){
      const f=sample(3.21+i/100,{})
      peak=Math.max(peak,f.bank)
      trough=Math.min(trough,f.bank)
      assert.ok(Math.max(f.left,f.right)<.013)
      const phase=f.walk%1
      if(phase>.19&&phase<.26)assert.ok(f.z>0)
      if(phase>.69&&phase<.76)assert.ok(f.z<0)
    }
    assert.ok(peak>.048&&trough<-.048)
  }
})

test('a heavier beetle depresses the leaf more and cannot climb as fast',()=>{
  for(const seed of seeds){
    const own=plan(seed),light=flight(own,.4),heavy=flight(own,1.6)
    assert.ok(heavy(lift-.06,{}).stem<light(lift-.06,{}).stem-.05)
    assert.ok(heavy(lift+.34,{}).y<light(lift+.34,{}).y-.16)
    assert.ok(heavy(lift+.28,{}).stem>.08)
    assert.ok(Math.abs(heavy(lift+2,{}).stem)<.007)
  }
})

test('the same folded wing and leaf contact survive a seek, a change of pace and every mesh resolution',()=>{
  for(const seed of [0,5190]){
    let full
    for(const lod of [0,1,2]){
      const group=new Group(),spellReach=1.37,pace=lod===1?2:1
      const recipe={...ladybird,seed,lod,spellReach,duration:ladybird.duration*pace,hitPower:1.6}
      const tick=play(group,recipe,ladybird,s=>show(varyStage(s,plan(seed))))
      try{
        const mesh:RenderNode=group.children.find(c=>c.name.includes('Hindwings'))
        const {uHinges,uTools,uEffort,uLeaf}=mesh.material.uniforms
        const poses=[2.534,6.53,lift,2.534].map(t=>{
          tick(t*pace)
          const point=group.userData.picture.contact
          assert.deepEqual(point,[0,leafHeight(0,0,uLeaf.value.x)*spellReach,0])
          return [uHinges,uTools,uEffort].map(u=>u.value.toArray())
        })
        assert.deepEqual(poses[0],poses.at(-1))
        assert.ok(poses[0][2][3]>.9&&poses[0][0][3]>.4)
        assert.ok(poses[1][0][0]>poses[1][0][1]+.3)
        if(full)assert.deepEqual(poses,full)
        else full=poses
      }finally{
        tick.dispose()
        disposeTree(group)
      }
    }
  }
})
