import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import '../src/runtime.js'
import {ACTOR_SOCKETS,ACTOR_STYLES,MOTION_CLIPS} from '../src/actors/clips.js'
import {BLOCK_CATALOG} from '../src/blocks/catalog.js'
import {SCENES} from '../src/catalog/scenes.js'
import {CREATIVE_BLOCK_GROUPS} from '../src/catalog/creativeConvert.js'
import {allKinds} from '../src/core/registry.js'
import {CREATIVE_THEMES,COLOR_ROLES} from '../src/core/creativeColor.js'
import {ARRAY_PATTERNS,EASE_NAMES,ENVELOPE_PRESETS,MOTION_MODES} from '../src/core/creativeMotion.js'
import {MOTION_PRESETS} from '../src/ui/creativeLayerActions.js'
import {miniComponents,partName} from '../src/ui/partLibrary.js'
import {creativeBlocks,creativeParams,creativeMotion,creativeParts,nodesMotion,nodesShots,scenesComponents} from '../src/i18n/en/index.js'

function expectLabel(table){
  const words=new Set(Object.values(table))
  return value=>assert.ok(words.has(value),'Missing catalog term: '+value)
}

test('Creative block groups, descriptions, material controls and physics hints have dictionary entries',()=>{
  const block=expectLabel(creativeBlocks),parameter=expectLabel(creativeParams)
  for(const group of CREATIVE_BLOCK_GROUPS)block(group.label)
  for(const {name,description,element,params} of BLOCK_CATALOG){
    block(name)
    block(description)
    block(element)
    for(const [key,spec] of Object.entries<import('../src/core/parameterTypes.js').ParameterSpec>(params??{})){
      parameter(spec.label||key)
      for(const value of spec.enum??[])if(typeof value==='string')parameter(value)
    }
  }
  for(const {controls} of allKinds()){
    if(controls?.physicsHint)parameter(controls.physicsHint)
    for(const [name] of Object.values<[string,...unknown[]]>(controls?.dynamics??{}))parameter(name)
  }
})

test('Creative motion styles, theme labels, mini components and legacy part names are covered',()=>{
  const motion=expectLabel(creativeMotion),part=expectLabel(creativeParts)
  for(const {label} of Object.values(MOTION_PRESETS))motion(label)
  for(const {name} of CREATIVE_THEMES)motion(name)
  for(const id of [...EASE_NAMES,...ENVELOPE_PRESETS])if(id!=='custom')motion(id)
  for(const id of [...ARRAY_PATTERNS,...MOTION_MODES,...COLOR_ROLES]){
    if(id!=='locked')motion(id[0].toUpperCase()+id.slice(1))
  }
  for(const item of miniComponents())for(const word of partName(item).split(' · '))part(word)
  const legacy={name:'Ostrze i smugi 3',layer:{part:{}}}
  assert.equal(partName(legacy),'Blade and trails 3')
  assert.equal(legacy.name,'Ostrze i smugi 3')
})

test('the node graph has display terms for all built-in motion clips, sockets, styles and shot IDs',()=>{
  const keyOf=s=>s.replace(/^\d+_/,'').replace(/_([a-zA-Z0-9])/g,(_,letter)=>letter.toUpperCase())
  for(const id of [...MOTION_CLIPS,...ACTOR_SOCKETS,...ACTOR_STYLES])assert.ok(nodesMotion[keyOf(id)],id)
  for(const scene of SCENES){
    const raw=JSON.parse(readFileSync(new URL('../'+scene.file,import.meta.url),'utf8'))
    // A shot that an effect takes itself is called like the effect.
    for(const shot of raw.shots)assert.ok(shot.camera?scenesComponents[keyOf(shot.camera)]:nodesShots[keyOf(shot.as)],shot.as??shot.camera)
  }
})
