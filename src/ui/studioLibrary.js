import {icon} from './icons.js'
const escapeText=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

// Materialize only the visible catalog rows. Scroll height always covers
// the whole filtered set, including the oldest IDs.
export function presetList(grid,rows,sample){
  const height=31
  grid.classList.add('crPresetList')
  grid.scrollTop=0
  grid.innerHTML=rows.length?'<div class="crVirtual"></div>':'<p class="crEmpty">No matching presets.</p>'
  const list=grid.firstElementChild
  if(!rows.length){sample.mount();return}
  list.style.height=height*rows.length+'px'
  let previous=-1
  function paint(){
    const first=Math.max(0,Math.floor(grid.scrollTop/height)-10)
    if(first===previous)return
    previous=first
    const end=Math.min(rows.length,first+Math.ceil((grid.clientHeight||720)/height)+24)
    list.innerHTML=rows.slice(first,end).map((e,i)=>
      `<div class="crPresetRow" style="top:${(first+i)*height}px">
      <button type="button" draggable="true" class="crBlockCard" data-cr="addPreset:${e.id}" aria-setsize="${rows.length}" aria-posinset="${first+i+1}" title="${escapeText(e.name)}">
      <i class="crSwatch" style="--dye:${e.colors[1]}"></i><b>${escapeText(e.short)}</b><small>#${e.id}</small></button>
      <button type="button" class="crBrowseParts" data-cr="partsOf:${e.id}" title="Browse parts of ${escapeText(e.short)}" aria-label="Browse parts of ${escapeText(e.short)}">${icon('layers')}</button></div>`).join('')
  }
  grid.onscroll=paint
  grid.onkeydown=e=>{
    const current=e.target.closest('[aria-posinset]')
    if(!current)return
    const index=Number(current.getAttribute('aria-posinset'))-1
    const next={ArrowDown:index+1,ArrowUp:index-1,Home:0,End:rows.length-1}[e.key]
    if(next===undefined)return
    e.preventDefault();e.stopPropagation()
    const n=Math.max(0,Math.min(rows.length-1,next))
    if(n*height<grid.scrollTop||(n+1)*height>grid.scrollTop+grid.clientHeight)grid.scrollTop=Math.max(0,n*height-grid.clientHeight*.45)
    paint()
    list.querySelector('[aria-posinset="'+(n+1)+'"]')?.focus({preventScroll:true})
  }
  paint()
  sample.mount()
}

export async function savedList(grid,projects,query){
  const ticket=grid.dataset.query=query
  const rows=await projects.list()
  if(!grid.isConnected||grid.dataset.query!==ticket)return
  const visible=rows.filter(r=>(r.doc.name||'Untitled').toLowerCase().includes(query))
  grid.closest('#creativeShelf').querySelector('.crLibraryCount').textContent=visible.length+' / '+rows.length
  grid.innerHTML=visible.map(({doc,id,updated,versionId=1})=>`
    <div class="crProject" data-current="${id===projects.active}">
      <button data-cr="loadProject:${escapeText(id)}" title="Open project">
        <b>${escapeText(doc.name||'Untitled')}</b><small>${doc.layers.length} tracks · ${Number(doc.duration)} s · ${new Date(updated).toLocaleDateString()}</small>
      </button>
      <button class="crVersionButton" data-cr="history:${escapeText(id)}" aria-label="Version history for ${escapeText(doc.name)}" title="Version history · Preview and restore">${icon('restart')}v${Number(versionId)}</button>
      <button data-cr="renameProject:${escapeText(id)}" aria-label="Rename project" title="Rename">${icon('pencil')}</button>
      <button data-cr="copyProject:${escapeText(id)}" aria-label="Duplicate project" title="Duplicate">${icon('copy')}</button>
      <button data-cr="removeProject:${escapeText(id)}" aria-label="Delete project" title="Delete">${icon('trash')}</button>
    </div>`).join('')||'<p class="crEmpty">'+(rows.length?'No matching projects.':'Your projects appear here after the first edit.')+'</p>'
}
