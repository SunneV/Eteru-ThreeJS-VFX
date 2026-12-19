import {controlsOf} from '../core/registry.js'
import {byId,effects} from '../catalog/collection.js'
import {artOfCategory} from './categoryArt.js'
import {cards,filters,queryCards,groupKey,playback,variations} from '../catalog/groups.js'
import {taxonomyOf} from '../catalog/taxonomy.js'
import {equipmentFor,EQUIPMENT_LABELS} from '../catalog/compatibility.js'
import {fitsContext} from '../catalog/contextFilters.js'
import {filterBar,filterSheet} from './railFilters.js'
import {equipmentIcon} from './equipment.js'
import {actionProfile} from '../catalog/actions.js'
import {names} from '../i18n/lang.js'
import {attachThumb,stillFor} from './thumbs.js'
import {engraving} from './icons.js'

const rowHeight=48,overscan=3
const frameFor=stillFor
const mediaQuery='(min-width:1050px)'
const wide=()=>globalThis.matchMedia?.(mediaQuery)?.matches??globalThis.innerWidth>=1050

export function createRail({root,getCurrent,esc,select,icon,anticipate}){
  let large=wide(),shown=large,scope='all',search='',facets={},expanded=false,tab='action'
  let collection=null,collectionLabel='',recentOrder=[],rows=[],active=-1,cursor=-1
  let signature='',pending=0,stale=true
  let box,spacer,field,scopeSelect,refine,counter,empty
  const mounted=new Map()
  const $=selector=>root.querySelector(selector)
  function action(key,symbol,title){
    return '<button type="button" class="railControl" data-rail="'+key+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+icon(symbol)+'</button>'
  }

  function build(){
    const title='Effects',hint='Name or #ID'
    root.setAttribute('aria-label','Quick effect picker')
    root.style.setProperty('--railRow',rowHeight+'px')
    root.innerHTML='<div class="railHeading" title="Drag to move · Double-click to reset">'+icon('grip')+'<strong class="serif">'+title+'</strong>'+
      '<span class="railCounter" role="status" aria-live="polite"></span>'+
        '<button class="flat openStudies" data-act="spellReview" title="Review nine Arcane Forms" aria-label="Review nine Arcane Forms">Review</button>'+
      '<button class="flat railSceneFx" data-act="sceneEffects" title="Scene effects" aria-label="Scene effects">'+icon('film')+'</button>'+
      action('prev','left','Previous effect')+
      action('next','right','Next effect')+
      action('close','close','Hide list')+'</div>'+
      '<div class="railFilters"><label class="railSearch">'+icon('search')+
      '<input class="inp" type="search" autocomplete="off" spellcheck="false" id="railQuery" placeholder="'+hint+'" aria-label="Search effects"></label>'+
      '<div id="railScope" class="railScopeNav"></div><div id="railRefine" hidden></div></div>'+
      '<div class="railView" role="listbox" aria-label="'+title+'" tabindex="0" aria-orientation="vertical">'+
      '<div class="railSpace" role="presentation"></div></div><div class="railEmpty" hidden></div>'
    box=$('.railView');spacer=$('.railSpace');field=$('#railQuery');counter=$('.railCounter')
    scopeSelect=$('#railScope');refine=$('#railRefine');empty=$('.railEmpty')
    field.value=search
    box.addEventListener('scroll',queuePaint,{passive:true})
    box.addEventListener('focus',()=>{if(cursor>=0)reveal(cursor)})
    updateFilters()
    signature='';stale=true
  }

  function positionFilters(){
    if(!expanded||!shown)return
    const rect=root.getBoundingClientRect()
    const right=window.innerWidth-rect.right
    refine.classList.toggle('onRight',right>rect.left)
    refine.classList.toggle('inRail',Math.max(right,rect.left)<342)
  }
  function updateTotal(){
    const done=$('.filterDone')
    if(done)done.textContent=rows.length?'Show '+rows.length+' '+(rows.length===1?'result':'results'):'No results · Edit filters'
  }
  function updateFilters(){
    scopeSelect.innerHTML=filterBar(scope,facets,expanded,icon,esc)
    refine.hidden=!expanded
    if(!expanded)return
    refine.innerHTML=filterSheet(facets,tab,icon,esc)
    positionFilters()
    updateTotal()
  }

  function rowData(i,state){
    const row=rows[i]
    // Show an explicitly selected variant instead of its default card while
    // retaining the exact titles of filtered, recent and favourite entries.
    if(i===active&&!search&&scope==='all'&&!Object.keys(facets).length)return byId.get(state.id)||row
    return row
  }
  function mount(i,e,isFav,state){
    const node=document.createElement('div')
    node.className='railItem';node.id='rail-row-'+i
    node.dataset.railId=e.id
    node.dataset.favorite=isFav?'1':'0'
    node.setAttribute('role','option')
    node.setAttribute('aria-posinset',i+1)
    node.setAttribute('aria-setsize',rows.length)
    node.style.top=(i*rowHeight)+'px'
    const current=e.id===state.id?state:e
    const [title,desc]=names(e)
    const name=controlsOf(current).count?title.replace(/\s*×\d+$/,'')+' ×'+current.count:title
    const type=playback(current),label=type==='loop'?'Loop':type==='still'?'Static':'One-shot'
    const duration=current.duration/((current.energy||1)*(current.rate||1))
    const timing=type==='still'?label:duration.toFixed(1)+' s'
    const tax=taxonomyOf(e)
    const profile=actionProfile(e),gear=equipmentFor(e,profile)
    const n=variations(e).length
    const group=profile.label+(n>1?' · '+n+' variants':' · '+tax.element)
    const tryAction=(key,svg,label)=>'<button type="button" class="railQuickUse" data-act="tryFx:'+e.id+':'+key+
      '" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+svg+'</button>'
    const image=frameFor(e)
    const preview=image?'<img loading="lazy" decoding="async" alt="">':engraving(artOfCategory(e)||'gem')
    node.title='#'+e.id+' · '+name+' · '+label+'\n'+desc
    node.setAttribute('aria-label','#'+e.id+' '+name+', '+label+(type==='still'?'':', '+timing))
    node.innerHTML='<span class="railPic">'+preview+'</span><span class="railCaption"><b>'+esc(name)+'</b>'+
      '<small><span>#'+e.id+'</span><span>'+esc(group)+'</span></small></span>'+
      tryAction('off',isFav?icon('star',true):icon('play'),'Just VFX · '+timing)+
      '<button type="button" class="railQuickUse" data-act="openCreative:'+e.id+'" title="Open #'+e.id+' in Creative Studio" aria-label="Open #'+e.id+' in Creative Studio">'+icon('wand')+'</button>'+
      (profile.action==='duel'?'':tryAction((facets.weapon||gear.recommended),equipmentIcon((facets.weapon||gear.recommended)),profile.label+' · '+EQUIPMENT_LABELS[(facets.weapon||gear.recommended)]))
    if(image)node.querySelector('img').src=image
    else{
      node.style.setProperty('--railBase',e.colors[0])
      node.style.setProperty('--railMid',e.colors[1])
      node.style.setProperty('--railTip',e.colors[2])
    }
    spacer.appendChild(node)
    if(!image)node._detachThumb=attachThumb(node.querySelector('.railPic'),e,state)
    mounted.set(i,node)
    return node
  }
  // Window over the filtered sequence. The spacer owns the scroll range,
  // while a three-row buffer keeps images ready for the next screenful.
  function paint(){
    if(!shown||!box||box.hidden)return
    const {state,fav}=getCurrent()
    const first=Math.max(0,Math.floor((box.scrollTop||0)/rowHeight)-overscan)
    const last=Math.min(rows.length,first+Math.ceil((box.clientHeight||410)/rowHeight)+overscan*2+1)
    for(const [i,node] of mounted){
      if(i<first||i>=last){node._detachThumb?.();node.remove();mounted.delete(i)}
    }
    for(let i=first;i<last;i++){
      const e=rowData(i,state),isFav=fav.has(e.id)
      let node=mounted.get(i)
      if(!node||+node.dataset.railId!==e.id||node.dataset.favorite!==(isFav?'1':'0')){
        node?._detachThumb?.();node?.remove();node=mount(i,e,isFav,state)
      }
      node.setAttribute('aria-selected',String(i===active))
      node.classList.toggle('railFocus',i===cursor)
    }
    if(mounted.has(cursor))box.setAttribute('aria-activedescendant','rail-row-'+cursor)
    else box.removeAttribute('aria-activedescendant')
  }
  function queuePaint(){
    if(pending||!shown)return
    if(!globalThis.requestAnimationFrame){paint();return}
    pending=requestAnimationFrame(()=>{pending=0;paint()})||0
  }
  function reveal(i){
    if(i<0||!box||!shown)return
    const top=box.scrollTop||0,height=box.clientHeight||410
    if(i*rowHeight<top)box.scrollTop=i*rowHeight
    else if((i+1)*rowHeight>top+height)box.scrollTop=Math.max(0,(i+1)*rowHeight-height)
    paint()
  }
  function updateRows(state,fav,recent){
    const f=filters()
    if(scope!=='collection')f.group=scope
    // Preserve a stable stepping order while choosing items in Recent.
    // The global MRU list is refreshed on re-entry to this filter.
    if(scope==='recent'){
      const known=new Set(recentOrder),allowed=new Set(recent)
      recentOrder=[...recent.filter(id=>!known.has(id)),...recentOrder.filter(id=>allowed.has(id))]
    }
    if(scope==='collection'){
      if(!search)rows=collection
      else{
        const matches=queryCards(f,search,fav,recent,state.style)
        if(/^#?\d+$/.test(search)){
          rows=matches.filter(e=>collection.some(row=>groupKey(e)===groupKey(row)))
        }else{
          const keys=new Set(matches.map(groupKey))
          rows=collection.filter(e=>keys.has(groupKey(e)))
        }
      }
    }else rows=scope==='all'&&!search?cards:queryCards(f,search,fav,scope==='recent'?recentOrder:recent,state.style)
    if(Object.keys(facets).length){
      const match=facets
      rows=rows.flatMap(row=>{
        if(fitsContext(row,match))return [row]
        if(scope!=='all'||/^#?\d+$/.test(search))return []
        const variant=variations(row).find(e=>fitsContext(e,match))
        return variant?[variant]:[]
      })
    }
    for(const node of mounted.values())node._detachThumb?.()
    mounted.clear()
    spacer.replaceChildren()
    spacer.style.height=rows.length*rowHeight+'px'
    updateTotal()
    box.hidden=!rows.length
    empty.hidden=!!rows.length
    if(!rows.length){
      const reason=search?'No matching effects':scope==='favorites'?'Star an effect to save it here.':scope==='recent'?'Choose an effect to start.':'No effects'
      const reset=search?'Clear search':'All effects'
      empty.innerHTML='<p>'+reason+'</p><button type="button" data-rail="reset">'+reset+'</button>'
    }
    box.scrollTop=0
  }
  let previousID=-1,previousFavorites='',previousRecent='',metadata=''
  function sync(){
    const button=document.getElementById('railToggle')
    root.hidden=!shown
    document.body.classList.toggle('withRail',shown)
    button?.setAttribute('aria-controls',root.id)
    button?.setAttribute('aria-expanded',String(shown))
    if(!shown)return
    if(!box)build()
    const {state,fav,recent}=getCurrent()
    const recentKey=scope==='recent'?recent.join(','):''
    const favoriteKey=scope==='favorites'?[...fav].join(','):String(fav.size)+'/'+fav.has(state.id)
    const key=JSON.stringify([scope,facets,search])
    const refreshed=stale||signature!==key||previousRecent!==recentKey||scope==='favorites'&&previousFavorites!==favoriteKey
    if(refreshed)updateRows(state,fav,recent)
    const caption=[state.id,state.count,state.duration,state.energy,state.rate,state.loop,state.shieldMode].join('|')
    const changed=previousID!==state.id
    if(metadata!==caption&&mounted.has(active)){
      const prevNode=mounted.get(active)
      prevNode._detachThumb?.();prevNode.remove()
      mounted.delete(active)
    }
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
  function setCollection(items,label=''){
    const seen=new Set()
    collection=[]
    for(const item of items||[]){
      const id=Number(item?.id??item)
      if(!byId.has(id)||seen.has(id))continue
      seen.add(id);collection.push(byId.get(id))
    }
    collectionLabel=label
    scope=collection.length?'collection':'all'
    search='';facets={};stale=true
    if(box){field.value='';updateFilters()}
    sync()
  }
  function setScope(value){
    const {state,recent}=getCurrent()
    scope=value
    if(scope==='all'&&!Object.keys(facets).length)tab='action'
    if(scope==='recent')recentOrder=recent.slice()
    search='';field.value=''
    updateFilters();stale=true;sync()
  }
  root.addEventListener('click',event=>{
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
  root.addEventListener('input',change)
  root.addEventListener('change',change)
  root.addEventListener('keydown',e=>{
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
    const page=Math.max(1,Math.floor(box.clientHeight/rowHeight))
    const moves={ArrowDown:1,ArrowUp:-1,PageDown:page,PageUp:-page,Home:-rows.length,End:rows.length}
    if(Object.hasOwn(moves,e.key)){
      e.preventDefault();e.stopPropagation()
      cursor=Math.min(rows.length-1,Math.max(0,cursor+moves[e.key]))
      reveal(cursor)
    }else if(e.key==='Enter'||e.key===' '){
      e.preventDefault();e.stopPropagation();pick(cursor)
    }
  })
  window.addEventListener('resize',()=>{
    positionFilters()
    const next=wide()
    if(large!==next){large=next;shown=next;sync()}
    queuePaint()
  })
  root.addEventListener('pointerup',positionFilters)
  if(globalThis.ResizeObserver)new ResizeObserver(queuePaint).observe(root)
  function refresh(){
    if(!box)return
    stale=true
    sync()
  }
  return {sync,step,toggle,setCollection,refresh,get visible(){return shown}}
}
