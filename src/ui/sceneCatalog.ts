import {label,onLanguageChange,t} from '../i18n/runtime.js'
import {actLabel,publishedScene,sceneAliases,sceneLabel,sceneTime} from './sceneText.js'
import {listeners} from '../engine/listeners.js'
// The same gallery layout is used for individual attacks and complete fights.
import {escapeHtml as defaultEsc,translatedHtml as th} from './dom.js'
import {preferences} from './preferences.js'
import {SCENE_BY_ID,SCENES,SCENE_CATEGORIES,queryScenes,sceneCategoryCounts} from '../catalog/scenes.js'
import {icon} from './icons.js'

// Hosts may supply a localized catalogue whose names and ids are not literals
// from the published set. Keep the remaining scene metadata validated.
type SceneEntry=typeof SCENES[number]
type SceneListing=Omit<SceneEntry,'id'|'name'|'chapters'> & {
  id:string
  name:string
  chapters:readonly (Omit<SceneEntry['chapters'][number],'title'> & {title:string})[]
}
const defaultScenes:readonly SceneListing[]=SCENES
const pageSize=12
const initial=()=>({category:'all',query:'',theme:'',saved:false,expanded:null,page:0})
const catalogThemes=scenes=>[...new Set<string>(scenes.flatMap(s=>s.themes??[]))]
const matches=(sc,theme)=>!theme||sc.themes?.includes(theme)
const actions=(sc,esc)=>sc.chapters.map(ch=>
  '<button class="scChapterCard" data-act="playScene:'+esc(sc.id)+':'+ch.timeRange[0]+'" title="'+esc(sceneLabel(sc,ch.summary))+'">'+
  '<small>'+esc(actLabel(sc,ch.act))+'</small><span>'+esc(sceneLabel(sc,ch.title))+'</span><time>'+esc(sceneTime(ch.timeRange[0]))+'</time></button>').join('')

function card(sc,esc,saved,active,open){
  const name=sceneLabel(sc,sc.name),save=th('scenes.saveName',{name})
  const id=esc(sc.id),play='data-act="playScene:'+id+':0"'
  return `<article class="scListCard${active?' acActive':''}${open?' scExpanded':''}">
    <button class="acStill" ${play} aria-label="${th('scenes.playName',{name})}">
      <img src="./assets/stills/studio/${id}.png" alt="" loading="lazy">
      <span>${esc(sceneLabel(sc,sc.category))} · ${esc(sceneTime(sc.duration))}</span>
    </button>
    <button data-act="scFav:${id}" title="${save}" aria-label="${save}" aria-pressed="${saved}" class="scStar">${icon('star',saved)}</button>
    <div class="acText">
      <b>${esc(name)}</b>
      <small>${esc(sceneLabel(sc,sc.stage))} · ${th('scenes.shotCount',{count:sc.shotCount},sc.shotCount)}</small>
      <p>${esc(sceneLabel(sc,sc.description))}</p>
      <div>
        <button ${play} class="scPlay">${icon('play')}${th('scenes.play')}</button>
        <button data-act="scSelect:${id}" aria-expanded="${open}" aria-controls="acts-${id}">${th('scenes.actCount',{count:sc.chapters.length},sc.chapters.length)} ${icon('chevron')}</button>
        <button data-act="sceneEffects:${id}" title="${th('scenes.effectsTip')}">VFX</button>
        <button data-act="sceneTool:${id}:nodes" title="${th('scenes.graph')}" aria-label="${th('scenes.graph')}">${icon('layers')}</button>
        <button data-act="sceneTool:${id}:nle" title="${th('scenes.timeline')}" aria-label="${th('scenes.timeline')}">${icon('film')}</button>
      </div>
    </div>
    <div id="acts-${id}" class="scActs" role="group" aria-label="${th('scenes.actsOf',{name})}" ${open?'':'hidden'}>${open?actions(sc,esc):''}</div>
  </article>`
}

const poolFor=(state,favorites,scenes,aliasesFor)=>queryScenes({query:state.query,aliasesFor,category:state.saved?'favorites':'all',favorites},scenes)
const rowsFor=(state,pool)=>queryScenes({category:state.category},pool).filter(sc=>matches(sc,state.theme))

