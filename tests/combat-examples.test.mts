import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {combatExamples,exampleMarkup} from '../src/ui/combatExamples.js'
import {attacks,combatConfig,planCombat,variants} from '../src/combat/plan.js'
import {combatLink,readCombat} from '../src/combat/links.js'
import {applyBarriers} from '../src/combat/defenses.js'

const fight=id=>applyBarriers(planCombat(combatExamples.find(x=>x.id===id).config))

test('Twelve reusable fight plans cover each weapon and retain their settings in a share link',()=>{
  assert.equal(combatExamples.length,12)
  assert.equal(new Set(combatExamples.map(e=>e.id)).size,12)
  assert.deepEqual(new Set(combatExamples.map(e=>e.config.type)),new Set(Object.keys(attacks)))
  for(const {id,config} of combatExamples){
    assert.ok(Object.hasOwn(variants[config.type],config.variant),id)
    assert.deepEqual(config,combatConfig(config),id)
    assert.deepEqual(readCombat(new URLSearchParams(combatLink(config))),config,id)
    const p=fight(id)
    assert.deepEqual(p,fight(id),id)
    assert.ok(p.events.every(e=>e.launch<=e.contact&&e.contact+e.hold<=p.duration),id)
    assert.equal(new Set(p.events.map(e=>e.target)).size,config.enemies,id)
  }
})

test('Guard breaks, tactical follow-ups and changes of target match the original descriptions',()=>{
  const cut=fight('third-cut')
  assert.deepEqual(cut.events.map(e=>e.defense),['ward','ward','hit'])
  assert.equal(cut.events[1].barrier.breaks,true)
  assert.equal(cut.config.impact,'launch')
  assert.deepEqual(fight('crosswind').events.map(e=>e.defense),['guard','evade','hit'])
  const beam=fight('sunbreak')
  assert.deepEqual(beam.events.map(e=>e.target),[1,1,0])
  assert.equal(beam.events[0].barrier.breaks,true)
  assert.equal(beam.events[1].defense,'hit')
  assert.deepEqual(fight('last-ember').events.map(e=>e.barrier.breaks),[false,false,true])
  const rain=fight('whiteout')
  assert.equal(rain.events.length,12)
  for(const enemy of rain.enemies)assert.equal(rain.events.filter(e=>e.target===enemy.i).length,3)
  assert.deepEqual(fight('moonstep').events.map(e=>e.defense),['evade','hit','evade','hit'])
  const siege=fight('siege')
  assert.equal(siege.events.length,6)
  assert.deepEqual(siege.events.filter(e=>e.barrier?.breaks).map(e=>e.target),[0,1])
  assert.equal(siege.events[4].defense,'hit')
})

test('Multi-target plans preserve chain order, camera, beam sweep and group defense settings',()=>{
  const arc=fight('storm-relay')
  assert.equal(arc.config.variant,'chain')
  assert.equal(arc.events.length,4)
  assert.ok(arc.events.slice(1).every((e,i)=>e.launch>arc.events[i].contact))
  const meteor=fight('skyfall')
  assert.equal(meteor.config.variant,'cataclysm')
  assert.equal(meteor.config.camera,'cinema')
  assert.equal(meteor.events.length,4)
  assert.equal(new Set(meteor.events.map(e=>e.contact)).size,1)
  const beam=fight('horizon')
  assert.equal(beam.config.variant,'sweep')
  assert.deepEqual(beam.events.map(e=>e.target),[0,1,2,3])
  const rain=fight('last-stand')
  assert.equal(rain.config.protector,2)
  assert.equal(rain.config.fortitude,12)
  assert.equal(rain.events.length,20)
})

test('Plan cards expose icons and descriptions, and select only the exact active configuration',()=>{
  const render=c=>parseHTML('<main>'+exampleMarkup(c)+'</main>').document
  for(const entry of combatExamples){
    const doc=render(entry.config)
    assert.equal(doc.querySelectorAll('button[data-battle^="example:"]').length,12)
    assert.equal(doc.querySelectorAll('button[aria-pressed="true"]').length,1)
    const pick=doc.querySelector<HTMLElement>('button[aria-pressed="true"]')
    assert.equal(pick.dataset.battle,'example:'+entry.id)
    assert.ok(pick.querySelector('svg path'))
    assert.ok(pick.title.includes(entry.description))
    assert.equal(doc.querySelector('.cbHint').textContent,entry.description)
    assert.equal(pick.getAttribute('aria-description'),entry.description)
    assert.ok(pick.textContent.includes(entry.name))
    assert.equal(doc.querySelector('select'),null)
    assert.equal(render({...entry.config,seed:0}).querySelector('[aria-pressed=true]'),null)
  }
})
