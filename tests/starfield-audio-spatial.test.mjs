import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {classes} from '../src/combat/space/classes.js'
import {battleFor} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {director} from '../src/starfield/camera.js'
import {createMission,initial} from '../src/starfield/mission.js'
import {spatialCue} from '../src/starfield/spatialAudio.js'

function encounter(key='shrike',heading=0){
  const state=initial(campaign({ship:key,ships:[key]}))
  const battle=battleFor(state.save,0),lens=director()
  state.battle=battle
  const [pilot,enemy]=battle.units
  pilot.x=pilot.z=0
  pilot.heading=heading
  enemy.x=32*Math.cos(heading)
  enemy.z=32*Math.sin(heading)
  lens.resize(1920,1080,{x:200,y:0,width:1720,height:1080})
  lens.tactical(battle,1/60,0)
  return {state,battle,lens,pilot,enemy}
}

test('six shield sectors stay on their physical sides as the helm crosses the angle seam',()=>{
  for(const heading of [0,1.48,3.14,-3.14]){
    const {battle,lens}=encounter('shrike',heading)
    const pan=Array.from({length:6},(_,side)=>spatialCue(lens,battle,{type:'hit',target:0,side}).pan)
    for(const i of [1,2])assert.ok(pan[i]>.5)
    for(const i of [4,5])assert.ok(pan[i]<-.5)
    for(const i of [0,3])assert.ok(Math.abs(pan[i])<.08)
  }
})

test('the real muzzle, deflection, camera cut and distance govern a combat cue',()=>{
  const {battle,lens}=encounter('aerie')
  const shot={type:'shot',source:0,weapon:'pulse'}
  const right={x:1,y:0,z:3},left={x:1,y:0,z:-3}
  assert.ok(spatialCue(lens,battle,{...shot,origin:left}).pan<-.2)
  assert.ok(spatialCue(lens,battle,{type:'hit',target:0,origin:left,deflection:right}).pan>.2)
  const camera=new PerspectiveCamera(38,1.6,.1,1000)
  camera.position.set(12,2,0)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const cut={camera,chasing:false}
  const near=spatialCue(cut,battle,{...shot,origin:right})
  const behind=spatialCue(cut,battle,{...shot,origin:{...right,x:19}})
  const far=spatialCue(cut,battle,{...shot,origin:{...right,x:-90},wing:true})
  assert.ok(near.pan<0&&behind.pan<0&&far.pan<0)
  assert.ok(far.power<near.power*.4&&far.mass<near.mass)
})

test('mission sends directional damage, shield energy and hull mass without mutating combat state',()=>{
  const {state,battle,lens,pilot}=encounter('vesper')
  battle.events.push(
    {type:'hit',target:0,side:5,shield:true,absorbed:3},
    {type:'hit',target:0,side:1,damage:30})
  const snapshot=structuredClone(battle)
  const cues=[]
  const audio={play:(name,opts)=>cues.push({name,...opts})}
  createMission({state,audio,stage:{lens}}).advance(0)
  assert.deepEqual(cues.map(c=>c.name),['shield','hull','engine'])
  assert.ok(cues[0].pan<0&&cues[1].pan>0)
  assert.ok(cues[0].power<cues[1].power)
  assert.ok(cues.every(c=>c.mass===classes[pilot.key].mass))
  assert.deepEqual(battle,snapshot)
})