function pageControls(page,total){
  if(total<=1)return ''
  return '<nav class="scPages" aria-label="'+th('scenes.pages')+'">'+
    '<button data-act="scPage:prev" aria-label="'+th('scenes.previous')+'" '+(page===0?'disabled':'')+'>'+icon('left')+'</button>'+
    '<span role="status">'+(page+1)+' / '+total+'</span>'+
    '<button data-act="scPage:next" aria-label="'+th('scenes.next')+'" '+(page===total-1?'disabled':'')+'>'+icon('left')+'</button></nav>'
}

export function renderSceneCatalogHtml({esc=defaultEsc,state=initial(),favorites=new Set(),active,scenes=defaultScenes,themes=catalogThemes(scenes),aliasesFor=sceneAliases}:{
  esc?:typeof defaultEsc,state?:ReturnType<typeof initial>,active?:string,favorites?:Set<string>,
  scenes?:readonly SceneListing[],themes?:ReturnType<typeof catalogThemes>,aliasesFor?:typeof sceneAliases
}={}){
  const pool=poolFor(state,favorites,scenes,aliasesFor)
  const list=rowsFor(state,pool)
  const total=Math.ceil(list.length/pageSize)
  const page=Math.max(0,Math.min(state.page??0,total-1))
  const visible=list.slice(page*pageSize,(page+1)*pageSize)
  const counts=sceneCategoryCounts(favorites,pool.filter(sc=>matches(sc,state.theme)))
  const categoryPool=queryScenes({category:state.category},pool)
  const themeCounts=new Map()
  for(const scene of categoryPool)for(const theme of scene.themes??[])themeCounts.set(theme,(themeCounts.get(theme)??0)+1)
  const group=(cmd,label,n,on)=>'<button data-act="'+cmd+'" aria-pressed="'+on+'">'+esc(label)+'<small>'+n+'</small></button>'
  const categories=SCENE_CATEGORIES.filter(([k])=>k!=='all'&&scenes.some(sc=>sc.categoryKey===k))
    .map(([k,name])=>group('scCat:'+k,label('scenesCatalog',name),counts[k],k===state.category)).join('')
  const topics=themes.map((name,i)=>group('scTheme:'+i,scenes===SCENES?label('scenesCatalog',name):name,themeCounts.get(name)??0,state.theme===name)).join('')
  return `<div class="scCatalog">
    <div class="acTop">
      <label>${icon('search')}<input type="search" autocomplete="off" id="scQuery" placeholder="${th('scenes.placeholder')}" aria-label="${th('scenes.search')}" value="${esc(state.query)}"></label>
      <button data-act="scSaved" aria-pressed="${state.saved}">${icon('star')}${th('scenes.saved')}</button>
      <button data-act="scRandom" ${list.length?'':'disabled'}>${icon('dice')}${th('scenes.random')}</button>
    </div>
    <div class="acLayout">
      <div class="acList" role="group" aria-label="${th('scenes.filter')}">
        ${group('scCat:all',t('scenes.all'),pool.length,state.category==='all'&&!state.theme)}
        <section><b>${th('scenes.category')}</b>${categories}</section>
        <section><b>${th('scenes.theme')}</b>${topics}</section>
      </div>
      <div class="acResults">
        <div class="acInfo"><b>${th('scenes.count',{shown:list.length,total:scenes.length})}</b>${pageControls(page,total)}${state.query||state.theme||state.saved||state.category!=='all'?'<button data-act="scReset">'+th('scenes.clear')+'</button>':''}</div>
        <div class="acGrid">${visible.map(sc=>card(sc,esc,favorites.has(sc.id),active===sc.id,state.expanded===sc.id)).join('')||
          '<div class="acEmpty">'+th('scenes.noResults')+'</div>'}</div>
      </div>
    </div>
  </div>`
}

