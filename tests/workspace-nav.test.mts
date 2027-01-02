import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {workspaceNav,sceneLooks} from '../src/ui/workspaceNav.js'
import {createSceneCatalog} from '../src/ui/sceneCatalog.js'
import {looks} from '../src/engine/looks.js'
import {SCENES} from '../src/catalog/scenes.js'

test('Workspace navigation keeps Library and Random in the same order with one active tab',()=>{
  for(const key of ['effects','context','scenes','creative']){
    const {document}=parseHTML(workspaceNav(key))
    const tabs=[...document.querySelectorAll<HTMLElement>('.wsTabs [data-act^="switch:"]')]
    assert.deepEqual(tabs.map(b=>b.textContent),['Creative','VFX','Combat','Scenes','Eteru Game'])
    assert.deepEqual(tabs.map((b:HTMLElement)=>b.title),['Creative Studio','VFX Catalog','Combat Studio','Scenes','Eteru Game'])
    assert.equal(document.querySelectorAll('[aria-current]').length,1)
    assert.equal(document.querySelector<HTMLElement>('[aria-current]').dataset.act,'switch:'+key)
    assert.match(document.querySelector('.wsLogo').getAttribute('aria-label'),/Eteru VFX/)
    const [library,...rest]=document.querySelectorAll<HTMLElement>('.wsLibrary>button'),random=rest.find((b:HTMLElement)=>/random|roll/.test(b.dataset.act??b.dataset.battle)) as HTMLElement
    assert.equal((rest[0] as HTMLElement).dataset.act==='panel:info',key==='effects')
    assert.match((library as HTMLElement).title,/library \(K\)/)
    assert.match(random.title,/Random .* \(L\)/)
    assert.equal((library as HTMLElement).dataset.act??(library as HTMLElement).dataset.battle,key==='scenes'?'scenes':'catalog')
    assert.equal(random.dataset.act??random.dataset.battle,key==='context'?'roll':'random')
  }
  const surv=parseHTML(workspaceNav('survival')).document
  assert.equal(surv.querySelector<HTMLElement>('[aria-current]').dataset.act,'switch:games')
  assert.ok(surv.querySelector('.wsSurvivalTag'))
  const {document}=parseHTML(sceneLooks())
  assert.deepEqual([...document.querySelectorAll<HTMLElement>('[data-scene-look]')].map((b:HTMLElement)=>b.dataset.sceneLook),Object.keys(looks))
})

test('Scene search, saved entries and random playback use the same filtered results',()=>{
  const {document,Event}=parseHTML('<main></main>')
  const dialog=document.querySelector('main'),first=SCENES[0],second=SCENES[1]
  let played=null
  const scene=createSceneCatalog({dialog,scenes:[first,second],showModal:(_id,_name,_icon,html)=>{dialog.innerHTML=html},
    play:id=>{played=id},current:()=>first.id,getFavorites:()=>new Set([second.id])})
  scene.open()
  const input=dialog.querySelector<HTMLInputElement>('#scQuery')
  input.value='cathedral'
  input.dispatchEvent(new Event('input',{bubbles:true}))
  assert.equal(dialog.querySelector('#scQuery'),input)
  assert.equal(dialog.querySelectorAll('.scListCard').length,1)
  scene.action('scSaved')
  assert.ok(dialog.querySelector<HTMLButtonElement>('[data-act="scRandom"]').disabled)
  scene.action('scRandom')
  assert.equal(played,null)
  scene.action('scReset')
  assert.equal(input.value,'')
  scene.action('scSaved')
  scene.action('scRandom')
  assert.equal(played,second.id)
  scene.action('scSelect',second.id)
  assert.equal(dialog.querySelectorAll('.scChapterCard').length,second.chapters.length)
  scene.open()
  assert.equal(dialog.querySelectorAll('.scChapterCard').length,0)
  scene.random()
  assert.notEqual(played,first.id)
})
