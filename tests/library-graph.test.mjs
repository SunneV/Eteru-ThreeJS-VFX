import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {readFileSync} from 'node:fs'
import '../src/kinds.js'
import {BLOCK_BY_ID} from '../src/blocks/catalog.js'
import {byId,effects} from '../src/catalog/collection.js'
import {sourceFor} from '../src/catalog/groups.js'
import {breakdownOf,buildLibraryGraph,buildSoloPartDocument} from '../src/catalog/breakdown.js'
import {validate as validateDocument} from '../src/core/document/validate.js'
import {createLibrary} from '../src/ui/library.js'
import {defaultState} from '../src/api/state.js'

test('Meteors (bolide #4601) breaks down into valid soloable sub-effect blocks and collapses 40 variants into 8 archetypes',()=>{
  const meteor=byId.get(4601)
  assert.ok(meteor)
  assert.equal(meteor.kind,'bolide')
  const bd=breakdownOf(meteor)
  assert.equal(bd.isComplex,true)
  assert.equal(bd.components.length,6)
  for(const part of bd.components){
    assert.ok(BLOCK_BY_ID[part.blockId],`Unknown block ${part.blockId}`)
    const solo=buildSoloPartDocument(meteor,part.partId)
    assert.equal(solo.mode,'block')
    const check=validateDocument(solo.doc)
    assert.equal(check.ok,true,`Invalid solo doc for ${part.partId}: ${JSON.stringify(check.errors)}`)
    assert.deepEqual(solo.doc.palette,meteor.colors)
  }

  const allMeteors=sourceFor('bolide')
  assert.equal(allMeteors.length,40)
  const graph=buildLibraryGraph(allMeteors)
  assert.ok(graph.systemRoot)
  assert.equal(graph.families.length,8)
  const totalVariants=graph.families.reduce((n,f)=>n+f.variants.length,0)
  assert.equal(totalVariants,40)
})

test('Multi-mod composition presets expose base layer, every mod layer, and underlying blocks',()=>{
  const multi=effects.find(e=>e.mods?.length>=2)
  assert.ok(multi,'Expected at least one multi-mod preset in catalog')
  const bd=breakdownOf(multi)
  assert.equal(bd.components[0].previewMode,'base')
  const modParts=bd.components.filter(c=>c.previewMode==='mod')
  assert.equal(modParts.length,multi.mods.length)
  const baseSolo=buildSoloPartDocument(multi,'base')
  assert.equal(baseSolo.mode,'preset-layer')
  assert.equal(baseSolo.main,true)
  assert.deepEqual(baseSolo.mods,[])
  const modSolo=buildSoloPartDocument(multi,modParts[0].partId)
  assert.equal(modSolo.mode,'preset-layer')
  assert.equal(modSolo.main,false)
  assert.deepEqual(modSolo.mods,[multi.mods[0]])
})

test('Every effect in catalog yields a valid component breakdown and solo part doc',()=>{
  for(const e of effects){
    const bd=breakdownOf(e)
    assert.ok(bd.components.length>=2,`Effect #${e.id} missing breakdown`)
    const firstBlock=bd.components.find(c=>c.previewMode==='block')
    if(firstBlock){
      const solo=buildSoloPartDocument(e,firstBlock.partId)
      const check=validateDocument(solo.doc)
      assert.equal(check.ok,true,`#${e.id} (${e.kind}) failed solo doc validation: ${JSON.stringify(check.errors)}`)
    }
  }
})

test('createLibrary Graph View expands Meteors family into sub-effects, Tier 3 params, and solo actions',()=>{
  const {window,document}=parseHTML(readFileSync('index.html','utf8'))
  Object.assign(globalThis,{window,document,innerWidth:1280,innerHeight:800})
  const dialog=document.querySelector('#dialog')
  const btn=(a,html,tip='',cls='',attrs='')=>`<button type="button" class="${cls}" data-act="${a}" title="${tip}" ${attrs}>${html}</button>`
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const showModal=(kind,title,art,body)=>{
    dialog.innerHTML=`<header><h2>${title}</h2><span class="count"></span></header><div class="body">${body}</div>`
  }
  const st=defaultState(4601)
  const lib=createLibrary({
    dialog,
    btn,
    showModal,
    getCurrent:()=>({state:st,fav:new Set(),recent:[]}),
    esc,
    artFor:()=>'fire'
  })
  lib.catalog(false)
  assert.equal(lib.getViewMode(),'list')
  lib.action('browse','bolide')
  assert.equal(lib.getViewMode(),'graph')
  assert.ok(dialog.querySelector('.graphSystemRoot'),'Expected unified Meteors system root')
  assert.equal(dialog.querySelectorAll('.graphFamily').length,8)
  lib.action('libExpandFam','bolide-school:0',undefined,'bolide-school:0')
  const firstFam=dialog.querySelector('[data-fam-key="bolide-school:0"]')
  assert.ok(firstFam.classList.contains('open'))
  assert.equal(firstFam.querySelectorAll('.graphPartCard').length,6)
  lib.action('libExpandPart','4601','stage:core','4601:stage:core')
  const updatedFam=dialog.querySelector('[data-fam-key="bolide-school:0"]')
  assert.ok(updatedFam.querySelector('.graphPartDetail'))
  assert.ok(updatedFam.querySelector('[data-act="inspectPart:4601:stage:core"]'))
})
