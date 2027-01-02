import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {variants,combatConfig,elements} from '../src/combat/plan.js'
import {createCombat} from '../src/combat/runtime.js'
import {combatPage} from '../src/ui/combatStudio.js'
import {paletteMarkup,expandPalette,palettes} from '../src/ui/paletteEditor.js'
import {manualControlEnabled} from '../src/ui/practice.js'

test('both editors share the same wheel, harmonies and presets. Practice is disabled',()=>{
  assert.equal(manualControlEnabled,false)
  const parse=html=>parseHTML('<html><body>'+html+'</body></html>').document
  for(const doc of [parse(paletteMarkup(palettes[1])),...Object.keys(elements).map(skin=>parse(combatPage(combatConfig({skin}),3)))]){
    assert.equal(doc.querySelectorAll('.paletteDisk').length,1)
    assert.equal(doc.querySelectorAll('[data-chord]').length,5)
    assert.equal(doc.querySelectorAll('[data-scheme]').length,6)
    assert.equal(doc.querySelectorAll('select').length,0)
    const n=doc.querySelectorAll('[data-channel]').length
    assert.equal(doc.querySelectorAll('.palettePins i').length,n)
    for(const preset of palettes){
      const p=expandPalette(preset,n)
      assert.equal(p.length,n)
      assert.deepEqual(p.slice(0,3),preset)
    }
  }
})

test('all attack variants remain seekable and use live palette changes without replacing the fight',()=>{
  for(const [type,options] of Object.entries(variants))for(const variant of Object.keys(options)){
    const c=combatConfig({type,variant,count:2,seed:311,aim:'tactical',enemies:3,
      defenses:['guard','shatter','evade'],power:'heavy',skin:'fire'})
    const take=createCombat(c)
    try{
      const events=take.plan.events
      assert.equal(take.plan.config.variant,variant)
      for(const e of events){
        assert.ok(Number.isFinite(e.origin.length()+e.end.length()))
        for(const t of [e.contact+.1,e.launch-.05,(e.launch+e.contact)*.5,e.contact]){
          take.update(t)
          take.group.traverseVisible(obj=>assert.ok(Number.isFinite(obj.position.length()+obj.scale.length()),type+' '+variant+' '+obj.name))
        }
      }
      // The specials keep the old cloud, every other cast is made of spell layers.
      const cloud:RenderNode=take.group.getObjectByName('Spell gather')??take.group.getObjectByName('Energy volume')
      const {uBody:paint=cloud.material.uniforms.body}=cloud.material.uniforms
      const previous=paint.value.getHexString()
      const before=events.map(e=>[...e.end.toArray(),e.contact])
      take.recolor(expandPalette(palettes[1],6))
      assert.notEqual(paint.value.getHexString(),previous)
      take.update(0)
      assert.deepEqual(events.map(e=>[...e.end.toArray(),e.contact]),before)
    }finally{take.dispose()}
  }
})
