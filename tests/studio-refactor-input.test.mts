import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {escapeHtml,hexColor} from '../src/ui/dom.js'
import {parseState} from '../src/ui/editorSettings.js'
import {authoredScore} from '../src/catalog/score.js'
import {defaultState} from '../src/api/state.js'
import {createCreativeStudio} from '../src/ui/creativeStudio.js'
import {combatPage} from '../src/ui/combatStudio.js'
import {combatConfig} from '../src/combat/plan.js'

const label='Sun & Moon <glass> "lamp" \'disc\''
const invalid='bad" data-unexpected="yes'

test('HTML content and both kinds of attribute quotes round-trip without creating markup',()=>{
  const text=escapeHtml(label)
  const {document}=parseHTML(`<button title="${text}" aria-label='${text}'>${text}</button>`)
  const button=document.querySelector('button')
  assert.equal(button.textContent,label)
  assert.equal(button.title,label)
  assert.equal(button.getAttribute('aria-label'),label)
  assert.equal(button.children.length,0)
  assert.equal(escapeHtml(null),'')
  assert.equal(hexColor('#ab02F0'),'#ab02F0')
  for(const value of [invalid,'red','#abc','#aaaaaa;opacity:0','#aabbcc00',undefined,['#ffaa00']])
    assert.equal(hexColor(value),'#000000')
})

test('imported colors and phase timing pairs are isolated from the caller',()=>{
  const source=defaultState(4767)
  const timing=authoredScore(source).slice(1).map(({start})=>[start,start])
  assert.ok(timing.length>0)
  source.phaseTiming=timing
  const loaded=parseState(source)
  assert.deepEqual(loaded.colors,source.colors)
  assert.deepEqual(loaded.phaseTiming,timing)
  source.phaseTiming[0][1]=.9999
  source.colors[0]='#fedcba'
  assert.notEqual(loaded.colors[0],source.colors[0])
  assert.notEqual(loaded.phaseTiming[0][1],source.phaseTiming[0][1])
})

test('creative inspector keeps layer names, marker names and colors inside their controls',()=>{
  const {window,document}=parseHTML('<html><body><main><canvas id="view"></canvas></main></body></html>')
  Object.assign(globalThis,{window,document,innerWidth:1280,innerHeight:900})
  const raw={level:'composition',name:label,duration:4,layers:[{as:label,effect:{palette:[invalid,'#105090','#336677']}}],
    beats:[{id:invalid,at:.2,label}],palette:[invalid,'#105090','#aaffff']}
  const studio=createCreativeStudio({
    stageEl:document.querySelector('main'),getStage:()=>null,getTime:()=>0,
    getState:()=>defaultState(),getDoc:()=>({raw}),getDuration:()=>raw.duration
  })
  try{
    studio.setActive(true)
    assert.equal(document.querySelector<HTMLElement>('.crLayerPill').dataset.cr,'selectLayer:'+label)
    document.querySelector<HTMLElement>('[data-cr="tab:color"]').click()
    assert.equal(document.querySelector('[data-unexpected]'),null)
    assert.match(document.querySelector('.crMasterGradient').getAttribute('style'),/#000000, #105090, #aaffff/)
    assert.equal(document.querySelector<HTMLInputElement>('[data-cr-field="layerColor:0"]').value,'#000000')
    document.querySelector<HTMLElement>('[data-cr="tab:director"]').click()
    assert.equal(document.querySelector('[data-unexpected]'),null)
    assert.equal(document.querySelector<HTMLInputElement>('[data-cr-field="docName"]').value,label)
    assert.equal(document.querySelector<HTMLInputElement>('[aria-label="Marker name"]').value,label)
  }finally{studio.dispose()}
})

test('combat palette controls sanitize invalid swatches and retain valid colors',()=>{
  const c=combatConfig({type:'slash'})
  c.colors=[invalid,'#105090','#aaffff']
  const {document}=parseHTML(combatPage(c,3))
  assert.equal(document.querySelector('[data-unexpected]'),null)
  assert.equal(document.querySelector<HTMLInputElement>('[data-channel="0"]').value,'#000000')
  assert.equal(document.querySelector<HTMLInputElement>('[data-channel="1"]').value,'#105090')
})
