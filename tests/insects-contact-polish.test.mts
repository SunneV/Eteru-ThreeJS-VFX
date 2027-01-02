import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {detailOf} from '../src/core/formKit/recipe.js'
import {hunt} from '../src/packs/insects/mimics/mantis/motion.js'
import * as orchid from '../src/packs/insects/mimics/mantis/score.js'
import {pace,plant} from '../src/packs/insects/mimics/leafinsect/motion.js'
import * as leaf from '../src/packs/insects/mimics/leafinsect/score.js'
import * as earwig from '../src/packs/insects/burrows/earwig/motion.js'
import {land} from '../src/packs/insects/burrows/earwig/score.js'
import * as ant from '../src/packs/insects/burrows/leafcutter/motion.js'
import {lift} from '../src/packs/insects/burrows/leafcutter/score.js'
import * as scarab from '../src/packs/insects/burrows/scarab/motion.js'
import {sink} from '../src/packs/insects/burrows/scarab/score.js'
import * as cricket from '../src/packs/insects/burrows/molecricket/motion.js'
import {hit} from '../src/packs/insects/burrows/molecricket/score.js'
import * as spinner from '../src/packs/insects/spinners/webspinner/score.js'
import {spin} from '../src/packs/insects/spinners/webspinner/motion.js'
import {threads} from '../src/packs/insects/spinners/webspinner/threads.js'
import * as glowworm from '../src/packs/insects/spinners/glowworm/score.js'
import {pull,rig} from '../src/packs/insects/spinners/glowworm/motion.js'

const samples=[[0,.4],[11,1.6],[4294967295,1.6]]

test('the first positions of the spinner and mantis do not kick their secondary joints',()=>{
  for(const [seed,power] of [...samples,[5220,1],[5208,1]]){
    const weaving=spin(spinner.plan(seed),power),waiting=hunt(orchid.plan(seed),power)
    for(let i=0;i<60;i++){
      const t=i/120
      assert.ok(Math.abs(weaving(t,{}).bend)<.35)
      if(i<5)assert.ok(Math.abs(waiting(t,{}).wind)<.046)
    }
  }
})

test('the mantis loads the hind pair and follows through past the centre of its stance',()=>{
  for(const [seed,power] of [...samples,[5208,1]]){
    const at=hunt(orchid.plan(seed),power),t=orchid.hit
    const load=at(t-.29,{}),catchPose=at(t,{}),recover=at(t+.36,{})
    assert.ok(catchPose.x-load.x>.46)
    assert.ok(catchPose.x-recover.x>.22)
    assert.ok(catchPose.stem<load.stem)
  }
})

test('the loaded edge of the young leaf yields after contact and springs back',()=>{
  for(const [seed,power] of [...samples,[5210,1]]){
    const at=pace(leaf.plan(seed),power)
    const drop=dt=>{
      const f=at(leaf.hit+dt,{})
      const x=1.89
      return plant(x,-.29,f)-plant(x,.29,f)
    }
    assert.ok(Math.abs(drop(-.05))<1e-5)
    assert.ok(drop(.189)>.018)
    assert.ok(drop(.189)>drop(.43))
  }
})

test('the earwig flares before landing and unloads the wing after its feet take over',()=>{
  for(const [seed,power] of [...samples,[5211,1]]){
    const at=earwig.motion(earwig.plan(seed),power)
    const brake=at(land-.22,{}),stand=at(land+.12,{})
    assert.ok(brake.flare>.82&&brake.pitch>stand.pitch)
    assert.ok(Math.abs(stand.flare)<.16&&stand.leg===0)
  }
})

test('the ant braces against the crescent and the far tip overtakes the hinge on release',()=>{
  for(const [seed,power] of [...samples,[5214,1]]){
    const at=ant.motion(ant.plan(seed),power)
    const heave=at(lift+.16,{}),settle=at(lift+.79,{})
    assert.ok(heave.load>.16&&heave.bend<-.02)
    assert.ok(settle.load<0&&settle.bend>heave.bend&&settle.lean>1.5)
  }
})

test('the beetle recoils after the sphere stalls and settles with the sphere still planted',()=>{
  for(const [seed,power] of [...samples,[5215,1]]){
    const at=scarab.motion(scarab.plan(seed),power)
    const lean=at(sink-.08,{}),recoil=at(sink+.088,{}),still=at(sink+.43,{})
    assert.ok(recoil.x-lean.x>.075&&recoil.grip<lean.grip)
    assert.equal(still.bx,recoil.bx)
    assert.ok(still.grip>recoil.grip)
  }
})

test('the cricket drives down into the soil before the opened passage lets it advance',()=>{
  for(const [seed,power] of [...samples,[5217,1]]){
    const at=cricket.motion(cricket.plan(seed),power)
    const load=at(hit-.08,{}),dig=at(hit+.088,{}),recover=at(hit+.223,{})
    assert.ok(dig.x-load.x>.21&&dig.y<load.y-.07)
    assert.ok(recover.x<dig.x-.057&&recover.y>dig.y+.051)
    assert.ok(recover.face>dig.face)
  }
})

test('webspinner silk varies in thickness without losing its curved cross sections',()=>{
  const p=spinner.plan(5220),path=spin(p,1)
  for(const lod of [0,1,2]){
    const d=detailOf({lod}),sides=d.pick(6,5,4),mesh=threads(d,p,path)
    const {position}=mesh.attributes,a=new Vector3(),centre=new Vector3()
    let min=Infinity,max=0
    for(let i=0;i<position.count;i+=sides){
      centre.set(0,0,0)
      for(let j=0;j<sides;j++)centre.add(a.fromBufferAttribute(position,i+j))
      const radius=centre.multiplyScalar(1/sides).distanceTo(a)
      min=Math.min(min,radius)
      max=Math.max(max,radius)
    }
    mesh.dispose()
    assert.ok(min>.001&&max>2*min)
  }
})

test('the first hauling grip propagates from the throat to the luminous tail in order',()=>{
  for(const [seed,power] of [...samples,[5223,1]]){
    const p=glowworm.plan(seed),actor=rig(p,pull(p,power))
    const {uMuscles}=actor.uniforms
    const when=[0,0,0,0],peaks=[0,0,0,0]
    for(let i=0;i<140;i++){
      const t=6.83+i/120
      actor.pose(t)
      for(let j=0;j<4;j++){
        const drive=uMuscles.value.getComponent(j)
        if(drive>peaks[j]){peaks[j]=drive;when[j]=t}
      }
    }
    assert.ok(peaks.every(v=>v>.35))
    for(let i=0;i<3;i++)assert.ok(when[i]-when[i+1]>.032)
    actor.pose(7.5)
    const state=uMuscles.value.clone()
    actor.pose(2.2)
    actor.pose(7.5)
    assert.deepEqual(uMuscles.value,state)
  }
})
