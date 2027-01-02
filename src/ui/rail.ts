import {listeners} from '../engine/listeners.js'
import {groupKey} from '../catalog/groups.js'
import {createRailView} from './railView.js'
import {railCollection,railResults} from './railResults.js'

const mediaQuery='(min-width:1050px)'
const wide=()=>globalThis.matchMedia?.(mediaQuery)?.matches??globalThis.innerWidth>=1050

function showRail(root,shown){
  const button=document.getElementById('railToggle')
  const hidden=!shown
  if(root.hidden!==hidden)root.hidden=hidden
  document.body.classList.toggle('withRail',shown)
  if(button&&button.getAttribute('aria-controls')!==root.id)button.setAttribute('aria-controls',root.id)
  if(button&&button.getAttribute('aria-expanded')!==String(shown))button.setAttribute('aria-expanded',String(shown))
}

function selectedRow(rows,state,scope,search){
  const index=rows.findIndex(entry=>entry.id===state.id)
  if(index>=0||search)return index
  if(scope==='all'||scope==='family'||scope==='collection'||scope==='featured'){
    const key=groupKey(state)
    return rows.findIndex(entry=>groupKey(entry)===key)
  }
  return -1
}

function updateNavigation(root,counter,active,total){
  const label=active<0?String(total):(active+1)+' / '+total
  if(counter.textContent!==label)counter.textContent=label
  const disabled=!total||total===1&&active===0
  for(const control of root.querySelectorAll('[data-rail="prev"],[data-rail="next"]')){
    if(control.disabled!==disabled)control.disabled=disabled
  }
}