export function createSceneCatalog({dialog,showModal,esc=defaultEsc,getFavorites=()=>new Set<string>(),onToggleFavorite=undefined,current=()=>null,play=undefined,scenes=defaultScenes}){
  const events=listeners()
  const themes=catalogThemes(scenes)
  let state=initial()
  // Keep the search vocabulary stable while an existing filter is active.
  const aliases=new Map()
  function aliasesFor(scene){
    if(!publishedScene(scene))return ''
    if(!aliases.has(scene))aliases.set(scene,sceneAliases(scene))
    return aliases.get(scene)
  }
  function render(){
    return renderSceneCatalogHtml({esc,state,favorites:getFavorites(),active:current(),scenes,themes,aliasesFor})
  }
  function open(){
    state.expanded=null
    showModal('scenes',t('scenes.library'),'layers',render())
    dialog.querySelector('#scQuery')?.focus({preventScroll:true})
  }
  function refresh(keep=false){
    const body=dialog.querySelector('.scCatalog')
    if(!body)return
    const focused=dialog.ownerDocument.activeElement
    const editing=focused?.id==='scQuery'
    const action=focused?.closest?.('[data-act]')?.dataset.act
    const grid=body.querySelector('.acGrid'),sidebar=body.querySelector('.acList')
    const actsScroll=keep?body.querySelector('.scExpanded .scActs')?.scrollTop:0
    const scroll=keep?grid.scrollTop:0,left=sidebar.scrollLeft,top=sidebar.scrollTop
    // Keep the search input mounted while typing, including IME composition.
    const next=dialog.ownerDocument.createElement('div')
    next.innerHTML=render()
    body.querySelector('.acLayout').replaceWith(next.querySelector('.acLayout'))
    for(const cmd of ['scSaved','scRandom']){
      const sel='[data-act="'+cmd+'"]'
      body.querySelector(sel).replaceWith(next.querySelector(sel))
    }
    dialog.querySelector('.acGrid').scrollTop=scroll
    dialog.querySelector('.acList').scrollLeft=left
    dialog.querySelector('.acList').scrollTop=top
    const acts=body.querySelector('.scExpanded .scActs')
    if(acts)acts.scrollTop=actsScroll||0
    const q=dialog.querySelector('#scQuery')
    q.placeholder=t('scenes.placeholder')
    q.setAttribute('aria-label',t('scenes.search'))
    if(!editing)q.value=state.query
    if(action){
      const same=[...dialog.querySelectorAll('[data-act]')].find(el=>el.dataset.act===action)
      const focus=same?.disabled?dialog.querySelector('.scPages button:enabled'):same
      focus?.focus({preventScroll:true})
    }
  }
  function random(filtered=false){
    const rows=filtered?rowsFor(state,poolFor(state,getFavorites(),scenes,aliasesFor)):scenes
    const choices=rows.length>1?rows.filter(sc=>sc.id!==current()):rows
    if(choices.length)play(choices[Math.floor(Math.random()*choices.length)].id)
  }
  function action(a,k?){
    if(a==='scRandom'){random(true);return}
    if(a==='scFav'){
      onToggleFavorite?.(k)
      if(state.saved&&state.page>0&&dialog.querySelectorAll('.scListCard').length===1)state.page--
      refresh(true)
      return
    }
    if(a==='scSelect'){
      state.expanded=state.expanded===k?null:k
      refresh(true)
      if(state.expanded){
        const card=dialog.querySelector('.scExpanded')
        const grid=dialog.querySelector('.acGrid')
        if(card?.getBoundingClientRect){
          const box=grid.getBoundingClientRect(),bounds=card.getBoundingClientRect()
          if(bounds.bottom>box.bottom||bounds.top<box.top)grid.scrollTop+=bounds.top-box.top
        }
      }
      return
    }
    state.expanded=null
    state.page=a==='scPage'?Math.max(0,state.page+(k==='next'?1:-1)):0
    if(a==='scCat'){state.category=state.category===k?'all':k;if(k==='all')state.theme=''}
    if(a==='scTheme')state.theme=state.theme===themes[k]?'':themes[k]
    if(a==='scSaved')state.saved=!state.saved
    if(a==='scReset')state=initial()
    refresh()
  }
  events.on(dialog,'input',e=>{
    if(e.target.id!=='scQuery')return
    aliases.clear()
    state.query=e.target.value;state.expanded=null;state.page=0;refresh()
  })
  const offLanguage=onLanguageChange(()=>{
    if(!dialog.querySelector('.scCatalog'))return
    const title=dialog.querySelector('#modalName')
    if(title)title.textContent=t('scenes.library')
    refresh(true)
  })
  return {open,refresh,action,random,dispose(){offLanguage();events.dispose()},getState:()=>({...state})}
}

export function createSavedSceneCatalog(options){
  const key='eteru-threejs-vfx-scene-fav-v1'
  const favorites=preferences.readSet(key)
  function onToggleFavorite(id){
    if(!SCENE_BY_ID[id])return
    if(favorites.has(id))favorites.delete(id)
    else favorites.add(id)
    preferences.write(key,[...favorites])
  }
  return createSceneCatalog({...options,getFavorites:()=>favorites,onToggleFavorite})
}
