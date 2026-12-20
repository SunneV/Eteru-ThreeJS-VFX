import {listeners} from '../engine/listeners.js'
import {catalogGrid} from './catalogGrid.js'
import {escapeHtml as esc,hexColor,updateMarkup} from './dom.js'
import {barrierCatalog,barrierOf} from '../combat/barrierCatalog.js'
import {shells} from '../combat/plan.js'
import {equipmentIcon} from './equipment.js'
import {icon} from './icons.js'

const families=[...new Set(barrierCatalog.map(b=>b.family))]
const chip=(label,action,value,active)=>'<button data-'+action+'="'+esc(value)+'" aria-pressed="'+active+'">'+label+'</button>'
const searchTerms=new Map(barrierCatalog.map(item=>[
  item,[item.id,item.name,item.family,item.profile].join(' ').toLowerCase()
]))

function barrierCard(entry){
  const element=document.createElement('button')
  element.dataset.shield=entry.id
  element.innerHTML='<i>'+equipmentIcon('shield')+'</i><span><b></b><small></small></span>'
  element.firstElementChild.style.background='linear-gradient(112deg,'+entry.colors.map(hexColor).join(',')+')'
  element.querySelector('b').textContent=entry.name
  return {element,description:element.querySelector('small')}
}

export function barrierLibrary(root,apply){
  const events=listeners()
  const box=document.createElement('dialog')
  box.className='attackBrowser paper wardBrowser'
  box.setAttribute('aria-label','Barrier catalog')
  box.innerHTML='<div class="acTop">'+equipmentIcon('shield')+'<strong>Barrier catalog</strong>'+
    '<label>'+icon('search')+'<input type="search" aria-label="Find a barrier" placeholder="Name, #ID, family or material"></label>'+
    '<button data-dismiss aria-label="Close barrier catalog">'+icon('close')+'</button></div>'+
    '<div class="acActions"></div><div class="acLayout"><div class="acList"></div>'+
    '<div class="acResults"><div class="acInfo"></div><div class="acGrid"></div></div></div>'
  root.append(box)
  const $=q=>box.querySelector(q)
  const search=$('input')
  let selection,scope='dome',family=-1,material='all',nativeOnly=false
  const grid=$('.acGrid'),paint=catalogGrid(grid,'No matches.',barrierCard)
  function render(){
    updateMarkup($('.acActions'),chip('Team dome','scope','dome',scope==='dome')+chip('Personal','scope','ward',scope==='ward')+
      '<span class="acDivider"></span>'+Object.entries({all:'All',...shells}).map(([k,name])=>chip(esc(name),'material',k,k===material)).join('')+
      (scope==='ward'?chip('Original only','original','on',nativeOnly):''))
    const q=search.value.toLowerCase().replace('#','').trim().split(/\s+/)
    const matches=barrierCatalog.filter(e=>(material==='all'||e.profile===material)&&
      (scope!=='ward'||!nativeOnly||e.native)&&q.every(k=>searchTerms.get(e).includes(k)))
    const rows=matches.filter(b=>family===-1||b.family===families[family])
    const counts=new Map()
    for(const entry of matches)counts.set(entry.family,(counts.get(entry.family)||0)+1)
    updateMarkup($('.acList'),chip('All families <small>'+matches.length+'</small>','family',-1,family===-1)+
      families.map((name,i)=>{
        const count=counts.get(name)||0
        return count||family===i?chip(esc(name)+'<small>'+count+'</small>','family',i,family===i):''
      }).join(''))
    updateMarkup($('.acInfo'),'<b>'+rows.length+' barriers</b><span>'+(scope==='dome'?'Uses the selected palette and dome material.':'Original uses the source surface. Adapted uses its palette and material profile.')+'</span>')
    paint(rows,({element,description},entry)=>{
      element.setAttribute('aria-pressed',String(selection===entry.id))
      description.textContent='#'+entry.id+' · '+shells[entry.profile]+' · '+(scope==='ward'&&entry.native?'Original':'Adapted')
    })
    grid.scrollTop=0
  }
  search.oninput=render
  events.on(box,'click',e=>{
    const d=e.target.closest('button')?.dataset
    if(!d)return
    if('dismiss' in d){box.close();return}
    if('scope' in d){scope=d.scope;family=-1}
    if('family' in d)family=+d.family
    if('material' in d){material=d.material;family=-1}
    if('original' in d){nativeOnly=!nativeOnly;family=-1}
    if('clear' in d){material='all';nativeOnly=false;family=-1;search.value=''}
    if(d.shield){box.close();apply(barrierOf(d.shield),scope);return}
    render()
  })
  return {dispose(){events.dispose();search.oninput=null;box.remove()},get open(){return box.open},show(c){
    selection=c.barrierId
    scope=c.protector||!c.defenses.includes('ward')?'dome':'ward'
    render();box.showModal();search.focus()
  }}
}
