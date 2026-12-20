import {listeners} from '../engine/listeners.js'
// The same gallery layout is used for individual attacks and complete fights.
import {escapeHtml as defaultEsc} from './dom.js'
import {preferences} from './preferences.js'
import {SCENE_BY_ID,SCENES,SCENE_CATEGORIES,queryScenes,sceneCategoryCounts} from '../catalog/scenes.js'
import {icon} from './icons.js'

const pageSize=12
const initial=()=>({category:'all',query:'',theme:'',saved:false,expanded:null,page:0})
const catalogThemes=scenes=>[...new Set(scenes.flatMap(s=>s.themes??[]))]
const matches=(sc,theme)=>!theme||sc.themes?.includes(theme)
const time=t=>t.toFixed(1)+'s'
const actions=(sc,esc)=>sc.chapters.map(ch=>
  '<button class="scChapterCard" data-act="playScene:'+esc(sc.id)+':'+ch.timeRange[0]+'" title="'+esc(ch.summary)+'">'+
  '<small>'+esc(ch.act)+'</small><span>'+esc(ch.title)+'</span><time>'+time(ch.timeRange[0])+'</time></button>').join('')

function card(sc,esc,saved,active,open){
  const id=esc(sc.id),name=esc(sc.name),play='data-act="playScene:'+id+':0"'
  return `<article class="scListCard${active?' acActive':''}${open?' scExpanded':''}">
    <button class="acStill" ${play} aria-label="Play ${name}">
      <img src="./assets/stills/studio/${id}.png" alt="" loading="lazy">
      <span>${esc(sc.category)} · ${time(sc.duration)}</span>
    </button>
    <button data-act="scFav:${id}" title="Save ${name}" aria-label="Save ${name}" aria-pressed="${saved}" class="scStar">${icon('star',saved)}</button>
    <div class="acText">
      <b>${name}</b>
      <small>${esc(sc.stage)} · ${sc.shotCount} shots</small>
      <p>${esc(sc.description)}</p>
      <div>
        <button ${play} class="scPlay">${icon('play')}Play</button>
        <button data-act="scSelect:${id}" aria-expanded="${open}" aria-controls="acts-${id}">${sc.chapters.length} acts ${icon('chevron')}</button>
        <button data-act="sceneEffects:${id}" title="Browse scene effects">VFX</button>
        <button data-act="sceneTool:${id}:nodes" title="Node graph" aria-label="Node graph">${icon('layers')}</button>
        <button data-act="sceneTool:${id}:nle" title="Timeline" aria-label="Timeline">${icon('film')}</button>
      </div>
    </div>
    <div id="acts-${id}" class="scActs" role="group" aria-label="${name} acts" ${open?'':'hidden'}>${open?actions(sc,esc):''}</div>
  </article>`
}

const poolFor=(state,favorites,scenes)=>queryScenes({query:state.query,category:state.saved?'favorites':'all',favorites},scenes)
const rowsFor=(state,pool)=>queryScenes({category:state.category},pool).filter(sc=>matches(sc,state.theme))

function pageControls(page,total){
  if(total<=1)return ''
  return '<nav class="scPages" aria-label="Scene pages">'+
    '<button data-act="scPage:prev" aria-label="Previous page" '+(page===0?'disabled':'')+'>'+icon('left')+'</button>'+
    '<span role="status">'+(page+1)+' / '+total+'</span>'+
    '<button data-act="scPage:next" aria-label="Next page" '+(page===total-1?'disabled':'')+'>'+icon('left')+'</button></nav>'
}

export function renderSceneCatalogHtml({esc=defaultEsc,state=initial(),favorites=new Set(),active,scenes=SCENES,themes=catalogThemes(scenes)}={}){
  const pool=poolFor(state,favorites,scenes)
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
    .map(([k,label])=>group('scCat:'+k,label,counts[k],k===state.category)).join('')
  const topics=themes.map((name,i)=>group('scTheme:'+i,name,themeCounts.get(name)??0,state.theme===name)).join('')
  return `<div class="scCatalog">
    <div class="acTop">
      <label>${icon('search')}<input type="search" autocomplete="off" id="scQuery" placeholder="Find a scene, character or spell" aria-label="Search scenes" value="${esc(state.query)}"></label>
      <button data-act="scSaved" aria-pressed="${state.saved}">${icon('star')}Saved</button>
      <button data-act="scRandom" ${list.length?'':'disabled'}>${icon('dice')}Random</button>
    </div>
    <div class="acLayout">
      <div class="acList" role="group" aria-label="Filter scenes">
        ${group('scCat:all','All scenes',pool.length,state.category==='all'&&!state.theme)}
        <section><b>Category</b>${categories}</section>
        <section><b>Theme</b>${topics}</section>
      </div>
      <div class="acResults">
        <div class="acInfo"><b>${list.length} / ${scenes.length} scenes</b>${pageControls(page,total)}${state.query||state.theme||state.saved||state.category!=='all'?'<button data-act="scReset">Clear filters</button>':''}</div>
        <div class="acGrid">${visible.map(sc=>card(sc,esc,favorites.has(sc.id),active===sc.id,state.expanded===sc.id)).join('')||
          '<div class="acEmpty">No matching scenes.</div>'}</div>
      </div>
    </div>
  </div>`
}

export function createSceneCatalog({dialog,showModal,esc=defaultEsc,getFavorites=()=>new Set(),onToggleFavorite,current=()=>null,play,scenes=SCENES}){
  const events=listeners()
  const themes=catalogThemes(scenes)
  let state=initial()
  function render(){
    return renderSceneCatalogHtml({esc,state,favorites:getFavorites(),active:current(),scenes,themes})
  }
  function open(){
    state.expanded=null
    showModal('scenes','Scene library','layers',render())
    dialog.querySelector('#scQuery')?.focus({preventScroll:true})
  }
  function refresh(keep=false){
    const body=dialog.querySelector('.scCatalog')
    if(!body)return
    const focused=dialog.ownerDocument.activeElement
    const editing=focused?.id==='scQuery'
    const action=focused?.closest?.('[data-act]')?.dataset.act
    const grid=body.querySelector('.acGrid'),sidebar=body.querySelector('.acList')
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
    const q=dialog.querySelector('#scQuery')
    if(!editing)q.value=state.query
    if(action){
      const same=[...dialog.querySelectorAll('[data-act]')].find(el=>el.dataset.act===action)
      const focus=same?.disabled?dialog.querySelector('.scPages button:enabled'):same
      focus?.focus({preventScroll:true})
    }
  }
  function random(filtered=false){
    const rows=filtered?rowsFor(state,poolFor(state,getFavorites(),scenes)):scenes
    const choices=rows.length>1?rows.filter(sc=>sc.id!==current()):rows
    if(choices.length)play(choices[Math.floor(Math.random()*choices.length)].id)
  }
  function action(a,k){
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
    state.query=e.target.value;state.expanded=null;state.page=0;refresh()
  })
  return {open,refresh,action,random,dispose:events.dispose,getState:()=>({...state})}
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
