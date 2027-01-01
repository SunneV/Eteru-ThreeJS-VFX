import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {play} from '../src/core/choreography/stage.js'
import {varyStage} from '../src/core/choreography/variation.js'
import {disposeTree} from '../src/core/dispose.js'
import {scores,cues} from '../src/packs/insects/beetles/scores.js'
import {stages} from '../src/packs/insects/beetles/stages.js'
import {profiles} from '../src/packs/insects/beetles/profiles.js'
import {petalSeats} from '../src/packs/insects/beetles/petals.js'
import {chipLength,hornTip,leverFor} from '../src/packs/insects/beetles/lever.js'
import {flight,perchFor,contact,barkHeight} from '../src/packs/insects/beetles/motion.js'
import {rig} from '../src/packs/insects/beetles/rig.js'

const seeds=[0,1,7,9,24,4294967295]
const power=[.4,1,1.6]
const position=new Vector3()
for(const record of scores){
  const {form}=record,cue=cues[form],{plan}=stages[form]
  const {land,walk,stop,act,fan,lift}=cue

  test(form+' supports the load on three locked feet and clears the perch on release',()=>{
    for(const seed of [...seeds,record.id])for(const load of power){
      const own=plan(seed),uniforms={},floor=perchFor(form)
      const pose=rig({record,own,uniforms},flight(form,own,load))
      const {uBones,uAttitude,uChest,uPads}=uniforms
      const locked=new Array(6).fill(null)
      for(let t=land-.32;t<lift+.32;t+=1/97){
        const f=pose(t)
        let supports=0
        for(let i=0;i<6;i++){
          position.copy(uBones.value[5*i+4]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
          assert.ok(position.distanceTo(uPads.value[i])<1e-8)
          const x=position.x*own.direction,z=position.z
          const gap=position.y-floor(x,z,f.stem)
          if(gap<-.00001)assert.fail('Below perch at '+t+' seed '+seed)
          if(contact(t,i>>1,cue)<1||gap>.00001){
            locked[i]=null
            continue
          }
          if(!profiles[form].wood){
            const u=(x+2.59)/5.17
            const width=(1.477+.066*own.layout)*Math.sin(Math.PI*u)**.748*(1.31-.65*u)
            assert.ok(Math.abs(z)<width,'Outside leaf on seed '+seed)
          }
          if(locked[i])assert.ok(Math.hypot(x-locked[i][0],z-locked[i][1])<.00003)
          else locked[i]=[x,z]
          supports++
        }
        if(t>land&&t<lift)assert.ok(supports>=(t>walk&&t<stop?3:6))
      }
    }
  })

  test(form+' opens the fan inside out before the driving downstroke',()=>{
    for(const seed of seeds)for(const weight of power){
      const sample=flight(form,plan(seed),weight)
      const still=sample(stop-.12,{}),armed=sample(fan,{}),part=sample(fan+.29,{})
      const drive=sample(lift+.046,{})
      assert.ok(still.sweep===0&&still.drive===0&&still.left<.01&&still.right<.01)
      assert.ok(part.inner>part.outer+.37&&part.drive===0)
      assert.ok(Math.abs(drive.outer-1)<.01&&Math.abs(drive.inner-1)<.01)
      assert.ok(drive.drive===1&&Math.abs(Math.cos(drive.phase)+1)<.00001)
      if(form==='rosechafer'){
        for(const t of [land,fan,lift+.046,lift+1.6]){
          const f=sample(t,{})
          assert.equal(f.left+f.right,0)
        }
      }else assert.ok(armed.left>.867&&armed.right>.867)
    }
  })

  test(form+' bends its support further and climbs more slowly under load',()=>{
    for(const seed of seeds){
      const own=plan(seed),light=flight(form,own,.4),heavy=flight(form,own,1.6)
      assert.ok(heavy(lift-.06,{}).stem<light(lift-.06,{}).stem-.021)
      assert.ok(heavy(lift+.344,{}).y<light(lift+.344,{}).y-.061)
      assert.ok(Math.abs(heavy(lift+1.94,{}).stem)<.003)
    }
  })

  if(form==='rosechafer')test('the gust peels separate patches from the two margins and leaves two wet petals',()=>{
    for(const seed of [...seeds,record.id,11,12,13]){
      const own=plan(seed),sample=flight(form,own,1)
      const stage={recipe:{seed},own,hit:lift,duration:record.duration}
      const {seat:[seats],trait:[flightData],count}=petalSeats(stage,sample)
      const near=[],far=[]
      for(let i=0;i<4*count;i+=4){
        const release=seats[i+3]
        if(release>record.duration){
          assert.equal(flightData[i+2],0)
          continue
        }
        assert.ok(release>lift&&flightData[i+2]>0)
        if(seats[i+1]>0)near.push(release)
        else far.push(release)
      }
      const all=[...near,...far]
      assert.equal(all.length,count-2)
      assert.ok(Math.min(...far)-Math.min(...near)>.2)
      assert.ok(Math.max(...all)-Math.min(...all)>.52)
      for(const t of all){
        const group=all.filter(at=>at>=t&&at<t+.13)
        assert.ok(group.length<all.length/2)
      }
    }
  })

  if(form==='stagbeetle')test('the stag closes its mandibles after bracing and before the covers rise',()=>{
    for(const seed of seeds)for(const load of power){
      const sample=flight(form,plan(seed),load)
      const raised=sample(act-.17,{}),snap=sample(act+.071,{})
      assert.ok(raised.gap>.97&&raised.jaw>.243)
      assert.ok(snap.gap<.071&&snap.bob<raised.bob-.013)
      assert.ok(snap.plant===1&&snap.left+snap.right<.01)
    }
  })

  if(form==='rhinoceros')test('the horn dips under the chip before the upward flick',()=>{
    for(const seed of seeds)for(const load of power){
      const sample=flight(form,plan(seed),load)
      const dip=sample(act-.24,{}),flick=sample(act+.164,{})
      assert.ok(dip.jaw<-1.51&&flick.jaw>.109)
      assert.ok(dip.pitch<flick.pitch-.114)
      assert.ok(dip.stem<flick.stem&&flick.plant===1)
    }
  })

  if(form==='rhinoceros')test('the horn carries the free face without a gap until the hinge tears',()=>{
    const times=new Set()
    for(const seed of [...seeds,record.id,11,12,13])for(const load of power){
      const own=plan(seed),uniforms={},sample=flight(form,own,load)
      const pose=rig({record,own,uniforms},sample),lever=leverFor(own,sample)
      const {neck}=profiles[form],dx=hornTip[0]-neck,dy=hornTip[1]*own.arm
      // Reconstruct the vertex from the very same uniforms uploaded to the GPU.
      function clearance(t){
        const f=pose(t),angle=lever.tilt(t,f)
        const cos=Math.cos(f.jaw),sin=Math.sin(f.jaw)
        position.set(neck+dx*cos-dy*sin,dx*sin+dy*cos,0)
        position.applyMatrix3(uniforms.uAttitude.value).multiplyScalar(f.scale).add(uniforms.uChest.value)
        const x=(lever.pivot-position.x*own.direction)/own.size
        const y=(position.y-barkHeight(lever.pivot,0,f.stem))/own.size
        const along=x*Math.cos(angle)+y*Math.sin(angle)
        assert.ok(along>0&&along<chipLength,'Missed bark at '+t+' seed '+seed)
        return x*Math.sin(angle)-y*Math.cos(angle)
      }
      assert.ok(clearance(5.71)>.01)
      assert.ok(lever.release>5.966&&lever.release<act)
      for(let t=5.791;t<lever.release;t+=1/240)assert.ok(Math.abs(clearance(t))<.00001)
      for(const t of [5.95,5.966,lever.release])assert.ok(Math.abs(clearance(t))<.00001)
      times.add(lever.release)
    }
    assert.ok(times.size>power.length)
  })

  if(form==='firefly')test('the scene light follows the lantern on both mirrored paths, including a seek',()=>{
    for(const seed of seeds){
      const own=plan(seed),root=new Group(),state={...record,seed,lod:2}
      let lamp
      const tick=play(root,state,record,s=>{
        const stage=varyStage(s,own),run=stages[form].default(stage)
        lamp=stage.uniforms.uLamp.value
        return run
      })
      const {light}=root.userData
      try{
        tick(stop)
        assert.ok(light.intensity<.31)
        tick(act+.054)
        const bright=lamp.clone()
        assert.ok(light.intensity>5.7&&bright.x*own.direction<-.81)
        tick(8.816)
        assert.ok(light.intensity>5.4&&lamp.distanceTo(bright)>.61)
        assert.deepEqual(light.position,lamp.toArray())
        tick(act+.054)
        assert.deepEqual(light.position,bright.toArray())
      }finally{
        tick.dispose()
        disposeTree(root)
      }
    }
  })
}
