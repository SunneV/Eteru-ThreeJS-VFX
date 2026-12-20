import {listeners} from '../engine/listeners.js'
import {groupKey} from '../catalog/groups.js'
import {createRailView} from './railView.js'
import {railCollection,railResults} from './railResults.js'

const mediaQuery='(min-width:1050px)'
const wide=()=>globalThis.matchMedia?.(mediaQuery)?.matches??globalThis.innerWidth>=1050

export function createRail({root,getCurrent,esc,select,icon,anticipate}){
  const events=listeners()
  let large=wide(),shown=large,scope='all',search='',facets={},expanded=false,tab='action'
  let collection=null,recentOrder=[],rows=[],active=-1,cursor=-1
  let signature='',stale=true
  let box,field,refine,counter
  const $=selector=>root.querySelector(selector)
  const view=createRailView({
    root,events,getCurrent,esc,icon,read:()=>({shown,scope,search,facets,expanded,tab,rows,active,cursor})
  })
  const {paint,queuePaint,reveal,positionFilters,updateFilters}=view
  function updateRows(state,fav,recent){
    const result=railResults({scope,search,collection,facets,recentOrder,state,fav,recent})
    rows=result.rows
    recentOrder=result.recentOrder
    view.renderRows()
  }
  let previousID=-1,previousFavorites='',previousRecent='',metadata=''
  function sync(){
    const button=document.getElementById('railToggle')
    root.hidden=!shown
    document.body.classList.toggle('withRail',shown)
    button?.setAttribute('aria-controls',root.id)
    button?.setAttribute('aria-expanded',String(shown))
    if(!shown)return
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
      active=rows.findIndex(e=>e.id===state.id)
      if(active<0&&!search&&(scope==='all'||scope==='family'||scope==='collection'||scope==='featured')){
        const k=groupKey(state)
        active=rows.findIndex(e=>groupKey(e)===k)
      }
      cursor=active>=0?active:rows.length?0:-1
      counter.textContent=active<0?String(rows.length):(active+1)+' / '+rows.length
      for(const control of root.querySelectorAll('[data-rail="prev"],[data-rail="next"]'))control.disabled=!rows.length||rows.length===1&&active===0
      if(active>=0)reveal(active)
    }
    if(refreshed||changed||previousFavorites!==favoriteKey||metadata!==caption)paint()
    metadata=caption
    stale=false;signature=key;previousID=state.id
    previousFavorites=favoriteKey;previousRecent=recentKey
  }
  function pick(i){
    if(!rows[i])return
    const id=rows[i].id
    select(id,facets.weapon)
    sync()
  }
  function step(dir){
    if(!shown)return false
    sync()
    if(rows.length)pick(active===-1?dir>0?0:rows.length-1:(active+dir+rows.length)%rows.length)
    return true
  }
  function toggle(value=!shown){
    shown=!!value
    sync()
    if(shown){positionFilters();reveal(active);paint()}
    else document.getElementById('railToggle')?.focus?.({preventScroll:true})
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
  function refresh(){
    if(!box)return
    stale=true
    sync()
  }
  return {sync,step,toggle,setCollection,refresh,dispose,get visible(){return shown}}
}
