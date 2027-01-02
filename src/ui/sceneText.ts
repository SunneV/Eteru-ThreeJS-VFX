import {SCENE_BY_ID} from '../catalog/scenes.js'
import {formatNumber,label,t} from '../i18n/runtime.js'

// Translate authored catalog metadata only. An imported or edited document
// can have the same ID or name as a catalog scene.
export const publishedScene=scene=>!!scene&&SCENE_BY_ID[scene.id]===scene
export const sceneLabel=(scene,text)=>publishedScene(scene)?label('scenesCatalog',text):text
export const sceneTime=(value,digits=1)=>t('common.timeSeconds',{time:formatNumber(value,digits,digits)})

export function actLabel(scene,act){
  return publishedScene(scene)&&act.startsWith('Act ')?t('scenesCatalog.act',{number:act.slice(4)}):act
}

export function scenePartName(text){
  const name=label('scenesComponents',text)
  if(name!==text||!text)return name
  // The third willow is called like every willow, with its number behind.
  const base=text.replace(/ \d+$/,''),title=base.replace(/\b[a-z]/g,c=>c.toUpperCase())
  const translated=label('scenesComponents',title)
  return translated===title?text:translated+text.slice(base.length)
}

export function sceneAliases(scene){
  if(!publishedScene(scene))return ''
  const names=[scene.name,scene.subtitle,scene.category,scene.description,scene.stage,...scene.themes,
    ...scene.actors.map(actor=>actor.label),...scene.chapters.flatMap(ch=>[actLabel(scene,ch.act),ch.title,ch.summary])]
  return names.map(text=>label('scenesCatalog',text)).join(' ')
}
