import test from 'node:test'
import assert from 'node:assert/strict'
import {stages as silks} from '../src/packs/insects/silks/stages.js'
import {stages as brooks} from '../src/packs/insects/brooks/stages.js'
import {motion as spoonwing} from '../src/packs/insects/silks/spoonwing/motion.js'
import {motion as hawkmoth} from '../src/packs/insects/silks/hawkmoth/motion.js'
import {motion as mayfly} from '../src/packs/insects/silks/mayfly/motion.js'
import {actor,motion} from '../src/packs/insects/silks/termite/stage.js'
import {release,fallTime} from '../src/packs/insects/silks/termite/hinges.js'
import {motion as strider,strokes} from '../src/packs/insects/brooks/strider/motion.js'
import {motion as stonefly} from '../src/packs/insects/brooks/stonefly/motion.js'
import {motion as snowflea} from '../src/packs/insects/brooks/snowflea/motion.js'
import {flights} from '../src/packs/insects/brooks/snowflea/path.js'
import {motion as caddisfly} from '../src/packs/insects/brooks/caddisfly/motion.js'
import {grains} from '../src/packs/insects/brooks/caddisfly/path.js'

const seeds=[0,7319,4294967295]
const powers=[.4,1.6]

test('wing beats maintain direction and accelerate through each stroke without sampling aliases at 60 Hz',()=>{
  for(const [name,build] of Object.entries({spoonwing,hawkmoth,mayfly})){
    for(const seed of seeds){
      const sample=build(silks[name].plan(seed))
      let low=Infinity,high=0,phase=sample(0,{}).phase
      for(let i=1;i<=720;i++){
        const next=sample(i/60,{}).phase
        low=Math.min(low,next-phase)
        high=Math.max(high,next-phase)
        phase=next
      }
      assert.ok(low>0&&high<Math.PI&&high>1.2*low,name)
    }
  }
})

test('termite films flutter independently, glide on landing and replay the same curvature after a seek',()=>{
  for(const seed of [...seeds,5222])for(const power of powers){
    const p=silks.termite.plan(seed),sample=motion(p,power)
    const {pose,queen}=actor(p,sample)
    for(const [i,t] of release.entries()){
      const duration=fallTime(i,sample.queen(t,{}).load)
      const wing=pose(t)[i],arc=wing.arc.clone()
      assert.equal(queen.uFilmArc.value[i],wing.arc)
      pose(t+.0001)
      assert.ok(wing.arc.distanceTo(arc)<.003)
      pose(t+.47*duration)
      const moving=wing.arc.clone(),normal=wing.normal.clone()
      pose(t+.69*duration)
      assert.ok(Math.abs(wing.arc.x-moving.x)+Math.abs(wing.arc.y-moving.y)>.01)
      pose(t+.92*duration)
      const glide=wing.mid.clone()
      pose(t+duration)
      const still=wing.mid.clone()
      assert.ok(still.distanceTo(glide)>.004)
      pose(t+duration+1)
      assert.ok(wing.mid.distanceTo(still)<1e-6)
      pose(t+.47*duration)
      assert.deepEqual(wing.arc,moving)
      assert.deepEqual(wing.normal,normal)
    }
  }
})

test('the strider loads the meniscus before peak drive and the stonefly sail trails the gust',()=>{
  for(const seed of seeds)for(const power of powers){
    const p=brooks.strider.plan(seed),row=strider(p,power)
    for(const [at] of strokes){
      const loaded=row(at-.14/p.rhythm,{}),drive=row(at+.02/p.rhythm,{})
      assert.ok(loaded.press>.9*drive.press&&loaded.thrust<.2*drive.thrust)
      assert.ok(drive.speed>loaded.speed)
    }
    const sail=stonefly(brooks.stonefly.plan(seed),power)
    const gust=sail(6.3,{}),lull=sail(7.64,{})
    assert.ok(gust.pressure>1.6*lull.pressure&&gust.flex>lull.flex)
    assert.ok(sail(6.48,{}).speed>gust.speed)
  }
})

test('both snow jumps trim nose-down before the toe contact, then compress on impact',()=>{
  for(const seed of seeds)for(const power of powers){
    const {sample}=snowflea(brooks.snowflea.plan(seed),power)
    for(const [start,end] of flights){
      const quarter=(end-start)*.25
      assert.ok(sample(start+quarter,{}).pitch>sample(end-quarter,{}).pitch+.17)
      assert.equal(sample(end-.01,{}).thump,0)
      assert.ok(sample(end+.07,{}).thump>.5)
      assert.ok(sample(end+.44,{}).thump<.01)
    }
  }
})

test('the larva pinches at pickup and fastening, loading its case more gradually than its jaw',()=>{
  for(const seed of seeds)for(const power of powers){
    const {sample}=caddisfly(brooks.caddisfly.plan(seed),power)
    for(const {pick,hit} of grains){
      const turn=t=>{const f:{press?:number,shellX?:number,rock?:number}={};sample(t,f);return f}
      const lift=turn(pick),move=turn(pick+.46),set=turn(hit+.07)
      assert.ok(lift.press>move.press&&set.press>move.press)
      assert.ok(set.shellX>lift.shellX+.04)
      assert.ok(Math.abs(turn(hit+.13).rock-turn(hit).rock)>.01)
      assert.deepEqual(turn(pick),lift)
    }
  }
})
