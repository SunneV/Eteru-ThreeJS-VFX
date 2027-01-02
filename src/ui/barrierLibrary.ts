import {listeners} from '../engine/listeners.js'
import {t} from '../i18n/runtime.js'
import {foldSearch} from '../catalog/searchText.js'
import {term} from './combatText.js'
import {catalogGrid,catalogHeader,translateCatalog} from './catalogGrid.js'
import {escapeHtml as esc,hexColor,translatedHtml as th,updateMarkup} from './dom.js'
import {barrierCatalog,barrierOf} from '../combat/barrierCatalog.js'
import {shells} from '../combat/plan.js'
import {equipmentIcon} from './equipment.js'
import {icon} from './icons.js'

const families=[...new Set(barrierCatalog.map(b=>b.family))]
const chip=(label,action,value,active)=>'<button data-'+action+'="'+esc(value)+'" aria-pressed="'+active+'">'+label+'</button>'
// Series names (including Prism) are identifiers. Only the two generic
// families are categories, the material with the same name is a UI term.
const familyName=name=>name.startsWith('Classic ')?term(name):name
function searchBarriers(query){
  const words=foldSearch(query).replace('#','').trim().split(/\s+/).filter(Boolean)
  if(!words.length)return barrierCatalog
  return barrierCatalog.filter(item=>{
    const text=foldSearch([item.id,item.name,item.family,item.profile,familyName(item.family),term(shells[item.profile])].join(' '))
    return words.every(word=>text.includes(word))
  })
}

function barrierCard(entry){
  const element=document.createElement('button')
  element.dataset.shield=entry.id
  element.innerHTML='<i>'+equipmentIcon('shield')+'</i><span><b></b><small></small></span>'
  ;(element.firstElementChild as HTMLElement).style.background='linear-gradient(112deg,'+entry.colors.map(hexColor).join(',')+')'
  element.querySelector('b').textContent=entry.name
  return {element,description:element.querySelector('small')}
}

export function barrierLibrary(root,apply){
  const events=listeners()
  const box=document.createElement('dialog')
  box.className='attackBrowser paper wardBrowser'
  box.innerHTML=catalogHeader(equipmentIcon('shield'))+
    '<div class="acActions"></div><div class="acLayout"><div class="acList"></div>'+
    '<div class="acResults"><div class="acInfo"></div><div class="acGrid"></div></div></div>'
  root.append(box)
  const $=q=>box.querySelector(q)
  const search=$('input')
  let selection,scope='dome',family=-1,material='all',nativeOnly=false
  const grid=$('.acGrid'),paint=catalogGrid(grid,'combatLibrary.noMatches',barrierCard)
  let lastQuery,results
  const offLanguage=translateCatalog(box,{
    title:'combatLibrary.barrierCatalog',find:'combatLibrary.findBarrier',placeholder:'combatLibrary.barrierPlaceholder',close:'combatLibrary.closeBarriers'
  },null,render)
  function render(reset=true){
    updateMarkup($('.acActions'),chip(th('combatLibrary.team'),'scope','dome',scope==='dome')+chip(th('combatLibrary.personal'),'scope','ward',scope==='ward')+
      '<span class="acDivider"></span>'+Object.entries({all:'All',...shells}).map(([k,name])=>chip(k==='all'?th('combatLibrary.all'):esc(term(name)),'material',k,k===material)).join('')+
      (scope==='ward'?chip(th('combatLibrary.nativeOnly'),'original','on',nativeOnly):''))
    if(search.value!==lastQuery){lastQuery=search.value;results=searchBarriers(lastQuery)}
    const matches=results.filter(e=>(material==='all'||e.profile===material)&&
      (scope!=='ward'||!nativeOnly||e.native))
    const rows=matches.filter(b=>family===-1||b.family===families[family])
    const counts=new Map()
    for(const entry of matches)counts.set(entry.family,(counts.get(entry.family)||0)+1)
    updateMarkup($('.acList'),chip(th('combatLibrary.allFamilies')+' <small>'+matches.length+'</small>','family',-1,family===-1)+
      families.map((name,i)=>{
        const count=counts.get(name)||0
        return count||family===i?chip(esc(familyName(name))+'<small>'+count+'</small>','family',i,family===i):''
      }).join(''))
    updateMarkup($('.acInfo'),'<b>'+th('combatLibrary.barrierCount',{count:rows.length},rows.length)+'</b><span>'+
      th(scope==='dome'?'combatLibrary.teamHint':'combatLibrary.personalHint')+'</span>')
    paint(rows,({element,description},entry)=>{
      element.setAttribute('aria-pressed',String(selection===entry.id))
      description.textContent='#'+entry.id+' · '+term(shells[entry.profile])+' · '+t(scope==='ward'&&entry.native?'combatLibrary.original':'combatLibrary.adapted')
    })
    if(reset)grid.scrollTop=0
  }
  search.oninput=render
  events.on(box,'click',e=>{
    if(e.target.closest('[data-language-slot]'))return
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
  return {dispose(){offLanguage();events.dispose();search.oninput=null;box.remove()},get open(){return box.open},show(c){
    selection=c.barrierId
    scope=c.protector||!c.defenses.includes('ward')?'dome':'ward'
    render();box.showModal();search.focus()
  }}
}
