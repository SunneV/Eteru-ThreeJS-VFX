import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {attackLibrary} from '../src/ui/attackLibrary.js'
import {barrierLibrary} from '../src/ui/barrierLibrary.js'
import {combatCatalog} from '../src/combat/catalog.js'
import {barrierCatalog} from '../src/combat/barrierCatalog.js'
import {combatConfig} from '../src/combat/plan.js'

function setup(make,applied){
  const {document,window}=parseHTML('<html><body><main></main></body></html>')
  Object.assign(globalThis,{document,window})
  const get=selector=>document.querySelector(selector)
  const library=make(get('main'),(...args)=>applied.push(args),()=>{})
  const dialog=get('dialog')
  dialog.showModal=()=>{dialog.open=true}
  dialog.close=()=>{dialog.open=false}
  library.show(combatConfig({type:'beam'}))
  const search=query=>{
    get('input').value=query
    get('input').dispatchEvent(new window.Event('input',{bubbles:true}))
  }
  return {library,get,search}
}

test('attack favorites, power and search preserve cards and the selected recipe',t=>{
  const applied=[],{library,get,search}=setup(attackLibrary,applied)
  t.after(()=>library.dispose())
  const cards=[...document.querySelectorAll('.acGrid article')]
  assert.equal(cards.length,combatCatalog.length)
  for(const [index,entry] of combatCatalog.entries()){
    const card=cards[index]
    assert.equal(card.querySelector('b').textContent,entry.title)
    assert.equal(card.querySelector('p').textContent,entry.summary)
    assert.equal(card.querySelector('img').getAttribute('src'),'./assets/stills/attacks/'+entry.id+'.png')
    assert.equal(card.querySelector<HTMLElement>('.acStill').dataset.play,entry.id)
  }
  const favorite=get('[data-star]')
  favorite.click()
  assert.equal(favorite.getAttribute('aria-pressed'),'true')
  assert.equal(get('[data-star]'),favorite)
  get('[data-power="heavy"]').click()
  assert.equal(get('.acGrid article'),cards[0])
  get('[data-stars]').click()
  assert.equal(library.size,1)
  assert.equal(get('[data-star]'),favorite)
  search('no-such-attack-865')
  assert.equal(library.size,0)
  get('[data-clear]').click()
  assert.equal(library.size,combatCatalog.length)
  get('[data-apply]').click()
  assert.equal(library.open,false)
  assert.deepEqual(applied,[[combatCatalog[0],true,'heavy']])
})

test('barrier cards keep matching nodes across filters and report the active scope',t=>{
  const applied=[],{library,get,search}=setup(barrierLibrary,applied)
  t.after(()=>library.dispose())
  const cards=[...document.querySelectorAll('.acGrid [data-shield]')]
  assert.equal(cards.length,barrierCatalog.length)
  for(const [index,entry] of barrierCatalog.entries()){
    assert.equal(cards[index].querySelector('b').textContent,entry.name)
    assert.equal((cards[index] as HTMLElement).dataset.shield,String(entry.id))
    assert.ok(cards[index].querySelector('i').style.background.includes(entry.colors[0]))
  }
  const first=barrierCatalog[0]
  get('[data-scope="ward"]').click()
  search('#'+first.id)
  assert.equal(get('[data-shield]'),cards[0])
  ;(cards[0] as HTMLElement).click()
  assert.equal(library.open,false)
  assert.equal(applied.length,1)
  assert.equal(applied[0][0].id,first.id)
  assert.equal(applied[0][1],'ward')
  library.dispose()
  assert.equal(get('dialog'),null)
})
