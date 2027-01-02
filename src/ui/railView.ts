import {listeners} from '../engine/listeners.js'
import {t} from '../i18n/runtime.js'
import {byId} from '../catalog/collection.js'
import {filterBar,filterSheet} from './railFilters.js'
import {rowHeight,mountRailItem} from './railRow.js'
import {updateMarkup,translatedHtml as th} from './dom.js'

const overscan=3

function rowData(i,state,{rows,active,search,scope,facets}){
  const row=rows[i]
  // Show an explicitly selected variant instead of its default card while
  // retaining the exact titles of filtered, recent and favourite entries.
  if(i===active&&!search&&scope==='all'&&!Object.keys(facets).length)return byId.get(state.id)||row
  return row
}

function syncCursor(box,mounted,cursor){
  const focus=mounted.has(cursor)?'rail-row-'+cursor:null
  if(box.getAttribute('aria-activedescendant')!==focus){
    if(focus)box.setAttribute('aria-activedescendant',focus)
    else box.removeAttribute('aria-activedescendant')
  }
}

function scrollToRow(box,i,visible){
  const {top,height}=visible
  let next=top
  if(i*rowHeight<top)next=i*rowHeight
  else if((i+1)*rowHeight>top+height)next=Math.max(0,(i+1)*rowHeight-height)
  if(next!==top){
    box.scrollTop=next
    // Browser scroll limits and fractional zoom can clamp the request.
    visible.top=box.scrollTop||0
  }
}

