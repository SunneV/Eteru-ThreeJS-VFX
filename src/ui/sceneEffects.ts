import {SCENES,SCENE_BY_ID} from '../catalog/scenes.js'
import {sceneLibrary,findSceneEffects} from '../catalog/sceneEffects.js'
import {label,onLanguageChange,t} from '../i18n/runtime.js'
import {sceneLabel,scenePartName,sceneTime} from './sceneText.js'
import {translatedHtml as th} from './dom.js'
import {icon} from './icons.js'
import {listeners} from '../engine/listeners.js'

export async function readScene(scene,signal?){
  const res=await fetch('./'+scene.file,{cache:'no-store',signal})
  if(!res.ok)throw Error('HTTP '+res.status)
  return res.json()
}

const actorName=id=>scenePartName(id.split('.')[0].replaceAll('_',' '))
const sceneName=e=>sceneLabel(SCENE_BY_ID[e.scene],e.sceneName)
function family(e){
  if(e.presetId)return e.family
  return label(e.family==='Flight aura'?'creativeParams':'creativeBlocks',e.family)
}
function aliasesFor(e){
  return [scenePartName(e.name),family(e),sceneName(e),actorName(e.source),actorName(e.target),
    label('creativeBlocks',e.element),label('creativeBlocks',e.type)].join(' ')
}

function effectCard(e,esc){
  const swatch=e.palette.filter(c=>/^#[0-9a-f]{6}$/i.test(c)).map(c=>'<i style="background:'+c+'"></i>').join('')
  const source=actorName(e.source),name=sceneName(e),scene=esc(e.scene)
  return '<article><div class="sceneFxTone">'+swatch+'</div><div class="sceneFxLabel"><strong>'+esc(scenePartName(e.name))+'</strong>'+
    '<small>'+esc(family(e))+(source?' · '+esc(source):'')+'</small></div>'+
    '<button class="action" data-act="sceneSolo:'+scene+':'+esc(e.actor)+'" title="'+th('scenes.soloTip')+'">'+icon('play')+th('scenes.solo')+'</button>'+
    '<button class="action" data-act="sceneCreative:'+scene+':'+esc(e.actor)+'" title="'+th('scenes.creativeTip')+'">'+icon('wand')+th('scenes.creative')+'</button>'+
    '<button class="action" data-act="playScene:'+scene+':'+e.start+'" title="'+th('scenes.playHere',{name})+'" aria-label="'+th('scenes.playHere',{name})+'">'+
    icon('film')+esc(sceneTime(e.start,2))+'</button></article>'
}

export function createSceneEffects({dialog,showModal,esc}){
  let list,rows,scope='',query='',request,failure,offLanguage
  const pageSize=60
  let page=0
  const events=listeners()
  function close(){
    offLanguage?.()
    events.dispose()
    clearRequest()
  }
  function clearRequest(){
    request?.abort()
    request=list=rows=failure=null
  }
  function render(keep=false){
    const body=dialog.querySelector('.sceneFxResults')
    if(!body)return
    if(!list){
      body.textContent=failure?t('scenes.loadFailed',{error:failure}):t('scenes.loading')
      return
    }
    const scroll=keep?body.scrollTop:0
    rows??=findSceneEffects(list,query,{scene:scope||null},aliasesFor)
    dialog.querySelector('.sceneFxCount').textContent=rows.length+' / '+list.length
    const pages=dialog.querySelector('.sceneFxPages')
    pages.hidden=rows.length<=pageSize
    pages.querySelector('span').textContent=(page+1)+' / '+Math.ceil(rows.length/pageSize)
    pages.firstElementChild.disabled=page===0
    pages.lastElementChild.disabled=(page+1)*pageSize>=rows.length
    body.innerHTML=rows.slice(page*pageSize,(page+1)*pageSize).map(e=>effectCard(e,esc)).join('')||
      '<p class="small">'+th('scenes.empty')+'</p>'
    body.scrollTop=scroll
  }
  async function load(){
    clearRequest()
    page=0
    const input=dialog.querySelector('.sceneFxBar input')
    const controller=request=new AbortController()
    const active=()=>request===controller&&dialog.contains(input)
    for(const tab of dialog.querySelectorAll('[data-fx-scene]'))tab.setAttribute('aria-pressed',String(tab.dataset.fxScene===scope))
    dialog.querySelector('.sceneFxCount').textContent=''
    dialog.querySelector('.sceneFxPages').hidden=true
    render()
    try{
      const data=await sceneLibrary(readScene,{scope,signal:controller.signal})
      if(!active())return
      list=data
      render()
    }catch(error){
      if(active()){failure=error.message;render()}
    }
  }
  async function open(id,search?){
    close()
    if(id!==undefined){scope=id;query=search||''}
    const tabs=['',...SCENES.map(s=>s.id)].map(id=>'<button class="seg" data-fx-scene="'+esc(id)+'"></button>').join('')
    showModal('sceneFx',t('scenes.effects'),'layers','<div class="sceneFxBar"><button class="seg" data-act="'+(scope?'scenes':'catalog')+'">'+icon('left')+'<span></span></button>'+
      '<input class="inp" type="search" value="'+esc(query)+'"><span class="sceneFxCount" role="status"></span>'+
      '<nav class="scPages sceneFxPages" hidden><button class="seg">'+icon('left')+'</button>'+
      '<span role="status"></span><button class="seg">'+icon('left')+'</button></nav></div>'+
      '<div class="sceneFxTabs">'+tabs+'</div><div class="sceneFxResults"></div>')
    const input=dialog.querySelector('.sceneFxBar input')
    const pages=dialog.querySelector('.sceneFxPages')
    function translate(){
      if(!dialog.contains(input))return
      const title=dialog.querySelector('#modalName')
      if(title)title.textContent=t('scenes.effects')
      dialog.querySelector('.sceneFxBar button span').textContent=t('scenes.back')
      input.placeholder=t('scenes.findEffect')
      input.setAttribute('aria-label',t('scenes.searchEffects'))
      pages.setAttribute('aria-label',t('scenes.effectPages'))
      pages.firstElementChild.setAttribute('aria-label',t('scenes.previous'))
      pages.lastElementChild.setAttribute('aria-label',t('scenes.next'))
      const tabs=dialog.querySelector('.sceneFxTabs'),left=tabs.scrollLeft
      for(const tab of tabs.querySelectorAll('[data-fx-scene]')){
        const scene=SCENE_BY_ID[tab.dataset.fxScene]
        tab.textContent=scene?sceneLabel(scene,scene.name):t('scenes.all')
      }
      tabs.scrollLeft=left
    }
    translate()
    offLanguage=onLanguageChange(()=>{translate();render(true)})
    events.on(input,'input',()=>{query=input.value;page=0;rows=null;render()})
    events.on(pages.firstElementChild,'click',()=>{page--;render()})
    events.on(pages.lastElementChild,'click',()=>{page++;render()})
    input.focus()
    events.on(dialog.querySelector('.sceneFxTabs'),'click',e=>{
      const tab=e.target.closest('[data-fx-scene]')
      if(tab){scope=tab.dataset.fxScene;load()}
    })
    await load()
  }
  return {open,close}
}
