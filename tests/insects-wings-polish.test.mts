import test from 'node:test'
import assert from 'node:assert/strict'
import {forms} from '../src/packs/insects/runtime.js'
import {flight as worker} from '../src/packs/insects/bee/flight.js'
import {foraging} from '../src/packs/insects/apids/actions.js'
import {flight as crossing} from '../src/packs/insects/hornet/motion.js'
import {lift,skim} from '../src/packs/insects/hornet/score.js'
import {studyOf} from '../src/packs/insects/wasps/actions.js'
import {flight} from '../src/packs/insects/veils/motion.js'
import {rig} from '../src/packs/insects/veils/rig.js'
import {cues} from '../src/packs/insects/veils/scores.js'

const seeds=[0,11,87,4294967295]

function launch(sample){
  const at=sample.timing.lift
  const frames=Array.from({length:121},(_,i)=>sample(at+i/120,{}))
  const effort=frames.reduce((sum,f)=>sum+f.effort,0)/frames.length
  const swing=Math.max(...frames.map(f=>f.leg))
  const cycles=(frames.at(-1).phase-frames[0].phase)/(2*Math.PI)
  return {effort,swing,cycles}
}

test('loaded pollinators widen their stroke and only full baskets pull the hind legs back',()=>{
  for(const form of ['honeybee','bumblebee','masonbee','carpenter'])for(const seed of seeds){
    const p=forms[form].plan(seed),visit=form==='honeybee'?worker:foraging(form)
    const light=launch(visit({...p,load:.32})),heavy=launch(visit({...p,load:1.04}))
    assert.ok(heavy.effort-light.effort>.09,form)
    assert.ok(Math.abs(heavy.cycles/light.cycles-1)<.05,form)
    if(form==='honeybee'||form==='bumblebee')assert.ok(heavy.swing>light.swing+.044,form)
    else assert.ok(heavy.swing<light.swing+.044,form)
  }
})

test('the last push from the reed accelerates the thorax before it turns over the pond',()=>{
  for(const form of ['hornet','asianhornet','yellowjacket','paperwasp'])for(const seed of seeds){
    const study=form==='hornet'?undefined:studyOf(form)
    const at=study?.lift??lift,hit=study?.skim??skim
    for(const power of [.4,1.6]){
      const sample=crossing(forms[form].plan(seed),power,study)
      const speed=(a,b)=>(sample(at+b,{}).y-sample(at+a,{}).y)/(b-a)
      assert.ok(speed(.05,.13)>1.45*speed(0,.05),form)
      const bank=sample(at+.36,{})
      assert.ok(bank.brake>1&&bank.drive>.99,form)
      assert.ok(sample(hit,{}).brake>.6,form)
      sample(0,{})
      assert.deepEqual(sample(at+.36,{}),bank)
    }
  }
})

test('the emperor commits to the catch with both pairs pulling together after the hover',()=>{
  const {hit}=cues.emperor
  for(const seed of seeds)for(const power of [.4,1.6]){
    const sample=flight('emperor',forms.emperor.plan(seed),power)
    const travel=t=>{
      const a=sample(t,{}),b=sample(t+.15,{})
      return Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)
    }
    assert.ok(travel(hit-.21)>7*travel(hit-1.33))
    assert.ok(sample(hit-.19,{}).beat<.4)
    assert.ok(sample(hit-1.26,{}).beat>2.65)
  }
})

function wingPose(form,seed,power){
  const p=forms[form].plan(seed)
  const {pose,uniforms:{uAxis}}=rig(form,p,flight(form,p,power))
  return t=>{
    const f=pose(t)
    return {drive:f.drive,front:uAxis.value[0].clone(),hind:uAxis.value[2].clone()}
  }
}

test('the standing fan opens in sequence and the demoiselle coasts over the next crest',()=>{
  for(const seed of seeds)for(const power of [.4,1.6]){
    const pose=wingPose('demoiselle',seed,power)
    const frames=Array.from({length:60},(_,i)=>pose(4.8+i/120))
    const peak=wing=>frames.reduce((best,f,i)=>f[wing].y>frames[best][wing].y?i:best,0)
    const delay=(peak('hind')-peak('front'))/120
    assert.ok(delay>.06&&delay<.14)
    const open=pose(5.07)
    assert.ok(open.hind.x-open.front.x>.8)
    assert.ok(pose(9.49).drive<.65&&pose(9.85).drive>.95)
    assert.deepEqual(pose(5.07),open)
  }
})

test('the lacewing raises its forewings above the silk and settles before departure',()=>{
  for(const seed of seeds)for(const power of [.4,1.6]){
    const pose=wingPose('lacewing',seed,power)
    const touch=pose(cues.lacewing.hit+.08),draw=pose(6.52),rest=pose(7.02)
    assert.equal(draw.drive,0)
    assert.ok(draw.front.y>touch.front.y+.07)
    assert.ok(draw.front.y>draw.hind.y+.05)
    assert.ok(rest.front.y<touch.front.y)
    assert.deepEqual(pose(6.52),draw)
  }
})
