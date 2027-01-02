import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {combatCatalog,combatTerms,encounter,scenesCatalog,scenesComponents} from '../src/i18n/en/index.js'
import {PREVIEW_MODES,SCENARIOS} from '../src/api/actions.js'
import {ACTION_LABELS} from '../src/catalog/actions.js'
import {EQUIPMENT_LABELS} from '../src/catalog/compatibility.js'
import {foldSearch} from '../src/catalog/searchText.js'
import {SCENES,SCENE_CATEGORIES,queryScenes} from '../src/catalog/scenes.js'
import {sceneEffects,findSceneEffects} from '../src/catalog/sceneEffects.js'
import {combatCatalog as attacks,filterCombatCatalog} from '../src/combat/catalog.js'
import {mistControls} from '../src/combat/mistSettings.js'
import * as plan from '../src/combat/plan.js'
import {reactionChoices} from '../src/core/reactionSettings.js'
import {combatExamples} from '../src/ui/combatExamples.js'
import {combatPage} from '../src/ui/combatPanel.js'

function vocabulary(...domains){
  const words=new Set(domains.flatMap(Object.values))
  return text=>assert.ok(words.has(text),'Missing English catalog string: '+text)
}

test('published attack configurations, variants, plans and control labels are covered by dictionaries',()=>{
  const term=vocabulary(combatTerms),variant=vocabulary(combatTerms,combatCatalog)
  for(const key of ['attacks','behaviors','colorNames','impacts','movements','patterns','powers','reactions','shells','waves','wingMotions']){
    Object.values(plan[key]).forEach(term)
  }
  Object.values(plan.variants).flatMap(Object.values).forEach(variant)
  Object.values(plan.elements).forEach(element=>term(element.name))
  Object.values(mistControls).forEach(control=>term(control.label))
  Object.values(reactionChoices).flatMap(Object.values).forEach(term)
  const attack=vocabulary(combatCatalog)
  for(const entry of attacks){
    attack(entry.title)
    attack(entry.summary)
    term(entry.family)
    term(entry.school)
    const snapshot=structuredClone(entry.config)
    for(const page of [0,1,2,3,6]){
      assert.doesNotMatch(combatPage(entry.config,page,'hex'),/\b(?:combat|combatHints|combatTerms|common)\.[a-zA-Z]+|\{[a-zA-Z]+\}/)
    }
    assert.deepEqual(entry.config,snapshot)
  }
  for(const example of combatExamples){attack(example.name);attack(example.description)}
  for(const table of [EQUIPMENT_LABELS,ACTION_LABELS,PREVIEW_MODES,SCENARIOS])Object.values(table).forEach(vocabulary(encounter))
})

test('published scenes, actors, chapters and solo components have display labels',async()=>{
  const title=vocabulary(scenesCatalog),part=vocabulary(scenesComponents)
  SCENE_CATEGORIES.forEach(([,name])=>title(name))
  for(const scene of SCENES){
    for(const name of [scene.name,scene.stage,scene.subtitle,scene.category,scene.description,...scene.themes])title(name)
    scene.actors.forEach(actor=>title(actor.label))
    for(const chapter of scene.chapters){
      title(chapter.title)
      title(chapter.summary)
    }
    const source=JSON.parse(await readFile(new URL('../'+scene.file,import.meta.url),'utf8'))
    const items=sceneEffects(scene,source)
    for(const {name} of items)part(name.replace(/ \d+$/,''))
    const onlyFirst=entry=>entry===items[0]?'魔法の雨':''
    assert.deepEqual(findSceneEffects(items,'魔法',{},onlyFirst),[items[0]])
  }
})

test('multilingual searches retain canonical IDs and meaningful combining marks',()=>{
  assert.equal(foldSearch('ŁÓDŹ PŘÍLIŠ İKİ KILIÇ Straße Cœur'),'lodz prilis iki kilic strasse coeur')
  assert.equal(foldSearch('ＶＦＸ　１２'),'vfx 12')
  assert.equal(foldSearch('か\u3099'),'が')
  assert.notEqual(foldSearch('が'),foldSearch('か'))
  assert.notEqual(foldSearch('ї'),foldSearch('і'))
  assert.notEqual(foldSearch('ป่า'),foldSearch('ปา'))
  const aliasesFor=entry=>entry===attacks[0]?'天空の翼 Крила ปีกราชัน':''
  assert.deepEqual(filterCombatCatalog({query:'天空',aliasesFor}),[attacks[0]])
  assert.deepEqual(filterCombatCatalog({query:'КРИЛА '+attacks[0].variant,aliasesFor}),[attacks[0]])
  assert.deepEqual(filterCombatCatalog({query:'ปีกราชัน',aliasesFor}),[attacks[0]])
  assert.deepEqual(filterCombatCatalog({query:attacks[1].id,aliasesFor}),[attacks[1]])
  assert.deepEqual(filterCombatCatalog({query:'雪が降る'}),[])
  const sceneWord=s=>s===SCENES[0]?'城の決闘':''
  assert.deepEqual(queryScenes({query:'決闘',aliasesFor:sceneWord}),[SCENES[0]])
})
