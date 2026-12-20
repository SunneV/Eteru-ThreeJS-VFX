import {listeners} from '../engine/listeners.js'
import {catalogGrid} from './catalogGrid.js'
import {escapeHtml as esc,updateMarkup} from './dom.js'
import {preferences} from './preferences.js'
import {combatCatalog,filterCombatCatalog} from '../combat/catalog.js'
import {attacks,variants,powers} from '../combat/plan.js'
import {attackBag} from '../combat/shuffle.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'

const families=['Blade','Magic','Ranged','Special']
const icons={slash:'sword',wave:'katana',beam:'wand',lightning:'lightning',meteor:'meteor',orb:'crystal_staff',volley:'crescent_staff',bow:'bow',crossbow:'crossbow',special:'angelic'}
const savedKey='eteru-attack-stars'
const group=(key,label,count,active)=>'<button data-school="'+esc(key)+'" aria-pressed="'+active+'">'+label+'<small>'+count+'</small></button>'

const sections=families.map(family=>{
  const schools=new Map()
  for(const entry of combatCatalog)if(entry.family===family)schools.set(entry.type,entry.school)
  return {family,schools}
})

function attackCard({id,type,variant,title,summary,school}){
  const element=document.createElement('article')
  element.innerHTML='<button class="acStill"><img loading="lazy" alt=""><span></span></button>'+
    '<button data-star>'+icon('star')+'</button>'+
    '<div class="acText"><b></b><small></small><p></p><div>'+
    '<button data-play>'+icon('play')+'Play</button><button data-apply>Apply</button></div></div>'
  const cover=element.firstElementChild,star=element.querySelector('[data-star]')
  const play=element.querySelector('[data-play]'),apply=element.querySelector('[data-apply]')
  cover.dataset.play=play.dataset.play=star.dataset.star=apply.dataset.apply=id
  cover.setAttribute('aria-label','Play '+title)
  cover.querySelector('img').setAttribute('src','./assets/stills/attacks/'+id+'.png')
  cover.querySelector('span').textContent=school+' · '+variants[type][variant]
  star.title='Save '+title
  star.setAttribute('aria-label',star.title)
  element.querySelector('b').textContent=title
  element.querySelector('p').textContent=summary
  apply.title='Use '+attacks[type]+' with current power, targets, timing controls and VFX'
  return {element,star,description:element.querySelector('small')}
}

export function attackLibrary(root,apply,roll){
  const events=listeners()
  const dialog=document.createElement('dialog')
  dialog.className='attackBrowser paper'
  dialog.setAttribute('aria-label','Attack catalog')
  root.append(dialog)
  const draw=attackBag()
  let power='preset',rows=combatCatalog
  let family='all',type='all',favorites=false,active=''
  const stars=preferences.readSet(savedKey)
  dialog.innerHTML='<div class="acTop">'+icon('layers')+'<strong>Attack catalog</strong>'+
    '<label>'+icon('search')+'<input type="search" aria-label="Find an attack" placeholder="Search attacks, variants or tags"></label>'+
    '<button data-stars aria-pressed="false" title="Saved attacks">'+icon('star')+'<span>Saved</span></button>'+
    '<button data-dismiss aria-label="Close catalog">'+icon('close')+'</button></div>'+
    '<div class="acActions"><b>Power</b><div class="acPower">'+
    Object.entries({preset:'Preset',...powers}).map(([k,name])=>'<button data-power="'+k+'" title="Set the strength for Play, Apply and Shuffle">'+esc(name)+'</button>').join('')+
    '</div><button data-random title="Play a random attack from these results">'+icon('dice')+'Random</button>'+
    '<button data-shuffle title="Play every result in random order without repeats">'+icon('shuffle')+'Shuffle</button></div>'+
    '<div class="acLayout"><div class="acList" aria-label="Attack families"></div>'+
    '<div class="acResults"><div class="acInfo"></div><div class="acGrid"></div></div></div>'
  const $=s=>dialog.querySelector(s)
  const list=$('.acList'),grid=$('.acGrid'),query=$('input')
  const paint=catalogGrid(grid,'No matching attacks.',attackCard)
  function render(reset=true){
    const pool=filterCombatCatalog({query:query.value}).filter(e=>!favorites||stars.has(e.id))
    rows=pool.filter(e=>(type==='all'||e.type===type)&&(family==='all'||e.family===family))
    const counts=new Map()
    for(const entry of pool){
      counts.set(entry.family,(counts.get(entry.family)||0)+1)
      counts.set(entry.type,(counts.get(entry.type)||0)+1)
    }
    updateMarkup(list,group('all','All attacks',pool.length,type==='all'&&family==='all')+
      sections.map(({family:key,schools})=>
        '<section>'+group(key,esc(key),counts.get(key)||0,type==='all'&&family===key)+
        Array.from(schools,([kind,label])=>group(kind,equipmentIcon(icons[kind])+esc(label),counts.get(kind)||0,type===kind)).join('')+'</section>'
      ).join(''))
    dialog.querySelectorAll('[data-power]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.power===power)))
    $('[data-random]').disabled=!rows.length
    $('[data-shuffle]').disabled=rows.length<2
    updateMarkup($('.acInfo'),'<b>'+rows.length+' / '+combatCatalog.length+' variants</b><span>Play opens the full example. Apply keeps your targets and palette.</span>')
    paint(rows,({element,star,description},{id,config})=>{
      element.classList.toggle('acActive',id===active)
      star.setAttribute('aria-pressed',String(stars.has(id)))
      description.textContent=powers[power==='preset'?config.power:power]+' · '+config.enemies+' NPC · '+config.skin
    })
    if(reset)grid.scrollTop=0
    $('[data-stars]').setAttribute('aria-pressed',String(favorites))
  }
  query.oninput=()=>render()
  events.on(dialog,'click',e=>{
    if(e.target===dialog){
      const r=dialog.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
      return
    }
    const el=e.target.closest('button')
    if(!el)return
    const d=el.dataset
    if(d.power){power=d.power;render(false);return}
    if(d.random!=null||d.shuffle!=null){dialog.close();roll(d.shuffle!=null);return}
    if(d.dismiss!=null){dialog.close();return}
    if(d.clear!=null){family=type='all';favorites=false;query.value=''}
    if(d.school){
      family=families.includes(d.school)?d.school:'all'
      type=Object.hasOwn(attacks,d.school)?d.school:'all'
    }
    if(d.stars!=null)favorites=!favorites
    if(d.star){
      if(stars.has(d.star))stars.delete(d.star)
      else stars.add(d.star)
      preferences.write(savedKey,[...stars])
      if(favorites)render(false)
      else{
        el.setAttribute('aria-pressed',String(stars.has(d.star)))
        el.focus({preventScroll:true})
      }
      return
    }
    const entry=combatCatalog.find(x=>x.id===(d.play||d.apply))
    if(entry){dialog.close();apply(entry,!!d.apply,power);return}
    render()
  })
  return {dispose(){events.dispose();query.oninput=null;dialog.remove()},get open(){return dialog.open},
    get power(){return power},
    get size(){return rows.length},
    draw(config){return draw(rows,config?config.type+'-'+config.variant:null)},
    show(config,filter='all'){
    if(filter!=='all'){family='all';type=filter;favorites=false;query.value=''}
    else{family=type='all';favorites=false;query.value=''}
    active=config.type+'-'+config.variant
    render()
    dialog.showModal()
    query.focus()
  }}
}
