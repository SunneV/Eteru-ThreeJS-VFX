import test,{beforeEach,after} from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {readFile} from 'node:fs/promises'
import {setLanguage,t,label,formatNumber,onLanguageChange} from '../src/i18n/runtime.js'
import {languages} from '../src/i18n/languages.js'
import {SCENES} from '../src/catalog/scenes.js'
import {combatCatalog} from '../src/combat/catalog.js'
import {combatConfig,planCombat} from '../src/combat/plan.js'
import {applyGroupWard} from '../src/combat/groupWard.js'
import {calculateDamage} from '../src/combat/damage.js'
import {attackLibrary} from '../src/ui/attackLibrary.js'
import {barrierLibrary} from '../src/ui/barrierLibrary.js'
import {mountCombatTracks} from '../src/ui/combatTracks.js'
import {mountCombatView} from '../src/ui/combatView.js'
import {combatMeters} from '../src/ui/combatMeters.js'
import {variantName} from '../src/ui/combatText.js'
import {createSceneCatalog} from '../src/ui/sceneCatalog.js'
import {createSceneEffects} from '../src/ui/sceneEffects.js'
import {withSceneLoader} from '../src/ui/sceneLoading.js'
import {sceneLabel,scenePartName} from '../src/ui/sceneText.js'
import {escapeHtml} from '../src/ui/dom.js'

beforeEach(()=>setLanguage('en'))
after(async()=>{
  await setLanguage('en')
  delete globalThis.document
  delete globalThis.window
})

test('one of several parts keeps its number in every language',async()=>{
  for(const {code} of languages){
    await setLanguage(code)
    const one=scenePartName('Golden Willow')
    assert.equal(scenePartName('Golden Willow 3'),one+' 3',code)
    assert.equal(scenePartName('golden willow 3').toLowerCase(),(one+' 3').toLowerCase(),code)
    assert.equal(scenePartName('My layer 3'),'My layer 3',code)
  }
})

test('every translated combat pack distinguishes chained slashes and chain lightning',async()=>{
  for(const {code} of languages){
    await setLanguage(code)
    const attack=variantName({type:'slash',variant:'chain'})
    const spell=variantName({type:'lightning',variant:'chain'})
    assert.equal(attack,t('combatTerms.variantSlashChain'))
    assert.equal(spell,t('combatTerms.variantLightningChain'))
    if(code!=='en')assert.notEqual(attack,spell,code)
  }
})

test('all locales keep Blink separate from Teleport and use the same barrier HP unit',async()=>{
  for(const {code} of languages){
    await setLanguage(code)
    assert.notEqual(t('combatTerms.movementBlink'),t('combatTerms.movementTeleport'),code)
    assert.equal(t('combatTerms.healthUnit'),'HP',code)
    assert.match(t('combatTerms.byHealth'),/HP/,code)
    assert.match(t('combatTimeline.domeBreakHealth',{hp:100}),/HP/,code)
  }
})

test('Polish captions agree with the remaining hits and scene act counts',async()=>{
  await setLanguage('pl')
  for(const [count,unit,act] of [[1,'trafienie','akt'],[2,'trafienia','akty'],[12,'trafień','aktów'],[22,'trafienia','akty']] as const){
    assert.equal(t('combatTimeline.hits',{count:'1 / '+count},count),'1 / '+count+' '+unit)
    assert.equal(t('scenes.actCount',{count},count),count+' '+act)
  }
})

function mount(){
  const {document,window}=parseHTML('<html><body><main id="stage"><div id="hud"><div id="score">'+
    '<div class="labels"></div><div id="roll"></div><div id="speed"></div></div></div></main></body></html>')
  Object.assign(globalThis,{document,window})
  const get=selector=>document.querySelector(selector)
  const dialog=get('main')
  function showModal(id,name,icon,body){
    dialog.innerHTML='<header><h2 id="modalName">'+name+'</h2></header>'+body
  }
  return {dialog,get,showModal}
}

test('changing language relabels mounted combat tracks, the paused meters and the inspector without changing a take',async ctx=>{
  const {get}=mount()
  const c=combatConfig({type:'lightning',variant:'cloud',count:3,protector:1})
  const plan=calculateDamage(applyGroupWard(planCombat(c)))
  const config=structuredClone(c)
  const view=mountCombatView()
  const tracks=mountCombatTracks(get('#score'),plan,c,escapeHtml,()=>assert.fail('unexpected seek'))
  const meters=combatMeters(view.root)
  const show=()=>view.show({c,page:1,palette:{mode:'hex'},look:{style:'cinematic'},speed:.75,
    undo:[],redo:[],take:{mistSupported:true},library:{size:38}})
  show()
  tracks.sync(.1)
  meters(plan,.1)
  get('[data-fold-health]').click()
  const off=onLanguageChange(()=>{view.retranslate(show);meters(plan,.1)})
  ctx.after(()=>{off();tracks.dispose();view.dispose()})
  const first=get('#roll .ctClip'),seed=get('[data-battle-field=seed]'),slot=get('.cbTools eteru-language')
  const phases=tracks.phases,active=first.getAttribute('aria-current')
  seed.value='1234'
  view.fields.scrollTop=39
  await setLanguage('pl')
  assert.equal(get('#roll .ctClip'),first)
  assert.equal(first.getAttribute('aria-current'),active)
  assert.equal(get('.labels .ctTrack span').textContent,t('combatTimeline.motion'))
  assert.equal(tracks.phases,phases)
  assert.ok(phases.some(phase=>phase.title===t('combatTimeline.charge')))
  assert.equal(get('.cbTools eteru-language'),slot)
  assert.equal(get('[data-battle-field=seed]'),seed)
  assert.equal(seed.value,'1234')
  assert.equal(view.fields.scrollTop,39)
  assert.ok(get('#speed').textContent.includes(formatNumber(.75)))
  assert.equal(get('[data-fold-health]').getAttribute('aria-expanded'),'false')
  assert.equal(get('[data-fold-health] span').textContent,t('combat.damage'))
  assert.deepEqual(c,config)
})

