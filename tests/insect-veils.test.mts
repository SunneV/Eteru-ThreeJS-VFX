import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {play} from '../src/core/choreography/stage.js'
import {varyStage} from '../src/core/choreography/variation.js'
import {scores,cues} from '../src/packs/insects/veils/scores.js'
import {stages} from '../src/packs/insects/veils/stages.js'
import {flight,height} from '../src/packs/insects/veils/motion.js'
import {rig,grip,cradle} from '../src/packs/insects/veils/rig.js'

const seeds=[0,7,11,44,189,339,4294967295]
const powers=[.4,1.6]
const position=(p,{uAttitude,uChest}:Record<string,import('three').IUniform>)=>p.applyMatrix3(uAttitude.value).multiplyScalar(uChest.value.w).add(uChest.value)

for(const {form} of scores){
  const {land,lift,walk,stop}=cues[form]
  test(form+' plants every toe, transfers weight without sliding and lets go in pairs',()=>{
    for(const seed of seeds)for(const power of powers){
      const p=stages[form].plan(seed)
      const {pose,uniforms}=rig(form,p,flight(form,p,power))
      const previous=Array.from({length:6},()=>new Vector3())
      const moved=new Set(),toe=new Vector3()
      for(let i=0;i<Math.ceil((lift-land+.54)*120);i++){
        const t=land-.21+i/120,f=pose(t)
        let supports=0
        for(let leg=0;leg<6;leg++){
          position(toe.copy(uniforms.uBones.value[leg*5+4]),uniforms)
          const gap=toe.y-height(form,toe.x*p.direction,toe.z,f)
          if(gap<-.00001)assert.fail('toe below support at '+t+' seed '+seed)
          const planted=grip(form,t,leg>>1)===1
          if(planted&&(t<walk||t>stop))assert.ok(gap<.00001)
          if(!planted)continue
          if(gap>.072)moved.add(leg)
          const last=previous[leg],touch=gap<.00001
          if(touch){
            supports++
            if(last.y===1)assert.ok(Math.hypot(last.x-toe.x,last.z-toe.z)<.001,'sliding toe')
          }
          last.set(toe.x,touch?1:0,toe.z)
        }
        if(t>=land&&t<=lift)assert.ok(supports>=3)
      }
      assert.equal(moved.size,6)
    }
    assert.equal(grip(form,land-.05,0),1)
    assert.ok(grip(form,land-.05,2)<1)
    assert.equal(grip(form,lift+.058,2),1)
    assert.ok(grip(form,lift+.058,0)<grip(form,lift+.058,1))
  })

  test(form+' bends a loaded support, releases the tip with a lag and clears it on a downstroke',()=>{
    for(const seed of seeds){
      const p=stages[form].plan(seed),light=flight(form,p,.4),heavy=flight(form,p,1.6)
      assert.ok(heavy(lift-.114,{}).stem<light(lift-.114,{}).stem-.035)
      assert.ok(heavy(lift+.31,{}).y<light(lift+.31,{}).y-.14)
      assert.ok(heavy(lift+.43,{}).curl>.066)
      assert.ok(Math.abs(heavy(lift+2,{}).stem)<.011)
      const start=heavy(lift+.052,{})
      assert.ok(start.drive>.99&&Math.abs(Math.cos(start.phase)+1)<.00001)
    }
  })
}

