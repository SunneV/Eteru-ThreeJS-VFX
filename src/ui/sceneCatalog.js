// Scalable 2-pane Choreography & Scene Catalog modal UI.
import {SCENE_BY_ID,SCENE_CATEGORIES,SCENES,queryScenes,sceneCategoryCounts,sceneStages} from '../catalog/scenes.js'
import {icon} from './icons.js'

const defaultEsc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

function renderHeroDetail(sc,favSet,esc){
  if(!sc)return '<div class="scEmpty"><h3>No matching choreographies</h3><p>Try clearing search or category filters, or add a new choreography following <code>docs/SCENES.md</code>.</p><button type="button" class="action" data-act="scReset">Clear filters</button></div>'
  const isFav=favSet.has(sc.id)
  const swatches=sc.palette.map(c=>`<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')
  const actorPills=sc.actors.map(a=>`<span class="scBadge">${esc(a.side)}: ${esc(a.label)}</span>`).join('')
  const chapters=(sc.chapters??[]).map(ch=>`
    <button type="button" class="scChapterCard" data-act="playScene:${esc(sc.id)}:${ch.timeRange[0]}">
      <div class="scChapHead">
        <span class="scActTag">${esc(ch.act)}</span>
        <span class="scTime">${ch.timeRange[0].toFixed(1)}s–${ch.timeRange[1].toFixed(1)}s</span>
      </div>
      <strong class="scChapTitle">${esc(ch.title)}</strong>
      <p class="scChapDesc">${esc(ch.summary)}</p>
      <div class="scBlockTags">${ch.blocks.map(b=>`<code>${esc(b.replace(/^blk-/,''))}</code>`).join('')}</div>
    </button>
  `).join('')

  return `
    <div class="scHeroCard">
      <div class="scPaletteStrip">${swatches}</div>
      <div class="scHeroBody">
        <div class="scMetaTop">
          <span class="scCat">${esc(sc.category)} · ${esc(sc.scale||'epic').toUpperCase()}</span>
          <span class="scStats">${sc.duration.toFixed(0)}s · ${sc.shotCount} Shots · ${(sc.chapters??[]).length} Acts${sc.actorCount?' · '+sc.actorCount+' Actors':''}</span>
        </div>
        <div class="scTitleRow">
          <h3>${esc(sc.name)}</h3>
          <button type="button" class="flat scFavBtn" data-act="scFav:${esc(sc.id)}" aria-pressed="${isFav}" title="Favorite choreography">${icon('star',isFav)}</button>
        </div>
        <p class="scSub">${esc(sc.subtitle)}</p>
        <p class="scDesc">${esc(sc.description)}</p>
        <div class="scCastRow">
          <span class="scBadge scStageBadge">Stage: ${esc(sc.stage)}</span>
          ${actorPills}
          ${sc.reference?`<span class="scBadge">Ref: ${esc(sc.reference)}</span>`:''}
        </div>
        <div class="scActions">
          <button type="button" class="action green" data-act="playScene:${esc(sc.id)}:0">Play Full ${sc.duration.toFixed(0)}s Scene</button>
          <button type="button" class="action" data-act="sceneTool:${esc(sc.id)}:nodes">Node Graph (N)</button>
          <button type="button" class="action" data-act="sceneTool:${esc(sc.id)}:nle">NLE Sequencer (T)</button>
          <button type="button" class="action" data-act="shareDoc">Copy #doc= Share URL</button>
          <button type="button" class="action" data-act="livePop">Live MCP</button>
        </div>
      </div>
    </div>
    <div class="scSectionHead">
      <strong>${(sc.chapters??[]).length}-Act Choreography Breakdown</strong>
      <span>Click any Act to jump straight to its timestamp · Prewarms WebGL shaders before playback</span>
    </div>
    <div class="scChapterGrid">${chapters}</div>
    <div class="scSourceFoot">Source manifest: <code>${esc(sc.file)}</code> · Registry: <code>src/catalog/scenes.js</code> · Guide: <code>docs/SCENES.md</code></div>
  `
}

export function renderSceneCatalogHtml(opts={}){
  const esc=opts.esc||defaultEsc
  const favSet=opts.favorites||new Set()
  const state=opts.state||{category:'all',query:'',stage:'all',sort:'featured',selectedId:SCENES[0]?.id}
  const counts=sceneCategoryCounts(favSet)
  const stages=sceneStages()
  const list=queryScenes({category:state.category,query:state.query,stage:state.stage,sort:state.sort,favorites:favSet})
  const selected=list.find(s=>s.id===state.selectedId)||list[0]||null

  const sideItems=[...SCENE_CATEGORIES,['favorites','Favorites']].map(([key,label])=>{
    const n=counts[key]??0
    const active=state.category===key
    return `<button type="button" class="scCatBtn" data-act="scCat:${esc(key)}" aria-pressed="${active}"><span>${esc(label)}</span><small>${n}</small></button>`
  }).join('')

  const stageSelect=stages.length>1
    ?`<select class="scStageSelect" data-sc-stage aria-label="Filter stage"><option value="all">All stages</option>${stages.map(st=>`<option value="${esc(st)}" ${state.stage===st?'selected':''}>${esc(st)}</option>`).join('')}</select>`
    :''

  const cards=list.map(sc=>{
    const isSel=selected?.id===sc.id
    const swatches=sc.palette.map(c=>`<i style="background:${esc(c)}"></i>`).join('')
    return `
      <div class="scListCard${isSel?' active':''}">
        <button type="button" class="scCardSelect" data-act="scSelect:${esc(sc.id)}">
          <span class="scCardSwatches">${swatches}</span>
          <span class="scCardInfo">
            <b>${esc(sc.name)}</b>
            <small>${esc(sc.category)} · ${sc.duration.toFixed(0)}s · ${(sc.chapters??[]).length} acts · ${sc.shotCount} shots</small>
          </span>
        </button>
        <button type="button" class="seg scQuickPlay" data-act="playScene:${esc(sc.id)}:0" title="Play ${esc(sc.name)}">${icon('play')}<span>Play</span></button>
      </div>
    `
  }).join('')

  return `
    <div class="scCatalog scWrap">
      <aside class="scSidebar" aria-label="Choreography categories">
        <p class="eyebrow">Choreographies</p>
        ${sideItems}
        <div class="scSideNote">
          <strong>Adding scenes</strong>
          <small>Drop <code>.scene.json</code> into <code>scenes/</code> and register in <code>src/catalog/scenes.js</code> (<code>docs/SCENES.md</code>).</small>
        </div>
      </aside>
      <div class="scMain">
        <div class="scToolbar">
          <label class="search scSearch">${icon('search')}<input id="scQuery" class="inp" type="search" autocomplete="off" aria-label="Search choreographies" placeholder="Search scene, actor, act, block, tag..." value="${esc(state.query)}"></label>
          ${stageSelect}
          <select data-sc-sort aria-label="Sort choreographies">
            <option value="featured" ${state.sort==='featured'?'selected':''}>Featured</option>
            <option value="name" ${state.sort==='name'?'selected':''}>Name A–Z</option>
            <option value="longest" ${state.sort==='longest'?'selected':''}>Longest</option>
            <option value="shortest" ${state.sort==='shortest'?'selected':''}>Shortest</option>
            <option value="acts" ${state.sort==='acts'?'selected':''}>Most Acts</option>
          </select>
          <button type="button" class="action" data-act="scReset" title="Reset filters">${icon('restart')}</button>
        </div>
        <div class="scListHead"><span>Showing ${list.length} of ${SCENES.length} choreographies</span></div>
        ${list.length>1||state.query||state.category!=='all'||state.stage!=='all'?`<div class="scList">${cards}</div>`:''}
        <div class="scDetail">${renderHeroDetail(selected,favSet,esc)}</div>
      </div>
    </div>
  `
}

export function createSceneCatalog({dialog,showModal,esc=defaultEsc,getFavorites=()=>new Set(),onToggleFavorite}){
  const state={category:'all',query:'',stage:'all',sort:'featured',selectedId:SCENES[0]?.id??null}

  function render(){
    const favorites=getFavorites()
    const body=renderSceneCatalogHtml({esc,favorites,state})
    showModal('scenes','Choreography & Scene Catalog','layers',body)
    const countEl=dialog.querySelector('.count')
    if(countEl){
      const shown=queryScenes({...state,favorites}).length
      countEl.textContent=shown+' / '+SCENES.length
    }
  }

  function refresh(){
    if(!dialog.querySelector('.scCatalog'))return
    const q=dialog.querySelector('#scQuery')
    const selStart=q?.selectionStart??null
    render()
    const qNext=dialog.querySelector('#scQuery')
    if(qNext&&selStart!=null){qNext.focus();qNext.setSelectionRange(selStart,selStart)}
  }

  function action(a,k){
    if(a==='scCat'){state.category=k||'all';refresh();return}
    if(a==='scSelect'){state.selectedId=SCENE_BY_ID[k]?k:state.selectedId;refresh();return}
    if(a==='scFav'){onToggleFavorite?.(k);refresh();return}
    if(a==='scReset'){
      state.category='all';state.query='';state.stage='all';state.sort='featured';state.selectedId=SCENES[0]?.id??null
      refresh()
    }
  }

  dialog.addEventListener('input',e=>{
    if(!dialog.querySelector('.scCatalog'))return
    if(e.target.id==='scQuery'){state.query=e.target.value;refresh()}
    else if(e.target.matches('[data-sc-sort]')){state.sort=e.target.value;refresh()}
    else if(e.target.matches('[data-sc-stage]')){state.stage=e.target.value;refresh()}
  })

  return {open:render,refresh,action,getState:()=>({...state})}
}
