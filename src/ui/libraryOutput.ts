import {locale,t} from '../i18n/runtime.js'
import {byId,durationFor} from '../catalog/collection.js'
import {variations,sourceFor} from '../catalog/groups.js'
import {names} from '../i18n/lang.js'
import {createLibraryRows} from './libraryRows.js'
import {allFacetKeys} from './libraryNavigation.js'
import {icon} from './icons.js'
import {attachThumb} from './thumbs.js'
import {updateMarkup,translatedHtml as th} from './dom.js'

let byName,sortLocale

export function createLibraryOutput({dialog,btn,cardInner,collectionRows,graph,collapsed}){
  const $=q=>dialog.querySelector(q)
  const virtual=createLibraryRows(cardInner)
  const presetCount=sourceFor('all').length
  let shelfOffset=0,shelfDetaches=[]

  function thumbnails(view,selector,state){
    for(const node of view.querySelectorAll(selector)){
      const box=node.querySelector('.thumb.mark'),rep=byId.get(Number(node.dataset.repId))
      if(box&&rep)shelfDetaches.push(attachThumb(box,rep,state))
    }
  }

  function releaseShelves(){
    for(const detach of shelfDetaches)detach()
    shelfDetaches=[]
  }
  function close(){
    releaseShelves()
    virtual.close()
    const view=$('.results')
    if(view)view.onscroll=null
  }
  function render(matching,{state,fav,search,browse,order,scope,viewMode,exact,showShelves}){
    const view=$('.results')
    dialog.querySelectorAll('[data-life]').forEach(b=>{
      const active=b.dataset.life===browse.mode
      b.classList.toggle('active',active)
      b.setAttribute('aria-pressed',String(active))
    })
    const n=allFacetKeys.filter(k=>browse[k]!=='all').length+(order==='all'?0:1)
    $('.facetCount').textContent=n?String(n):''
    $('.count').textContent=t('library.results',{count:matching.length},matching.length)
    const inventory=$('.libInventory')
    inventory.setAttribute('aria-live','polite')
    const showTotal=!search.trim()&&!n&&browse.mode==='all'&&browse.group==='all'
    const total=showTotal?(scope?matching.reduce((n,e)=>n+variations(e).length,0):presetCount):0
    inventory.textContent=exact?(matching.length?t('library.exactIdAllGroups'):t('library.idNotFound')):
      total>matching.length?t('library.familyCount',{count:matching.length},matching.length)+' · '+t('library.presets',{count:total},total):''
    releaseShelves()
    const shelves=matching.length>0&&showShelves
    const isGraph=viewMode==='graph'
    if(shelves||isGraph||!matching.length){
      virtual.close()
      view.scrollTop=0
      view.onscroll=null
    }
    $('#libListBtn')?.setAttribute('aria-pressed',String(!isGraph&&!shelves))
    $('#libViewBtn')?.setAttribute('aria-pressed',String(isGraph))
    const toggle=$('.seriesSwitch')
    if(toggle){
      toggle.hidden=!matching.length||/^#?\d+$/.test(search.trim())
      updateMarkup(toggle,icon(shelves?'layers':'grid')+(shelves?t('common.effects'):t('filters.series')))
    }
    view.classList.toggle('shelves',shelves)
    view.classList.toggle('graphMode',isGraph)
    const durations=new Map()
    function span(e){
      if(!durations.has(e.id))durations.set(e.id,durationFor({...e,style:state.style})/e.energy)
      return durations.get(e.id)
    }
    if(order==='id')matching.sort((a,b)=>a.id-b.id)
    if(order==='name'){
      if(sortLocale!==locale){
        byName=new Intl.Collator(locale,{numeric:true,sensitivity:'base'})
        sortLocale=locale
      }
      matching.sort((a,b)=>byName.compare(names(a)[0],names(b)[0]))
    }
    if(order==='short'||order==='long')matching.sort((a,b)=>(span(a)-span(b))*(order==='long'?-1:1))
    if(shelves){
      updateMarkup(view,collectionRows(matching,browse))
      thumbnails(view,'.listRow.shelf[data-rep-id]',state)
      for(const row of view.querySelectorAll('details[data-theme]')){
        row.ontoggle=()=>{if(row.open)collapsed.delete(row.dataset.theme);else collapsed.add(row.dataset.theme)}
      }
      view.scrollTop=shelfOffset
      view.onscroll=()=>{shelfOffset=view.scrollTop}
      return
    }
    if(isGraph&&matching.length){
      updateMarkup(view,graph.renderGraphView(matching,state,fav,search))
      thumbnails(view,'.graphNodePreview[data-rep-id]',state)
      return
    }
    if(!matching.length){
      const outside=search.trim()&&(scope||browse.group!=='all'||n||browse.mode!=='all')&&!exact
      updateMarkup(view,`<div class="empty"><p>${th('library.noMatchingEffects')}</p><br>`+
        (outside?btn('browse:everywhere',t('library.searchAllEffects'),t('library.keepTheQueryAndSearchAllGroups'),'action'):
          btn('clearFilters',t('library.clearSearchAndFilters'),t('filters.clearFilters'),'action'))+'</div>')
      return
    }
    virtual.bind(view,matching,{state,fav,span,exact})
  }

  return {
    render,close,
    keydown:virtual.keydown,
    paint:virtual.paint,
    resetScroll(){shelfOffset=0},
    dispose(){close();virtual.dispose()}
  }
}
