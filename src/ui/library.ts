import {t} from '../i18n/runtime.js'
import {listeners} from '../engine/listeners.js'
import {createLibraryOutput} from './libraryOutput.js'
import {libraryGroups} from './libraryGroups.js'
import {byId} from '../catalog/collection.js'
import {techniqueKeys,filters,queryCards,groupKey,sourceFor} from '../catalog/groups.js'
import {version} from '../i18n/lang.js'
import {createLibraryGraph} from './libraryGraph.js'
import {createLibraryCards} from './libraryCards.js'
import {allFacetKeys,catalogLayout,catalogLocation,setArchetype,themeKinds} from './libraryNavigation.js'

const GRAPH_PACKS=new Set(['bolide','judgment','siege','conflux','fracture','electric','aureole','current','kiln'])

export function createLibrary({dialog,btn,showModal,getCurrent,esc,artFor}){
  const collapsed=new Set()
  // Opening the rail alone should not classify every preset by actor action.
  let hierarchy
  const sections=()=>hierarchy??=libraryGroups()
  let scope=null
  const exactId=()=>/^#?\d+$/.test(search.trim())
  function findResults({fav,recent,state}){
    const rows=queryCards(browse,search,fav,recent,state.style)
    if(exactId()||!scope&&!search.trim())return rows
    const {matches,groupNamed}=sections()
    const hits=scope?rows.filter(e=>matches(e,scope)):rows
    const named=search.trim()&&groupNamed(search)
    if(!named)return hits
    const seen=new Set(hits.map(groupKey))
    for(const e of queryCards(browse,'',fav,recent,state.style)){
      if((!scope||matches(e,scope))&&matches(e,named)&&!seen.has(groupKey(e)))hits.push(e)
    }
    return hits
  }
  let lastResults=[],layout='auto',viewMode='list',order='all',navOffset=0
  let {search,browse,expanded}=catalogLocation()
  if(browse.group==='space'||browse.group.startsWith('space-')){
    scope=sections().byKey.get(browse.group==='space'?'use~space':'use~space~'+browse.group)
    browse.group='all'
  }
  const sectionOf=e=>sections().sectionOf(e)
  const {thumbnail,cardInner,collectionRows}=createLibraryCards({btn,esc,artFor,exactId,sectionOf,collapsed})
  const graph=createLibraryGraph({dialog,btn,esc,thumbnail,exactId,getCurrent,results})
  const output=createLibraryOutput({dialog,btn,cardInner,collectionRows,graph,collapsed})
  const {on,dispose:clear}=listeners()
  const $=q=>dialog.querySelector(q)

  function catalog(focus=true){
    const {groups,byKey,matches}=sections()
    const {fav,recent}=getCurrent(),raw=sourceFor(browse.group,fav,recent)
    const rows=scope?raw.filter(e=>matches(e,scope)):raw
    const body=catalogLayout({btn,esc,groups,byKey,scope,rows,browse,expanded,order,viewMode,
      search,fav,recent,showShelves})
    showModal('catalog',t('about.effectLibrary'),'book',body,'',version)
    results()
    const menu=$('.sections')
    menu.scrollTop=navOffset
    menu.onscroll=()=>{navOffset=menu.scrollTop}
    if(innerWidth>710)$('[data-section][aria-pressed=true]')?.scrollIntoView?.({inline:'nearest',block:'nearest'})
    if(focus&&innerWidth>720){$('#query').focus();$('#query').select()}
  }

  function showShelves(){
    if(viewMode==='graph'||browse.group!=='collections'||browse.series!=='all'||/^#?\d+$/.test(search.trim()))return false
    return layout==='series'||layout==='auto'&&!search.trim()&&browse.mode==='all'&&order==='all'&&allFacetKeys.every(k=>browse[k]==='all')
  }

  const close=output.close
  function dispose(){
    clear()
    output.dispose()
    lastResults=[]
  }

  function results(){
    const current=getCurrent()
    lastResults=findResults(current)
    output.render(lastResults,{
      state:current.state,fav:current.fav,search,browse,order,scope,viewMode,
      exact:exactId(),showShelves:showShelves()
    })
  }

  function openGraphFor(id){
    const rec=byId.get(Number(id))
    if(!rec)return catalog()
    const inResults=lastResults.some(e=>e.id===rec.id)&&$('.results')
    viewMode='graph'
    layout='effects'
    if(!inResults){
      scope=null
      browse=filters();search='';order='all';output.resetScroll()
      if(GRAPH_PACKS.has(rec.kind))browse.group=rec.kind
      else search='#'+rec.id
    }
    const family=graph.focus(rec,findResults(getCurrent()))
    catalog(false)
    const target=[...dialog.querySelectorAll('[data-fam-key]')].find(el=>el.dataset.famKey===family)
    target?.scrollIntoView?.({block:'start'})
  }

  function action(a,k?,v?,rest?){
    const arg=rest!==undefined?rest:k
    if(a==='libView'){
      viewMode=k==='toggle'?(viewMode==='graph'?'list':'graph'):k
      layout='effects'
      graph.unpin()
      results();return
    }
    if(a.startsWith('lib'))return graph.action(a,arg)
    if(a==='life'){browse.mode=k;results();return}
    if(a==='filters'){
      expanded=!expanded
      $('#libraryFilters').hidden=!expanded
      dialog.querySelector('[data-act="filters"]').setAttribute('aria-expanded',String(expanded))
      return
    }
    if(a==='browse'||a==='clearFilters'){
      const next=a==='browse'?sections().byKey.get(k):null
      const keepQuery=k==='everywhere'||(!exactId()&&next&&scope&&(next.parent??next)===(scope.parent??scope))
      if(!keepQuery)search=''
      browse=filters();order='all';output.resetScroll();graph.reset()
      layout='auto';collapsed.clear();scope=next
      if(a==='browse'&&!scope&&k!=='everywhere'){
        if(k.startsWith('arch~'))browse.archetype=k.slice(5)
        else browse.group=k
      }
      expanded=false
    }
    if(a==='series'){
      if(k==='layout'){
        layout=showShelves()?'effects':'series'
        viewMode='list'
        results()
        return
      }else{
        const {group,technique,theme}=browse
        const compatible=theme==='all'||k==='all'||themeKinds.get(theme)?.has(k)
        const keep=technique==='all'||k==='all'||sourceFor(group).some(e=>e.kind===k&&techniqueKeys(e).includes(technique))
        browse={...filters(),group,series:k,theme:compatible?theme:'all',technique:keep?technique:'all'}
        order='all';search=''
      }
    }
    catalog(false)
    if(scope?.parent)$('.useChoice[aria-pressed=true]')?.focus({preventScroll:true})
    else if(innerWidth<=710)$('[data-browse="group"]')?.focus({preventScroll:true})
    else $('[data-section][aria-pressed=true]')?.focus({preventScroll:true})
  }

  on(dialog,'input',e=>{
    if(!$('.catalogWrap'))return
    graph.unpin()
    if(e.target.id==='query'){search=e.target.value;graph.clearSearch();layout='auto';results();return}
    const {value,dataset:{browse:key}}=e.target
    if(key==='group')action('browse',value)
    else if(key==='series')action('series',value)
    else if(key==='theme'){
      browse.theme=value;browse.technique='all';output.resetScroll()
      collapsed.clear();catalog(false);$('[data-browse=theme]')?.focus({preventScroll:true})
    }
    else if(key==='technique'){
      browse.technique=value;collapsed.clear();output.resetScroll();results()
    }
    else if(key==='order'){order=value;layout='auto';results()}
    else if(key==='archetype'){
      setArchetype(browse,value)
      catalog(false);$('[data-browse=archetype]')?.focus({preventScroll:true})
    }
    else if(key){browse[key]=value;results()}
  })
  on(dialog,'keydown',e=>{
    if(!$('.catalogWrap'))return
    if(e.key==='/'&&!e.target.matches('input,select,textarea')){
      e.preventDefault();const q=$('#query');q?.focus();q?.select();return
    }
    output.keydown(e)
  })

  function localize(){
    const top=$('.results')?.scrollTop
    catalog(false)
    if(top){$('.results').scrollTop=top;output.paint()}
  }
  function refresh(){
    const view=$('.results')
    if(!view)return
    const top=view.scrollTop
    results()
    view.scrollTop=top
    if(top)output.paint()
  }

  return {catalog,openGraphFor,action,refresh,localize,close,dispose,currentResults:()=>lastResults.slice(),getViewMode:()=>viewMode}
}