export function createRail({root,getCurrent,esc,select,icon,anticipate=undefined}){
  const events=listeners()
  let suspended=false,large=wide(),shown=large,scope='all',search='',facets:{weapon?:string}={},expanded=false,tab='action'
  let collection=null,recentOrder=[],rows=[],active=-1,cursor=-1
  let signature='',stale=true
  let box,field,refine,counter,pickViewport
  const $=selector=>root.querySelector(selector)
  const visible=()=>shown&&!suspended
  const view=createRailView({
    root,getCurrent,esc,icon,read:()=>({shown:visible(),scope,search,facets,expanded,tab,rows,active,cursor})
  })
  const {paint,queuePaint,reveal,positionFilters,updateFilters}=view
  function updateRows(state,fav,recent){
    pickViewport=null
    const result=railResults({scope,search,collection,facets,recentOrder,state,fav,recent})
    rows=result.rows
    recentOrder=result.recentOrder
    view.renderRows()
  }
  let previousID=-1,previousFavorites='',previousRecent='',metadata=''
  function sync(){
    showRail(root,visible())
    if(!visible())return
    if(!box)({box,field,counter,refine}=view.build())
    const {state,fav,recent}=getCurrent()
    const recentKey=scope==='recent'?recent.join(','):''
    const favoriteKey=scope==='favorites'?[...fav].join(','):String(fav.size)+'/'+fav.has(state.id)
    const key=JSON.stringify([scope,facets,search])
    const refreshed=stale||signature!==key||previousRecent!==recentKey||scope==='favorites'&&previousFavorites!==favoriteKey
    if(refreshed)updateRows(state,fav,recent)
    const caption=[state.id,state.count,state.duration,state.energy,state.rate,state.loop,state.shieldMode].join('|')
    const changed=previousID!==state.id
    if(metadata!==caption)view.invalidate(active)
    if(refreshed||changed){
      active=selectedRow(rows,state,scope,search)
      cursor=active>=0?active:rows.length?0:-1
      updateNavigation(root,counter,active,rows.length)
      if(active>=0)reveal(active,pickViewport)
      else paint()
    }else if(previousFavorites!==favoriteKey||metadata!==caption)paint()
    metadata=caption
    stale=false;signature=key;previousID=state.id
    previousFavorites=favoriteKey;previousRecent=recentKey
  }
  function pick(i){
    if(!rows[i])return
    // Read geometry before selection rewrites the HUD. A synchronous
    // activation can refresh the rail inside select. A later async commit
    // measures the then-current list instead of using this old snapshot.
    const previous=pickViewport
    pickViewport=view.viewport()
    try{
      select(rows[i].id,facets.weapon)
      sync()
    }finally{pickViewport=previous}
  }
  function step(dir){
    if(!visible())return false
    sync()
    if(rows.length)pick(active===-1?dir>0?0:rows.length-1:(active+dir+rows.length)%rows.length)
    return true
  }
  // A full-screen workspace owns the viewport. Keep the user's choice and
  // filter intact without building an invisible rail or its WebGL previews.
  function suspend(value){
    if(suspended===value)return
    suspended=value
    sync()
  }
  function toggle(value=!shown){
    shown=!!value
    sync()
    if(shown){
      positionFilters()
      if(active>=0)reveal(active)
      else paint()
    }else document.getElementById('railToggle')?.focus?.({preventScroll:true})
  }
  function setCollection(items){
    collection=railCollection(items)
    scope=collection.length?'collection':'all'
    search='';facets={};stale=true
    if(box){field.value='';updateFilters()}
    sync()
  }
  function setScope(value){
    const {recent}=getCurrent()
    scope=value
    if(scope==='all'&&!Object.keys(facets).length)tab='action'
    if(scope==='recent')recentOrder=recent.slice()
    search='';field.value=''
    updateFilters();stale=true;sync()
  }
  events.on(root,'click',event=>{
    if(event.target.closest('[data-act]'))return
    const control=event.target.closest('button')?.dataset
    if(control?.rail==='filters'){
      if(event.target.closest('.filterDone')&&!rows.length)return
      expanded=!expanded;updateFilters();queuePaint()
      $(expanded?'[data-tab][aria-pressed=true]':'[aria-controls=railRefine]')?.focus?.({preventScroll:true})
      return
    }
    if(control?.tab){
      tab=control.tab;updateFilters()
      $('[data-tab="'+tab+'"]')?.focus?.({preventScroll:true})
      return
    }
    if(control?.rail==='clear'){facets={};updateFilters();sync();return}
    if(control?.scope){setScope(scope===control.scope?'all':control.scope);return}
    if(control?.filter){
      const [k,v]=control.filter.split(':')
      if(facets[k]===v)delete facets[k]
      else facets[k]=v
      const scroll=$('.filterBody')?.scrollTop||0
      updateFilters();sync()
      if(expanded){
        $('.filterBody').scrollTop=scroll
        refine.querySelector('[data-filter="'+control.filter+'"]')?.focus?.({preventScroll:true})
      }
      return
    }
    const row=event.target.closest('[data-rail-id]')
    if(row){pick(+row.getAttribute('aria-posinset')-1);return}
    const action=event.target.closest('[data-rail]')?.dataset.rail
    if(action==='close')toggle(false)
    if(action==='next'||action==='prev')step(action==='next'?1:-1)
    if(action==='reset'){
      if(search){field.value='';search='';sync();field.focus()}
      else{facets={};setScope('all')}
    }
  })
  function change(event){
    const el=event.target
    if(el===field){
      const q=el.value.trim()
      if(q!==search){search=q;sync();anticipate?.(q&&rows.length===1?rows[0].id:null)}
    }
  }
  events.on(root,'input',change)
  events.on(root,'change',change)
  events.on(root,'keydown',e=>{
    if(e.isComposing)return
    if(e.key==='Escape'){
      e.preventDefault();e.stopPropagation()
      if(expanded){expanded=false;updateFilters();$('[aria-controls=railRefine]')?.focus?.()}
      else if(search){search='';field.value='';sync();field.focus()}
      else toggle(false)
      return
    }
    if(e.target===field&&e.key==='Enter'){e.preventDefault();pick(0);return}
    if(e.target===field&&e.key==='ArrowDown'&&rows.length){e.preventDefault();box.focus();return}
    if(e.target!==box){
      if(e.key===' '&&e.target.closest('button'))e.stopPropagation()
      return
    }
    view.navigate(e,pick,index=>{cursor=index;reveal(cursor)})
  })
  events.on(window,'resize',()=>{
    pickViewport=null
    positionFilters()
    const next=wide()
    if(large!==next){large=next;shown=next;sync()}
    queuePaint()
  })
  events.on(root,'pointerup',positionFilters)
  const observer=globalThis.ResizeObserver&&new ResizeObserver(queuePaint)
  observer?.observe(root)
  function dispose(){
    shown=false
    events.dispose()
    observer?.disconnect()
    view.dispose()
  }
  function localize(){
    if(!box)return
    const top=box.scrollTop,filterTop=$('.filterBody')?.scrollTop
    ;({box,field,counter,refine}=view.build())
    stale=true
    sync()
    if(visible()){
      box.scrollTop=top
      if(filterTop&&$('.filterBody'))$('.filterBody').scrollTop=filterTop
      paint()
    }
  }
  function refresh(){
    if(!box)return
    stale=true
    sync()
  }
  return {sync,step,toggle,suspend,setCollection,refresh,localize,dispose,get visible(){return visible()}}
}
