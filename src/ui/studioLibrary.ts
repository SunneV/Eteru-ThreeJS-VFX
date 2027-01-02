import {names} from '../i18n/lang.js'
import {t,label,formatDate,formatNumber,locale} from '../i18n/runtime.js'
import {BLOCK_CATALOG} from '../blocks/catalog.js'
import {CREATIVE_BLOCK_GROUPS} from '../catalog/creativeConvert.js'
import {escapeHtml as escapeText,hexColor,updateMarkup,translatedHtml as th} from './dom.js'
import {icon} from './icons.js'

function presetRow(doc){
  const row=doc.createElement('div')
  row.className='crPresetRow'
  row.innerHTML='<button type="button" draggable="true" class="crBlockCard">'+
    '<i class="crSwatch"></i><b></b><small></small></button>'+
    '<button type="button" class="crBrowseParts">'+icon('layers')+'</button>'
  return row
}

function showPreset(row,entry,index,total,height){
  row.style.top=index*height+'px'
  const card=row.firstElementChild,parts=row.lastElementChild
  card.dataset.cr='addPreset:'+entry.id
  card.setAttribute('aria-setsize',total)
  card.setAttribute('aria-posinset',index+1)
  card.title=names(entry)[1]??''
  card.firstElementChild.style.setProperty('--dye',hexColor(entry.colors[1]))
  card.querySelector('b').textContent=entry.short
  card.lastElementChild.textContent='#'+entry.id
  parts.dataset.cr='partsOf:'+entry.id
  parts.title=t('creativeShelf.browseParts',{name:entry.short})
  parts.setAttribute('aria-label',parts.title)
}

// Reuse overlapping rows without detaching the focused preset.
export function presetList(grid,rows,sample){
  const height=31
  grid.classList.add('crPresetList')
  grid.onscroll=grid.onkeydown=null
  grid.scrollTop=0
  if(!rows.length){
    const empty=grid.ownerDocument.createElement('p')
    empty.className='crEmpty'
    empty.textContent=t('creativeShelf.noPresets')
    grid.replaceChildren(empty)
    sample.mount()
    return
  }
  let list=grid.firstElementChild
  if(!list?.classList.contains('crVirtual')){
    list=grid.ownerDocument.createElement('div')
    list.className='crVirtual'
    grid.replaceChildren(list)
  }
  list.style.height=height*rows.length+'px'
  const mounted=new Map()
  const pool=Array.from<HTMLElement>(list.children).reverse()
  let previous=-1,previousEnd=-1
  function paint(){
    const first=Math.max(0,Math.floor(grid.scrollTop/height)-10)
    const end=Math.min(rows.length,first+Math.ceil((grid.clientHeight||720)/height)+24)
    if(first===previous&&end===previousEnd)return
    previous=first
    previousEnd=end
    for(const [index,row] of mounted){
      if(index<first||index>=end){
        mounted.delete(index)
        row.remove()
        pool.push(row)
      }
    }
    let cursor=list.firstElementChild
    for(let i=first;i<end;i++){
      let row=mounted.get(i)
      if(!row){
        row=pool.pop()??presetRow(grid.ownerDocument)
        showPreset(row,rows[i],i,rows.length,height)
        mounted.set(i,row)
      }
      if(row===cursor)cursor=cursor.nextElementSibling
      else list.insertBefore(row,cursor)
    }
    for(const row of pool)row.remove()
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

const requests=new WeakMap()
export async function savedList(grid,projects,query,scroll?){
  const ticket=(requests.get(grid)??0)+1
  requests.set(grid,ticket)
  grid.dataset.query=query
  const rows=await projects.list()
  if(!grid.isConnected||requests.get(grid)!==ticket)return
  const visible=rows.filter(r=>String(r.doc.name||t('history.untitled')).toLocaleLowerCase(locale).includes(query))
  grid.closest('#creativeShelf').querySelector('.crLibraryCount').textContent=visible.length+' / '+rows.length
  updateMarkup(grid,visible.map(({doc,id,updated,versionId=1})=>`
    <div class="crProject" data-current="${id===projects.active}">
      <button data-cr="loadProject:${escapeText(id)}" title="${th('history.open')}">
        <b>${escapeText(doc.name||t('history.untitled'))}</b><small>${th('history.tracks',{count:doc.layers?.length??0},doc.layers?.length??0)} · ${formatNumber(doc.duration,3)} s · ${formatDate(updated)}</small>
      </button>
      <button class="crVersionButton" data-cr="history:${escapeText(id)}" aria-label="${th('history.historyOf',{name:doc.name??t('history.untitled')})}" title="${th('history.versionsTip')}">${icon('restart')}v${Number(versionId)}</button>
      <button data-cr="renameProject:${escapeText(id)}" aria-label="${th('history.renameProject')}" title="${th('history.rename')}">${icon('pencil')}</button>
      <button data-cr="copyProject:${escapeText(id)}" aria-label="${th('history.duplicateProject')}" title="${th('history.duplicate')}">${icon('copy')}</button>
      <button data-cr="removeProject:${escapeText(id)}" aria-label="${th('history.deleteProject')}" title="${th('history.delete')}">${icon('trash')}</button>
    </div>`).join('')||'<p class="crEmpty">'+(rows.length?th('history.noMatches'):th('history.empty'))+'</p>')
  if(scroll!==undefined)grid.scrollTop=scroll
}

const blockGroups=new Map(CREATIVE_BLOCK_GROUPS.map(group=>[group.key,new Set(group.blocks)]))
export const blockCategories = [
  {key:'all',get label(){return t('creativeShelf.all',{count:BLOCK_CATALOG.length})}},
  ...CREATIVE_BLOCK_GROUPS.map(group=>({...group,get label(){return label('creativeBlocks',group.label)}}))
]

export function blockList(grid,count,sample,shelfCategory,shelfSearch){
  const q = shelfSearch.trim().toLocaleLowerCase(locale)
  const allowedIds = shelfCategory === 'all'
    ? null
    : blockGroups.get(shelfCategory)??new Set()

  const blocks = BLOCK_CATALOG.filter(b => {
    if (allowedIds && !allowedIds.has(b.id)) return false
    if (!q) return true
    const terms=[b.name,b.description,b.element]
    return [b.id,b.type,...terms,...terms.map(text=>label('creativeBlocks',text))].join(' ').toLocaleLowerCase(locale).includes(q)
  })

  count.textContent=blocks.length+' / '+BLOCK_CATALOG.length
  updateMarkup(grid,blocks.map(b => `
    <button type="button" draggable="true" class="crBlockCard" data-cr="addBlock:${escapeText(b.id)}" title="${escapeText(label('creativeBlocks',b.description))}">
      <span class="crCardGrip">⠿</span><b>${escapeText(label('creativeBlocks',b.name))}</b><small>${escapeText(label('creativeBlocks',b.element))}</small>
    </button>
  `).join('') || `<p class="crEmpty">${th('creativeShelf.noBlocks',{query:shelfSearch})}</p>`)
  sample?.mount()
}