test('shafts track the strike, take-off and silk in both directions after retiming and scaling',()=>{
  const reach=1.31
  for(const record of scores){
    const {form,hit}=record,stage=stages[form],signs=new Set()
    for(const seed of seeds){
      const p=stage.plan(seed),group=new Group(),sample=flight(form,p,1.6)
      signs.add(p.direction)
      const recipe={...record,seed,lod:2,spellReach:reach,hitPower:1.6,duration:record.duration*2}
      const tick=play(group,recipe,record,s=>stage.default(varyStage(s,p)))
      const key=form==='emperor'?'uCaught':'uPin'
      const u=(group.children.find((mesh:RenderNode)=>mesh.material.uniforms[key]) as RenderNode).material.uniforms
      const point=new Vector3()
      for(const dt of [0,.16,.34,.82,-.04,0]){
        const t=hit+dt,f=sample(t,{})
        tick(t*2)
        if(form==='emperor')point.copy(dt<=0?u.uStrike.value:u.uCaught.value)
        else if(form==='lacewing')position(point.copy(u.uPin.value),u)
        else point.set(p.direction*f.x,height(form,f.x,f.z,f)*f.plant+f.y*(1-f.plant),f.z)
        const focus=new Vector3().fromArray(group.userData.picture.contact)
        assert.ok(point.multiplyScalar(reach).distanceTo(focus)<1e-6,form+' seed '+seed+' at '+t)
      }
      tick.dispose()
      disposeTree(group)
    }
    assert.equal(signs.size,2)
  }
})

test('the emperor holds the wings apart, switches phase and traps one midge between the tarsi',()=>{
  const record=scores.find(r=>r.form==='emperor'),stage=stages.emperor
  for(const seed of seeds){
    const p=stage.plan(seed),sample=flight('emperor',p)
    assert.equal(sample(3.43,{}).fold,0)
    assert.ok(sample(6.11,{}).beat>2.65)
    const catchPose=sample(record.hit,{})
    assert.ok(catchPose.beat<.52&&catchPose.basket>.999)
    const group=new Group()
    const tick=play(group,{...record,seed,lod:2},record,s=>stage.default(varyStage(s,p)))
    const u=(group.children.find((mesh:RenderNode)=>mesh.material.uniforms.uCaught) as RenderNode).material.uniforms
    for(const t of [record.hit,record.hit+.22,record.hit]){
      tick(t)
      const {uBones,uCaught,uStrike}=u
      const centre=position(uBones.value[14].clone().lerp(uBones.value[19],.5),u)
      assert.ok(centre.distanceTo(uCaught.value)<1e-6)
      if(t===record.hit)assert.ok(centre.distanceTo(uStrike.value)<1e-6)
      else assert.ok(centre.distanceTo(uStrike.value)>.2)
    }
    tick.dispose()
    disposeTree(group)
  }
})

test('the demoiselle fans once on the sedge, closes and glides after release',()=>{
  for(const seed of seeds)for(const power of powers){
    const sample=flight('demoiselle',stages.demoiselle.plan(seed),power)
    assert.ok(sample(3,{}).fold>.99)
    const display=sample(5.07,{})
    assert.ok(display.plant===1&&display.fold<.26&&display.drive===0)
    assert.ok(sample(5.73,{}).fold>.974)
    assert.ok(sample(6.31,{}).fold<.005)
    assert.ok(sample(7.63,{}).drive<.18)
    assert.ok(sample(8.43,{}).drive>.99)
  }
})

test('the lacewing raises a silk thread from one place on the flexing leaf before leaving',()=>{
  const {hit}=cues.lacewing
  for(const seed of seeds)for(const power of powers){
    const p=stages.lacewing.plan(seed),actor=rig('lacewing',p,flight('lacewing',p,power))
    const tip=new Vector3(),pin=new Vector3()
    let last=0
    for(let i=0;i<=60;i++){
      const f=actor.pose(hit+i/60)
      assert.ok(f.probe>.999&&f.fold>.99)
      position(tip.copy(actor.uniforms.uPin.value),actor.uniforms)
      tip.x*=p.direction
      cradle(p,f,pin)
      assert.ok(tip.distanceTo(pin)<.000001)
      const gap=tip.y-height('lacewing',tip.x,tip.z,f)
      assert.ok(gap>=last-1e-6)
      last=gap
    }
    assert.ok(last>.447)
    const free=actor.pose(7.04)
    assert.equal(free.probe,0)
    assert.equal(free.draw,1)
  }
})
