import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {hz} from '../src/shared/meadow/motion.js'
import {scores,cues} from '../src/packs/insects/beetles/scores.js'
import {planFor} from '../src/packs/insects/beetles/profiles.js'
import {flight,perchFor} from '../src/packs/insects/beetles/motion.js'
import {rig} from '../src/packs/insects/beetles/rig.js'
import * as ladybird from '../src/packs/insects/ladybird/score.js'
import {flight as fly,supportAt} from '../src/packs/insects/ladybird/motion.js'
import {rig as ladyRig} from '../src/packs/insects/ladybird/rig.js'
import * as jumper from '../src/packs/insects/grasshopper/score.js'
import {flight as jump,blade} from '../src/packs/insects/grasshopper/motion.js'
import {rig as jumpRig} from '../src/packs/insects/grasshopper/rig.js'

const studies=[...scores.map(record=>({
  record,plan:planFor(record),clock:cues[record.form],rig,floor:perchFor(record.form),
  flight:(own,power)=>flight(record.form,own,power)
})),
  {record:ladybird.ladybird,clock:ladybird,plan:ladybird.plan,rig:ladyRig,floor:supportAt,flight:fly},
  {record:jumper.grasshopper,clock:jumper,plan:jumper.plan,rig:jumpRig,floor:blade,flight:jump}]

for(const study of studies){
  const {record,clock:{land,lift,end}}=study
  const trials=[[0,.4],[21,1.6],[record.id??5190,1],[4294967295,1.6]]

  test(record.form+' starts at rest and carries velocity through the landing and release',()=>{
    for(const [seed,power] of trials){
      const at=study.flight(study.plan(seed),power),first=at(0,{})
      assert.equal(first.leg,0)
      assert.ok(Math.abs(first.feel)<.002)
      if(record.form!=='grasshopper'){
        const stance=at(lift-.45,{}),gather=at(lift-.18,{}),rise=at(lift+.28,{})
        assert.ok(gather.x<stance.x-.023&&gather.y<stance.y-.054)
        assert.ok(rise.y>gather.y+.24)
      }
      const a:{x?:number,y?:number,z?:number}={},b:{x?:number,y?:number,z?:number}={},c:{x?:number,y?:number,z?:number}={}
      for(const event of [land,lift]){
        for(let i=-16;i<=16;i++){
          at(event+(i-1)/hz,a)
          at(event+i/hz,b)
          at(event+(i+1)/hz,c)
          const kick=hz*Math.hypot(a.x+c.x-2*b.x,a.y+c.y-2*b.y,a.z+c.z-2*b.z)
          assert.ok(kick<.87,record.form+' / '+seed+' / '+event+' impulse '+kick)
        }
      }
    }
  })

  test(record.form+' keeps knees on their bend plane and the ankles clear of the support',()=>{
    for(const [seed,power] of trials){
      const own=study.plan(seed),uniforms:Record<string,import('three').IUniform>={},sample=study.flight(own,power)
      const pose=study.rig({record,own,uniforms},sample)
      const {uBones,uChest,uAttitude}=uniforms,bones=uBones.value
      const previous=Array.from({length:6},()=>new Vector3()),world=new Vector3()
      for(let j=0;j<=Math.floor(end*hz);j++){
        const t=j/hz,f=pose(t)
        assert.ok('scale' in f)
        for(let leg=0;leg<6;leg++){
          const k=leg*5,knee=bones[k+1],heel=bones[k+2],toe=bones[k+4]
          // In particular, do not project a departing foot up a quadratic
          // continuation of the blade after flying beyond the actual leaf.
          assert.ok(heel.distanceToSquared(toe)<.46**2)
          if(j)assert.ok(previous[leg].distanceToSquared(knee)<.116**2)
          previous[leg].copy(knee)
          if(t<land-.216||t>lift+.187)continue
          for(let index=k+1;index<=k+4;index++){
            world.copy(bones[index]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
            const ground=study.floor(world.x*own.direction,world.z,f.stem)
            if(world.y<ground-.00001)assert.fail(record.form+' / '+seed+' / '+index+' below support at '+t)
          }
        }
      }
      pose(lift-.17)
      const saved=bones.map(v=>v.toArray())
      pose(end-.63)
      pose(lift-.17)
      assert.deepEqual(bones.map(v=>v.toArray()),saved)
    }
  })
}
