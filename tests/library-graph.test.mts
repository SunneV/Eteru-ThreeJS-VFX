import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {readFileSync} from 'node:fs'
import '../src/kinds.js'
import {BLOCK_BY_ID} from '../src/blocks/catalog.js'
import {byId,effects} from '../src/catalog/collection.js'
import {sourceFor,cards,variations,queryCards,filters} from '../src/catalog/groups.js'
import {libraryGroups} from '../src/ui/libraryGroups.js'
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

test('summon subgroups keep portals and shields in their own branches',()=>{
  const {groupNamed,sectionOf}=libraryGroups()
  for(const [id,title] of [[4237,'rytuały'],[867,'portale'],[4510,'bariery'],[3956,'błyskawice'],[3918,'Ice & crystals']] as const){
    const section=groupNamed(title)
    assert.ok(section,title)
    assert.equal(sectionOf(cards.find(e=>e.id===id)),section)
  }
  assert.notEqual(sectionOf(cards.find(e=>e.id===977)),groupNamed('Beams'))
})

test('every published preset remains reachable from exactly one usage subgroup and by ID',()=>{
  const {groups,matches,sectionOf}=libraryGroups()
  const seen=new Set()
  assert.equal(groups.length,9)
  for(const group of groups){
    assert.equal(group.count,cards.filter(e=>matches(e,group)).length)
    assert.equal(group.count,group.children.reduce((sum,c)=>sum+c.count,0))
    for(const child of group.children){
      const inGroup=cards.filter(e=>matches(e,child))
      assert.ok(inGroup.length,child.title)
      assert.equal(inGroup.length,child.count)
      for(const card of inGroup){
        const members=variations(card)
        const opened=buildLibraryGraph([card]).families[0].variants
        assert.equal(opened.length,members.length)
        for(const e of members){
          assert.equal(sectionOf(e),child)
          assert.ok(!seen.has(e.id))
          assert.ok(opened.some(v=>v.id===e.id))
          assert.equal(queryCards(filters(),'#'+e.id)[0],e)
          seen.add(e.id)
        }
      }
    }
  }
  assert.equal(seen.size,effects.length)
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
  assert.equal(dialog.querySelectorAll('.sections [data-section^="use~"]').length,9)
  assert.ok(dialog.querySelector('.sections [data-act="sceneEffects"]'))
  assert.ok(dialog.querySelector('.familyPicker [data-act="sceneEffects"]'))
  assert.ok(dialog.querySelector<HTMLElement>('#libraryFilters').hidden)
  lib.action('filters')
  assert.equal(dialog.querySelector<HTMLElement>('#libraryFilters').hidden,false)
  lib.action('filters')
  const searchLibrary=value=>{
    const input=dialog.querySelector<HTMLInputElement>('#query')
    input.value=value
    input.dispatchEvent(new window.Event('input',{bubbles:true}))
    return lib.currentResults().map(e=>e.id)
  }
  assert.deepEqual(searchLibrary('unarmed').sort(),[264,265])
  assert.deepEqual(searchLibrary('łucznictwo'),searchLibrary('archery'))
  assert.ok(lib.currentResults().length)
  lib.action('browse','use~melee')
  const close=lib.currentResults().length
  assert.ok(close>2)
  lib.action('browse','use~melee~hands')
  assert.deepEqual(lib.currentResults().map(e=>e.id).sort(),[264,265])
  assert.equal(dialog.querySelector<HTMLElement>('.libraryBack').dataset.act,'browse:use~melee')
  assert.deepEqual(searchLibrary('#4601'),[4601])
  lib.action('browse','use~melee')
  assert.equal(lib.currentResults().length,close)
  assert.deepEqual(searchLibrary('#1209'),[1209])
  lib.action('libView','graph')
  assert.ok(dialog.querySelector('.graphNodePreview[data-rep-id="1209"]'))
  lib.action('libView','list')
  assert.deepEqual(searchLibrary('meteor'),[])
  assert.ok(dialog.querySelector('[data-act="browse:everywhere"]'))
  lib.action('browse','everywhere')
  assert.equal(dialog.querySelector<HTMLInputElement>('#query').value,'meteor')
  assert.ok(lib.currentResults().some(e=>e.id===4601))
  lib.action('browse','bolide')
  assert.equal(lib.getViewMode(),'list')
  assert.equal(dialog.querySelector('.graphTree'),null)
  assert.equal(dialog.querySelector('#libListBtn').getAttribute('aria-pressed'),'true')
  lib.action('libView','graph')
  assert.equal(lib.getViewMode(),'graph')
  assert.equal(dialog.querySelector('#libViewBtn').getAttribute('aria-pressed'),'true')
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

  lib.action('libExpandVars','bolide-school:0',undefined,'bolide-school:0')
  assert.equal(dialog.querySelectorAll('[data-fam-key="bolide-school:0"] .graphVarChip').length,0)
  lib.action('libExpandVars','bolide-school:0',undefined,'bolide-school:0')
  assert.equal(dialog.querySelectorAll('[data-fam-key="bolide-school:0"] .graphVarChip').length,5)

  lib.action('libFocus','bolide-school','0','bolide-school:0:4602')
  const focused=dialog.querySelector('[data-fam-key="bolide-school:0"]')
  assert.ok(focused.querySelector('.graphNodePreview[data-act="id:4602"][data-rep-id="4602"]'))
  assert.ok(focused.querySelector('.graphVarSelect[aria-pressed="true"][data-act="libFocus:bolide-school:0:4602"]'))
  assert.ok(focused.querySelector('[data-act="inspectPart:4602:stage:core"]'))
  assert.ok(!focused.querySelector('[data-act="inspectPart:4601:stage:core"]'))
  assert.match(focused.querySelector('.graphBranchLabel').textContent,/#4602/)
  assert.equal(focused.querySelectorAll('.graphTimingTrack').length,6)
  assert.equal(dialog.querySelectorAll('.graphSystemRoot .graphPartList').length,0)
  lib.action('browse','favorites')
  assert.ok(dialog.querySelector('.empty'))
  assert.equal(dialog.querySelector('#libViewBtn').getAttribute('aria-pressed'),'true')
  lib.action('clearFilters')
  assert.ok(dialog.querySelector('.graphTree'))
  lib.action('browse','collections')
  assert.ok(dialog.querySelector('.graphTree'))
  lib.action('series','layout')
  assert.equal(lib.getViewMode(),'list')
  assert.ok(dialog.querySelector('.shelves'))
  lib.action('browse','bolide')
  assert.equal(lib.getViewMode(),'list')
  lib.openGraphFor(4603)
  assert.ok(dialog.querySelector('.graphFamily.open .graphNodePreview[data-rep-id="4603"]'))
  assert.equal(dialog.querySelectorAll('.graphFamily').length,8)
  lib.action('libView','list')
  lib.action('browse','all')
  const last=lib.currentResults().at(-1)
  lib.openGraphFor(last.id)
  assert.ok(dialog.querySelector('.graphFamily.open .graphNodePreview[data-rep-id="'+last.id+'"]'))
  assert.equal(dialog.querySelectorAll('.graphFamily').length,36)
})
