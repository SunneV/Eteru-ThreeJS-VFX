import {kindLabel} from '../i18n/kindLabel.js'
import {BLOCK_BY_ID} from '../blocks/catalog.js'
import {publishedScene,scenePartName} from './sceneText.js'
import {lang,label,t} from '../i18n/runtime.js'

// IDs and script names remain canonical in the graph and in every edit dispatch.
// Resolve only built-in vocabulary. Unknown ports and clips keep their source names.
const capitalize=s=>s[0].toUpperCase()+s.slice(1)
const camel=key=>key.replace(/[_-]([a-zA-Z0-9])/g,(_,letter)=>letter.toUpperCase())
export function motionText(key){
  if(!key||lang==='en')return key
  const mark=/^(Contact|Release) (\d+)$/.exec(key)
  if(mark)return label('nodes',mark[1])+' '+mark[2]
  const pillar=/^pillar_(\d+)$/.exec(key)
  if(pillar)return t('nodesMotion.pillar',{index:pillar[1]})
  const word=key==='break'?'broken':camel(key)
  const id='nodesMotion.'+word
  const result=t(id)
  return result===id?key:result
}

export function weaponTitle(key){
  if(!key||lang==='en')return key
  const name=key==='none'?'Unarmed':capitalize(key.replaceAll('_',' '))
  return label('encounter',name)
}

function kind(item,fallback){
  if(item?.rig)return [motionText(item.rig.type),weaponTitle(item.rig.weapon)].filter(Boolean).join(' · ')
  const render=(item?.effect??item?.composition??item)?.render
  if(render?.kind){
    const block=BLOCK_BY_ID[render.kind]
    return block?label('creativeBlocks',block.name):kindLabel(render.kind)
  }
  if(item?.from||item?.use)return fallback
  return fallback==='Effect'?t('nodes.effect'):motionText(fallback)
}

export function shotTitle(shot,scene){
  // A shot that an effect takes itself bears the name of the effect.
  if(!shot.as)return shot.camera?scenePartName(shot.camera.replaceAll('_',' ').replace(/\b[a-z]/g,c=>c.toUpperCase())):t('nodes.shot')
  if(lang==='en'||!publishedScene(scene))return shot.as
  const id='nodesShots.'+camel(shot.as.replace(/^\d+[_-]/,''))
  const name=t(id)
  return name===id?shot.as:name
}

const countText=(key,count)=>t(key,{count},count)
function nodeText(node,doc,preset,scene){
  const {title,subtitle,meta,id,nodeType}=node
  if(id==='root:anchors')return [t('nodes.anchors'),subtitle]
  if(id==='preview:actor')return [meta.rig.weapon&&meta.rig.weapon!=='none'?weaponTitle(meta.rig.weapon):t('nodes.unarmed'),
    meta.rig.motions?.length?motionText(subtitle):kind(meta,subtitle)]
  if(id==='preview:target')return [t('nodes.opponent'),t('nodes.recoil')]
  if(id==='out:master'){
    const count=meta.layers?.length??1
    return [t('nodes.final'),t('creative.layers',{count},count)]
  }
  if(nodeType==='in')return [title,meta.type||t('nodes.value')]
  if(nodeType==='layer'){
    const name=preset?(node.role==='mod'?label('catalogTerms',title):title==='Main'?t('nodes.main'):title):title
    return [name,kind(meta,subtitle)]
  }
  if(id==='stage:main')return [meta?.preset?motionText(meta.preset):t('nodes.stage'),countText('nodes.fields',doc.fields?.length??0)]
  if(nodeType==='actor')return [scene?scenePartName(title.replaceAll('_',' ')):title,kind(meta,subtitle)]
  if(nodeType==='spawn')return [t('nodes.spawn',{count:meta.count??1}),label('creativeMotion',capitalize(subtitle))]
  if(nodeType==='linkspawn')return [t('nodes.burst',{index:Number(id.slice(10))+1}),kind(meta.spawn,subtitle)]
  if(id==='outcome:gate')return [t('nodes.result',{result:label('debug',String(meta.result||'protect').toUpperCase())}),subtitle]
  if(id==='camera:postfx')return [t('nodes.postFx'),countText('nodes.shots',meta.shots.length)+' · '+countText('nodes.effects',meta.postFx?.length??0)]
  return [title,subtitle]
}

function edgeText(edge){
  const {label:source,portType,toNode,fromNode}=edge
  if(portType==='input')return source
  if(toNode==='out:master'||toNode==='outcome:gate'||toNode==='preview:target'||toNode.startsWith('spawn:'))return label('nodes',source)
  if(fromNode==='preview:actor'&&source==='Actor')return t('nodes.actor')
  const prefix=/^(From|To|Eye|Aim) · (.+)$/.exec(source)
  if(prefix)return label('nodes',prefix[1])+' · '+motionText(prefix[2])
  return source.split(' → ').map(motionText).join(' → ')
}

// Presentation is transient. Do not write to node.meta, which points at the document.
export function localizeGraph(model,doc,preset,scene){
  if(lang!=='en'){
    for(const node of model.nodes){
      const [title,subtitle]=nodeText(node,doc,preset,scene)
      node.displayTitle=title
      node.displaySubtitle=subtitle
      if(node.role==='camera')node.displayShots=node.meta.shots.map(shot=>({...shot,displayName:shotTitle(shot,scene)}))
    }
    for(const edge of model.edges)edge.displayLabel=edgeText(edge)
  }
  return model
}
