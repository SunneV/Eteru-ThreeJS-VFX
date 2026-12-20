import {byId} from '../catalog/collection.js'
import {createCreativeInsertion} from './creativeInsertion.js'
import {escapeHtml as esc} from './dom.js'
import {icon} from './icons.js'
import {dockTools,resizeTools} from './creativeLayout.js'
import {presetList,savedList,blockList,blockCategories} from './studioLibrary.js'
import {partLibrary} from './partLibrary.js'
import {blockPreview} from './blockPreview.js'

const searchText=new WeakMap()
function matchesPreset(entry,query){
  if(!query||String(entry.id)===query)return true
  let text=searchText.get(entry)
  if(text===undefined){
    text=(entry.short+' '+entry.element+' '+entry.kind+' '+(entry.keywords??'')).toLowerCase()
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
    const text=at.map(p=>(p*rawDoc().duration).toFixed(2)).join(' – ')+' s'
    if(label.textContent!==text)label.textContent=text
  }
  function renderShelfGrid() {
    const grid = find('#crShelfGrid')
    if (!grid) return
    const q = shelfSearch.trim().toLowerCase()
    const count=find('.crLibraryCount')
    if(shelfMode==='mine'){savedList(grid,projects,q);return}
    if(shelfMode==='parts'||shelfMode==='minis'){
      libraryParts.show(grid,count,sample,partSource,q,esc,shelfMode==='minis')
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
      shelf.innerHTML=`<header class="crHead" title="Drag to dock">${dockTools}<strong>Library</strong>
        <button type="button" class="flat" data-cr="shelf" aria-expanded="false" aria-label="Expand library" title="Expand library (B)">▾</button></header>`
      layout?.update()
      return
    }
    const content=[shelfMode,rawDoc()?.palette].join('|')
    if(shelf.dataset.content===content){updateWindow();return}
    sample?.release()
    const sameMode=shelf.dataset.content?.startsWith(shelfMode+'|')
    shelf.dataset.content=content
    const scroll=sameMode?find('#crShelfGrid')?.scrollTop||0:0
    shelf.innerHTML = `
      <header class="crHead" title="Drag to float or dock">
        ${dockTools}<strong>Library</strong><small class="crLibraryCount"></small>
        <button type="button" class="flat" data-cr="shelf" aria-expanded="true" aria-label="Fold library" title="Fold library">▴</button>
      </header>
      <div class="crShelfModes">
        ${[['presets','Presets'],['blocks','Blocks'],['parts','Parts'],['minis','Minis'],['mine','My FX']].map(([k,label])=>`<button data-cr="shelfMode:${k}" aria-pressed="${shelfMode===k}">${label}</button>`).join('')}
      </div>
      <div class="crShelfBar">
        ${shelfMode==='parts'&&partSource?`<button class="crPartSource" data-cr="shelfMode:parts" title="Return to basic parts">← #${partSource} · ${esc(byId.get(partSource).short)}</button>`:''}
        <input id="crShelfQuery" class="inp" type="search" aria-label="Filter library" placeholder="${shelfMode==='blocks'?'Find a block':shelfMode==='minis'?'Find a mini by effect or material':shelfMode==='parts'?'Find a part or source':shelfMode==='mine'?'Find a project':'Find a preset or #ID'}" value="${esc(shelfSearch)}">
        ${shelfMode==='blocks'?`<select aria-label="Block category" id="crGroup">${blockCategories.map(c=>`<option value="${esc(c.key)}" ${shelfCategory===c.key?'selected':''}>${esc(c.label)}</option>`).join('')}</select>`:''}
      </div>
      ${shelfMode==='mine'?`<label class="crProjectName">Project name<input maxlength="120" data-cr-field="docName" value="${esc(rawDoc()?.name)}"></label>`:
        `<label class="crInsert">Insert<select id="crInsert">${[['full','Entire timeline'],['playhead','From playhead'],['impact','At impact']].map(([k,label])=>
          `<option value="${k}" ${dropTarget===k?'selected':''}>${label}</option>`).join('')}</select><small id="crWindow"></small></label>
         <div class="crSample"><div><b></b><span></span></div></div>`}
      <div id="crShelfGrid" class="crShelfGrid"></div>
      <footer>${shelfMode==='mine'?'Saved in this browser':shelfMode==='presets'?'Click to add · '+icon('layers')+' Browse parts':'Drag to the scene or timeline'}</footer>${resizeTools}
    `
    const group=find('#crGroup')
    if(group)group.onchange=()=>{shelfCategory=group.value;renderShelfGrid()}
    renderShelfGrid()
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
