import test from 'node:test'
import assert from 'node:assert/strict'
import {atelierBevyFiles} from '../src/export/ports/atelierBevy.js'
import {trackSamples} from '../src/export/ports/atelierTracks.js'
import {saveSheet} from '../src/export/files.js'

const layer=as=>({as,effect:{level:'effect',render:{kind:'flame',params:{turbulence:0}}}})
function read(doc){
  const files=atelierBevyFiles(doc)
  const data=name=>files.find(f=>f.name==='AtelierBevy/'+name).data
  return {manifest:JSON.parse(data('creative_recipe.json')),rust:data('spawn_creative_vfx.rs'),data}
}
test('more than four layers produce multiple complete stacks without changing the primary stack',()=>{
  const doc={level:'composition',layers:Array.from({length:9},(_,i)=>layer('layer'+i))}
  const first=read({...doc,layers:doc.layers.slice(0,4)})
  const {manifest,data}=read(doc)
  assert.equal(first.data('effect_stack.ron'),data('effect_stack.ron'))
  assert.equal(manifest.stacks.length,3)
  assert.match(manifest.warnings.join(' '),/9 layers are split/)
  assert.equal(data('effect_stack_2.ron').match(/LayerSlot\(/g).length,4)
  assert.equal(data('effect_stack_3.ron').match(/LayerSlot\(/g).length,1)
})
test('nested slots keep individual names, windows and array counts, and Rust comments stay on one line',()=>{
  const inner={level:'composition',layers:[{...layer('a\nb'),at:[.25,.75],array:{count:3,pattern:'ring'}},layer('c')]}
  const doc={name:'Name\nfn injected() {}',level:'composition',layers:[{as:'group',at:[.25,.75],composition:inner}]}
  const {manifest,rust}=read(doc)
  assert.equal(manifest.emitterCount,4)
  assert.deepEqual(manifest.layers[0].at,[.375,.625])
  assert.equal(manifest.layers[1].as,'group.c')
  assert.doesNotMatch(rust,/\nfn injected|\nb_|\nb \(/)
  assert.match(rust,/ParticleEmitter::stack\(stack\)/)
  assert.match(rust,/spawn_creative_vfx_limited/)
  assert.match(rust,/slot.recipe.turbulence = 0.0;/)
})
test('RGB shorthand expands to the same linear color, invalid hex fails visibly',()=>{
  const ron=color=>read({...layer('a').effect,palette:[color,'#123',color]}).data('effect_stack.ron')
  assert.equal(ron('#Aa3'),ron('#AAaa33'))
  assert.throws(()=>ron('#ff00gh'),/palette/)
})
test('exported sampled tracks use editor easing, orbit, spline and envelope values',()=>{
  const slot={at:[0,1],position:[0,0,0],rotation:[0,0,0],speed:1,envelope:{fadeIn:.25}}
  const orbit=trackSamples({...slot,motion:{mode:'orbit',turns:1,ease:'linear'}},2)
  assert.equal(orbit.length,121)
  assert.equal(orbit[0][8],0)
  assert.equal(orbit[15][8],.5)
  assert.equal(orbit[30][2],2)
  assert.equal(orbit[60][0],-2)
  const spline=trackSamples({...slot,motion:{mode:'spline',points:[[0,0,0],[1,1,1],[0,2,2]]}},20)
  assert.equal(spline.length,241)
  assert.deepEqual(spline[120].slice(0,3),[1,1,1])
})
test('sampled rotations near a mathematical constant keep their serialized value',()=>{
  const {rust}=read({level:'composition',layers:[{...layer('spline'),
    motion:{mode:'spline',points:[[0,0,0],[1,1,1],[0,2,2]]}}]})
  assert.match(rust,/-0\.7854, /)
  assert.doesNotMatch(rust,/FRAC_PI_4/)
})
test('native export explains non-uniform transforms and the default preview for empty groups',()=>{
  const muted=read({level:'composition',layers:[{...layer('silent'),mute:true}]})
  assert.match(muted.manifest.warnings.join(' '),/no active effect layers/)
  const scaled=read({level:'composition',layers:[{...layer('tall'),transform:{scale:[1,3,1]}}]})
  assert.match(scaled.manifest.warnings.join(' '),/Non-uniform scale/)
  assert.match(scaled.data('README.md'),/update_creative_vfx/)
  assert.match(scaled.data('README.md'),/spawn_creative_vfx_limited/)
})
test('a missing canvas context fails before the first capture',async t=>{
  const original=globalThis.document
  t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original})
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>null})}})
  await assert.rejects(saveSheet({},null,0,()=>assert.fail('unexpected capture')),/2D context/)
})