for(const [kind,factory] of [['attack',attackLibrary],['barrier',barrierLibrary]] as const){
  test(kind+' library keeps the open dialog, cards, query and selection when the language changes',async ctx=>{
    const {dialog,get}=mount()
    const calls=[]
    const library=factory(dialog,(...args)=>calls.push(args),()=>assert.fail('unexpected shuffle'))
    ctx.after(()=>library.dispose())
    const box=get('dialog')
    box.showModal=()=>{box.open=true}
    box.close=()=>{box.open=false}
    library.show(combatConfig({type:'beam'}))
    const attack=kind==='attack'
    get(attack?'[data-power=heavy]':'[data-scope=ward]').click()
    const field=get('input'),grid=get('.acGrid'),card=grid.firstElementChild
    const id=attack?combatCatalog[0].id:card.dataset.shield
    field.value=attack?id:'#'+id
    field.oninput()
    grid.scrollTop=42
    const slot=get('.acTop eteru-language')
    await setLanguage('ja')
    assert.ok(library.open)
    assert.equal(get('.acTop eteru-language'),slot)
    assert.equal(get('input'),field)
    assert.equal(field.value,attack?id:'#'+id)
    assert.equal(grid.firstElementChild,card)
    assert.equal(grid.scrollTop,42)
    assert.equal(get('.acTop strong').textContent,t(attack?'combatLibrary.attackCatalog':'combatLibrary.barrierCatalog'))
    assert.equal(calls.length,0)
    if(attack){
      assert.equal(card.querySelector('b').textContent,label('combatCatalog',combatCatalog[0].title))
      get('[data-apply]').click()
      assert.deepEqual(calls,[[combatCatalog[0],true,'heavy']])
    }else{
      card.click()
      assert.equal(calls[0][1],'ward')
    }
    assert.equal(String(calls[0][0].id),id)
  })
}

test('scene and effect browsers preserve expanded shots, filter input and in-flight requests across locales',async ctx=>{
  const {dialog,get,showModal}=mount()
  const original=globalThis.fetch
  const scene=SCENES[0]
  const catalog=createSceneCatalog({dialog,showModal})
  const effects=createSceneEffects({dialog,showModal,esc:escapeHtml})
  ctx.after(()=>{catalog.dispose();effects.close();globalThis.fetch=original})
  catalog.open()
  const field=get('#scQuery')
  field.value=scene.id
  field.dispatchEvent(new window.Event('input',{bubbles:true}))
  catalog.action('scSelect',scene.id)
  get('.scExpanded .scActs').scrollTop=72
  const action=get('.scExpanded .scChapterCard').dataset.act
  await setLanguage('pl')
  assert.equal(get('#scQuery'),field)
  assert.equal(field.value,scene.id)
  assert.equal(get('#modalName').textContent,t('scenes.library'))
  assert.equal(get('.scExpanded .scActs').scrollTop,72)
  assert.equal(get('.scExpanded .scChapterCard').dataset.act,action)
  assert.equal(get('.scExpanded .acText b').textContent,sceneLabel(scene,scene.name))
  assert.equal(sceneLabel({...scene},scene.name),scene.name)
  let resolve,count=0
  globalThis.fetch=()=>new Promise<Response>(done=>{resolve=done;count++})
  const pending=effects.open(scene.id)
  const input=get('.sceneFxBar input')
  await setLanguage('ja')
  assert.equal(get('.sceneFxResults').textContent,t('scenes.loading'))
  const data=JSON.parse(await readFile(new URL('../'+scene.file,import.meta.url),'utf8'))
  resolve({ok:true,json:()=>data})
  await pending
  const body=get('.sceneFxResults')
  body.scrollTop=48
  const solo=get('.sceneFxResults button').dataset.act
  await setLanguage('de')
  assert.equal(count,1)
  assert.equal(get('.sceneFxBar input'),input)
  assert.equal(body.scrollTop,48)
  assert.equal(get('.sceneFxResults button').dataset.act,solo)
  assert.equal(get('#modalName').textContent,t('scenes.effects'))
})

test('localized loader keeps user-provided document names literal',async()=>{
  const {dialog}=mount()
  const name=SCENES[0].name
  await withSceneLoader(dialog,{name},async progress=>{
    progress('upload')
    await setLanguage('pl')
    assert.equal(dialog.querySelector('b').textContent,name)
    assert.ok(dialog.textContent.includes(t('scenes.uploading')))
  })
  assert.ok(dialog.hidden)
})