export function createRailView({root,getCurrent,esc,icon,read}){
  let box,spacer,field,scopeSelect,refine,counter,empty,pending=0
  const mounted=new Map(),events=listeners()
  const $=selector=>root.querySelector(selector)
  function action(key,symbol,title){
    return '<button type="button" class="railControl" data-rail="'+key+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+icon(symbol)+'</button>'
  }

  function build(){
    dispose()
    const {search}=read()
    const title=th('common.effects'),hint=th('library.nameOrId')
    root.setAttribute('aria-label',t('library.quickEffectPicker'))
    root.style.setProperty('--railRow',rowHeight+'px')
    root.innerHTML=`<div class="railHeading" title="${th('controls.dragToMoveDoubleClickToReset')}">`+icon('grip')+'<strong class="serif">'+title+'</strong>'+
      '<span class="railCounter" role="status" aria-live="polite"></span>'+
        `<button class="flat openStudies" data-act="spellReview" title="${th('library.reviewNineArcaneForms')}" aria-label="${th('library.reviewNineArcaneForms')}">${th('library.review')}</button>`+
      `<button class="flat railSceneFx" data-act="sceneEffects" title="${th('navigation.sceneEffects')}" aria-label="${th('navigation.sceneEffects')}">`+icon('film')+'</button>'+
      action('prev','left',t('library.previousEffect'))+
      action('next','right',t('library.nextEffect'))+
      action('close','close',t('library.hideList'))+'</div>'+
      '<div class="railFilters"><label class="railSearch">'+icon('search')+
      '<input class="inp" type="search" autocomplete="off" spellcheck="false" id="railQuery" placeholder="'+hint+`" aria-label="${th('library.searchEffects')}"></label>`+
      '<div id="railScope" class="railScopeNav"></div><div id="railRefine" hidden></div></div>'+
      '<div class="railView" role="listbox" aria-label="'+title+'" tabindex="0" aria-orientation="vertical">'+
      '<div class="railSpace" role="presentation"></div></div><div class="railEmpty" hidden></div>'
    box=$('.railView');spacer=$('.railSpace');field=$('#railQuery');counter=$('.railCounter')
    scopeSelect=$('#railScope');refine=$('#railRefine');empty=$('.railEmpty')
    field.value=search
    events.on(box,'scroll',queuePaint,{passive:true})
    events.on(box,'focus',()=>reveal(read().cursor))
    updateFilters()
    return {box,field,counter,refine}
  }

  function positionFilters(){
    const {expanded,shown}=read()
    if(!expanded||!shown)return
    const rect=root.getBoundingClientRect()
    const right=window.innerWidth-rect.right
    refine.classList.toggle('onRight',right>rect.left)
    refine.classList.toggle('inRail',Math.max(right,rect.left)<342)
  }
  function updateTotal(){
    const {rows}=read()
    const done=$('.filterDone')
    if(done)done.textContent=rows.length?t('workspace.showResults',{count:rows.length}):t('library.noResultsEditFilters')
  }
  function updateFilters(){
    const {scope,facets,expanded,tab}=read()
    updateMarkup(scopeSelect,filterBar(scope,facets,expanded,icon,esc))
    refine.hidden=!expanded
    if(!expanded)return
    updateMarkup(refine,filterSheet(facets,tab,icon,esc))
    positionFilters()
    updateTotal()
  }

  // Window over the filtered sequence. The spacer owns the scroll range,
  // while a three-row buffer keeps images ready for the next screenful.
  function viewport(){
    if(!box||box.hidden)return null
    return {top:box.scrollTop||0,height:box.clientHeight||410}
  }
  function paint(){
    const current=read()
    if(!current.shown||!box||box.hidden)return
    paintRows(current,viewport())
  }
  function paintRows(current,{top,height}){
    const {rows,active,cursor,facets}=current
    const {state,fav}=getCurrent()
    const first=Math.max(0,Math.floor(top/rowHeight)-overscan)
    const last=Math.min(rows.length,first+Math.ceil(height/rowHeight)+overscan*2+1)
    for(const [i,node] of mounted){
      if(i<first||i>=last){node._detachThumb?.();node.remove();mounted.delete(i)}
    }
    for(let i=first;i<last;i++){
      const e=rowData(i,state,current),isFav=fav.has(e.id)
      let node=mounted.get(i)
      if(!node||+node.dataset.railId!==e.id||node.dataset.favorite!==(isFav?'1':'0')){
        node?._detachThumb?.()
        node?.remove()
        node=mountRailItem(spacer,{index:i,entry:e,isFav,state,total:rows.length,weapon:facets.weapon,icon,esc})
        mounted.set(i,node)
      }
      const selected=String(i===active)
      if(node.getAttribute('aria-selected')!==selected)node.setAttribute('aria-selected',selected)
      node.classList.toggle('railFocus',i===cursor)
    }
    syncCursor(box,mounted,cursor)
  }
  function queuePaint(){
    if(pending||!read().shown)return
    if(!globalThis.requestAnimationFrame){paint();return}
    pending=requestAnimationFrame(()=>{pending=0;paint()})||0
  }
  function reveal(i,measured?){
    const current=read()
    if(i<0||!box||box.hidden||!current.shown)return
    const visible=measured??viewport()
    scrollToRow(box,i,visible)
    paintRows(current,visible)
  }
  function renderRows(){
    const {rows,search,scope}=read()
    for(const node of mounted.values())node._detachThumb?.()
    mounted.clear()
    spacer.replaceChildren()
    spacer.style.height=rows.length*rowHeight+'px'
    updateTotal()
    box.hidden=!rows.length
    empty.hidden=!!rows.length
    if(!rows.length){
      const reason=search?t('library.noMatchingEffects2'):scope==='favorites'?t('library.starAnEffectToSaveItHere'):scope==='recent'?t('library.chooseAnEffectToStart'):t('library.noEffects')
      const reset=search?t('library.clearSearch'):t('library.allEffects')
      updateMarkup(empty,'<p>'+reason+'</p><button type="button" data-rail="reset">'+reset+'</button>')
    }
    box.scrollTop=0
  }
  function invalidate(index){
    const node=mounted.get(index)
    if(!node)return
    node._detachThumb?.()
    node.remove()
    mounted.delete(index)
  }
  function navigate(e,pick,move){
    const {rows,cursor}=read()
    const page=Math.max(1,Math.floor(box.clientHeight/rowHeight))
    const moves={ArrowDown:1,ArrowUp:-1,PageDown:page,PageUp:-page,Home:-rows.length,End:rows.length}
    if(Object.hasOwn(moves,e.key)){
      e.preventDefault();e.stopPropagation()
      move(Math.min(rows.length-1,Math.max(0,cursor+moves[e.key])))
    }else if(e.key==='Enter'||e.key===' '){
      e.preventDefault();e.stopPropagation();pick(cursor)
    }
  }
  function dispose(){
    events.dispose()
    if(pending)globalThis.cancelAnimationFrame?.(pending)
    pending=0
    for(const node of mounted.values())node._detachThumb?.()
    mounted.clear()
  }
  return {build,paint,queuePaint,viewport,reveal,renderRows,positionFilters,updateFilters,invalidate,navigate,dispose}
}
