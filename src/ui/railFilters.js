import {ACTION_LABELS} from '../catalog/actions.js'
import {EQUIPMENT_LABELS} from '../catalog/compatibility.js'
import {CONTEXT_FILTERS} from '../catalog/contextFilters.js'
import {equipmentIcon} from './equipment.js'
import {actionSymbol} from './workspaces.js'

const labels={action:ACTION_LABELS,weapon:EQUIPMENT_LABELS,...CONTEXT_FILTERS}
const titles={action:'Action',weapon:'Equipment',delivery:'Effect path',rhythm:'Timing',defense:'Defense',aim:'Aim',target:'Obstacle'}
const tabs={action:'Action',weapon:'Equipment',more:'Details'}
const glyph=(key,v)=>key==='action'?actionSymbol(v):key==='weapon'?equipmentIcon(v):''

export function filterBar(scope,facets,expanded,icon,esc){
  const count=Object.keys(facets).length
  const button=(key,label)=>'<button type="button" data-scope="'+key+'" aria-pressed="'+(scope===key)+'">'+label+'</button>'
  const chips=Object.entries(facets).map(([k,v])=>{
    const name=labels[k][v],hint=titles[k]+': '+name
    return '<button type="button" title="'+esc(hint)+'" aria-label="Remove '+esc(hint)+'" data-filter="'+k+':'+v+'">'+
      glyph(k,v)+esc(name)+icon('close')+'</button>'
  }).join('')
  return '<div class="railTabs">'+button('all','All')+button('favorites',icon('star')+'Saved')+
    (scope==='collection'?button('collection','Selection'):button('recent','Recent'))+
    '<button data-rail="filters" aria-expanded="'+expanded+'" aria-controls="railRefine">'+icon('grid')+'Filters'+
    (count?' · '+count:'')+'</button></div>'+
    (count?'<div class="railChips">'+chips+'<button data-rail="clear">Clear</button></div>':'')
}

export function filterSheet(facets,tab,icon,esc){
  const section=key=>{
    const buttons=Object.entries(labels[key]).map(([v,name])=>{
      const selected=facets[key]===v
      return '<button type="button" title="'+esc(titles[key]+' · '+name)+'" data-filter="'+key+':'+v+
        '" aria-pressed="'+selected+'">'+glyph(key,v)+'<span>'+esc(name)+'</span>'+(selected?'✓':'')+'</button>'
    }).join('')
    return '<section aria-label="'+titles[key]+'">'+(tab==='more'?'<h4>'+titles[key]+'</h4>':'')+
      '<div class="filterChoices">'+buttons+'</div></section>'
  }
  const nav=Object.entries(tabs).map(([key,title])=>{
    const active=key==='more'?Object.keys(CONTEXT_FILTERS).some(k=>facets[k]):facets[key]
    return '<button data-tab="'+key+'" aria-pressed="'+(key===tab)+'">'+title+(active?' •':'')+'</button>'
  }).join('')
  return '<div class="filterHeading"><strong>Filter effects</strong><button data-rail="clear">Clear filters</button>'+
    '<button data-rail="filters" aria-label="Close filters">'+icon('close')+'</button></div>'+
    '<div class="filterNav">'+nav+'</div><div class="filterBody">'+
    (tab==='more'?Object.keys(CONTEXT_FILTERS).map(section).join(''):section(tab))+
    '</div><button class="filterDone" data-rail="filters"></button>'
}
