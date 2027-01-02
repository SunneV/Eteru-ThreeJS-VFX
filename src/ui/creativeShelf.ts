import {lang,locale,label as translate,formatNumber} from '../i18n/runtime.js'
import {unit} from './units.js'
import {byId} from '../catalog/collection.js'
import {createCreativeInsertion} from './creativeInsertion.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {icon} from './icons.js'
import {dockTools,resizeTools} from './creativeLayout.js'
import {presetList,savedList,blockList,blockCategories} from './studioLibrary.js'
import {partLibrary} from './partLibrary.js'
import {blockPreview} from './blockPreview.js'

let searchLanguage,searchText
function matchesPreset(entry,query){
  if(!query||String(entry.id)===query)return true
  if(searchLanguage!==lang){searchLanguage=lang;searchText=new WeakMap()}
  let text=searchText.get(entry)
  if(text===undefined){
    text=[entry.short,entry.element,entry.kind,entry.keywords,
      translate('catalogTerms',entry.element),translate('catalogTerms',entry.kind)].join(' ').toLocaleLowerCase(locale)
    searchText.set(entry,text)
  }
  return text.includes(query)
}

export function createCreativeShelf({root,layout,projects,rawDoc,getState,getTime,getDuration,
  ensureSelection,select,onCommitDoc,onSeek,notify,render,isActive}){
  const find=selector=>root?.querySelector(selector)
  let shelfOpen = true
  let shelfMode = 'presets'
  let partSource=null
  const libraryParts=partLibrary(getState)
  let shelfCategory = 'all'
  let shelfSearch = ''
  let dropTarget = 'full' // 'full' | 'playhead' | 'impact'
  const host=find('#creativeShelf')
  const sample=host?blockPreview(host,()=>rawDoc()?.palette,libraryParts.lookup):null

  const {dropWindow,dropLayer,addBlockToComposition,addPresetLayerById,insertPart}=createCreativeInsertion({
    rawDoc,getState,getTime,getDuration,ensureSelection,select,onCommitDoc,onSeek,notify,render,
    isActive,libraryParts,target:()=>dropTarget,collapse:()=>{shelfOpen=false}
  })

  function updateWindow(){
    const label=find('#crWindow')
    if(!label||!rawDoc())return
    const {at}=dropWindow(rawDoc())
    const text=at.map(p=>formatNumber(p*rawDoc().duration,2,2)).join(' – ')+unit(' s')
    if(label.textContent!==text)label.textContent=text
  }
  function renderShelfGrid(scroll?) {
    const grid = find('#crShelfGrid')
    if (!grid) return
    const q = shelfSearch.trim().toLocaleLowerCase(locale)
    const count=find('.crLibraryCount')
    if(shelfMode==='mine'){savedList(grid,projects,q,scroll);return}
    if(shelfMode==='parts'||shelfMode==='minis'){
      libraryParts.show(grid,count,sample,partSource,q,esc,shelfMode==='minis',scroll)
      return
    }
    if(shelfMode==='presets'){
      const filter=q.replace(/^#/,'')
      const rows=Array.from(byId.values()).filter(entry=>matchesPreset(entry,filter))
      if(!filter)rows.reverse()
      count.textContent=rows.length+' / '+byId.size
      presetList(grid,rows,sample)
      return
    }
    blockList(grid,count,sample,shelfCategory,shelfSearch)
  }

  function focusLibrary(){
    layout?.showPanel('creativeShelf')
    shelfOpen=true
    renderShelf()
    find('#crShelfQuery')?.select()
  }
  function renderShelf() {
    const shelf = find('#creativeShelf')
    if (!shelf) return
    shelf.classList.toggle('collapsed',!shelfOpen)
    layout?.update()
    if (!shelfOpen) {
      sample?.release()
      delete shelf.dataset.content
      shelf.innerHTML=`<header class="crHead" title="${th('creative.dragDock')}">${dockTools()}<strong>${th('creativeShelf.title')}</strong>
        <button type="button" class="flat" data-cr="shelf" aria-expanded="false" aria-label="${th('creativeShelf.expand')}" title="${th('creativeShelf.expandTip')}">▾</button></header>`
      layout?.update()
      return
    }
    const content=[shelfMode,rawDoc()?.palette,lang].join('|')
    if(shelf.dataset.content===content){updateWindow();return}
    sample?.release()
    const sameMode=shelf.dataset.content?.startsWith(shelfMode+'|')
    shelf.dataset.content=content
    const scroll=sameMode?find('#crShelfGrid')?.scrollTop||0:0
    shelf.innerHTML = `
      <header class="crHead" title="${th('creative.dragFloat')}">
        ${dockTools()}<strong>${th('creativeShelf.title')}</strong><small class="crLibraryCount"></small>
        <button type="button" class="flat" data-cr="shelf" aria-expanded="true" aria-label="${th('creativeShelf.fold')}" title="${th('creativeShelf.fold')}">▴</button>
      </header>
      <div class="crShelfModes">
        ${[['presets',th('creativeShelf.presets')],['blocks',th('creativeShelf.blocks')],['parts',th('creativeShelf.parts')],['minis',th('creativeShelf.minis')],['mine',th('history.myFx')]].map(([k,label])=>`<button data-cr="shelfMode:${k}" aria-pressed="${shelfMode===k}">${label}</button>`).join('')}
      </div>
      <div class="crShelfBar">
        ${shelfMode==='parts'&&partSource?`<button class="crPartSource" data-cr="shelfMode:parts" title="${th('creativeShelf.returnParts')}">← #${partSource} · ${esc(byId.get(partSource).short)}</button>`:''}
        <input id="crShelfQuery" class="inp" type="search" aria-label="${th('creativeShelf.filter')}" placeholder="${shelfMode==='blocks'?th('creativeShelf.findBlock'):shelfMode==='minis'?th('creativeShelf.findMini'):shelfMode==='parts'?th('creativeShelf.findPart'):shelfMode==='mine'?th('creativeShelf.findProject'):th('creativeShelf.findPreset')}" value="${esc(shelfSearch)}">
        ${shelfMode==='blocks'?`<select aria-label="${th('creativeShelf.category')}" id="crGroup">${blockCategories.map(c=>`<option value="${esc(c.key)}" ${shelfCategory===c.key?'selected':''}>${esc(c.label)}</option>`).join('')}</select>`:''}
      </div>
      ${shelfMode==='mine'?`<label class="crProjectName">${th('history.name')}<input maxlength="120" data-cr-field="docName" value="${esc(rawDoc()?.name)}"></label>`:
        `<label class="crInsert">${th('creativeShelf.insert')}<select id="crInsert">${[['full',th('creativeShelf.timeline')],['playhead',th('creativeShelf.fromCursor')],['impact',th('creativeShelf.atImpact')]].map(([k,label])=>
          `<option value="${k}" ${dropTarget===k?'selected':''}>${label}</option>`).join('')}</select><small id="crWindow"></small></label>
         <div class="crSample"><div><b></b><span></span></div></div>`}
      <div id="crShelfGrid" class="crShelfGrid"></div>
      <footer>${shelfMode==='mine'?th('history.savedHere'):shelfMode==='presets'?th('creativeShelf.add')+' · '+icon('layers')+' '+th('creativeShelf.browse'):th('creativeShelf.drag')}</footer>${resizeTools()}
    `
    const group=find('#crGroup')
    if(group)group.onchange=()=>{shelfCategory=group.value;renderShelfGrid()}
    renderShelfGrid(scroll)
    updateWindow()
    find('#crShelfGrid').scrollTop=scroll
  }

  return {
    addBlockToComposition,addPresetLayerById,insertPart,dropLayer,focusLibrary,updateWindow,renderShelf,
    search(value){shelfSearch=value;renderShelfGrid()},
    setDropTarget(value){dropTarget=value},
    toggle(){shelfOpen=!shelfOpen},
    setOpen(open){shelfOpen=Boolean(open)},
    reset(){shelfMode='presets';shelfSearch='';dropTarget='full'},
    changeMode(mode,source){
      partSource=source&&byId.has(+source)?+source:null
      shelfMode=mode
      shelfSearch=''
      shelfCategory='all'
      if(host)delete host.dataset.content
      renderShelf()
    },
    refreshProjects(){
      if(isActive()&&shelfOpen&&shelfMode==='mine'){
        const field=find('#creativeShelf [data-cr-field="docName"]')
        if(field&&document.activeElement!==field)field.value=rawDoc()?.name
        renderShelfGrid()
      }
    },
    release(){
      shelfOpen=true
      sample?.release()
    },
    dispose(){
      const grid=find('#crShelfGrid')
      if(grid)grid.onscroll=grid.onkeydown=null
      sample?.dispose()
    }
  }
}
