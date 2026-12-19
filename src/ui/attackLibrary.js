import {combatCatalog,filterCombatCatalog} from '../combat/catalog.js'
import {attacks,variants,powers} from '../combat/plan.js'
import {attackBag} from '../combat/shuffle.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'

const families=['Blade','Magic','Ranged','Special']
const icons={slash:'sword',wave:'katana',beam:'wand',lightning:'lightning',meteor:'meteor',orb:'crystal_staff',volley:'crescent_staff',bow:'bow',crossbow:'crossbow',special:'angelic'}
const savedKey='eteru-attack-stars'
const group=(key,label,count,active)=>'<button data-school="'+key+'" aria-pressed="'+active+'">'+label+'<small>'+count+'</small></button>'

export function attackLibrary(root,apply,roll){
  const dialog=document.createElement('dialog')
  dialog.className='attackBrowser paper'
  dialog.setAttribute('aria-label','Attack catalog')
  root.append(dialog)
  const draw=attackBag()
  let power='preset',rows=combatCatalog
  let family='all',type='all',favorites=false,active='',stars=new Set()
  try{stars=new Set(JSON.parse(localStorage.getItem(savedKey)||'[]'))}catch{}
  dialog.innerHTML='<div class="acTop">'+icon('layers')+'<strong>Attack catalog</strong>'+
    '<label>'+icon('search')+'<input type="search" aria-label="Find an attack" placeholder="Search attacks, variants or tags"></label>'+
    '<button data-stars aria-pressed="false" title="Saved attacks">'+icon('star')+'<span>Saved</span></button>'+
    '<button data-dismiss aria-label="Close catalog">'+icon('close')+'</button></div>'+
    '<div class="acActions"><b>Power</b><div class="acPower">'+
    Object.entries({preset:'Preset',...powers}).map(([k,name])=>'<button data-power="'+k+'" title="Set the strength for Play, Apply and Shuffle">'+name+'</button>').join('')+
    '</div><button data-random title="Play a random attack from these results">'+icon('dice')+'Random</button>'+
    '<button data-shuffle title="Play every result in random order without repeats">'+icon('shuffle')+'Shuffle</button></div>'+
    '<div class="acLayout"><div class="acList" aria-label="Attack families"></div>'+
    '<div class="acResults"><div class="acInfo"></div><div class="acGrid"></div></div></div>'
  const $=s=>dialog.querySelector(s)
  const list=$('.acList'),grid=$('.acGrid'),query=$('input')
  function render(reset=true){
    const pool=filterCombatCatalog({query:query.value}).filter(e=>!favorites||stars.has(e.id))
    rows=pool.filter(e=>(type==='all'||e.type===type)&&(family==='all'||e.family===family))
    list.innerHTML=group('all','All attacks',pool.length,type==='all'&&family==='all')+
      families.map(key=>{
        const entries=combatCatalog.filter(e=>e.family===key)
        return '<section>'+group(key,key,pool.filter(e=>e.family===key).length,type==='all'&&family===key)+
          [...new Set(entries.map(e=>e.type))].map(k=>group(k,equipmentIcon(icons[k])+entries.find(e=>e.type===k).school,pool.filter(e=>e.type===k).length,type===k)).join('')+'</section>'
      }).join('')
    dialog.querySelectorAll('[data-power]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.power===power)))
    $('[data-random]').disabled=!rows.length
    $('[data-shuffle]').disabled=rows.length<2
    $('.acInfo').innerHTML='<b>'+rows.length+' / '+combatCatalog.length+' variants</b><span>Play opens the full example. Apply keeps your targets and palette.</span>'
    grid.innerHTML=rows.map(({id,type,variant,title,config,summary,school})=>
      '<article class="'+(id===active?'acActive':'')+'"><button class="acStill" data-play="'+id+'" aria-label="Play '+title+'">'+
      '<img loading="lazy" src="./assets/stills/attacks/'+id+'.png" alt=""><span>'+school+' · '+variants[type][variant]+'</span></button>'+
      '<button data-star="'+id+'" title="Save '+title+'" aria-label="Save '+title+'" aria-pressed="'+stars.has(id)+'">'+icon('star')+'</button>'+
      '<div class="acText"><b>'+title+'</b><small>'+powers[power==='preset'?config.power:power]+' · '+config.enemies+' NPC · '+config.skin+'</small>'+
      '<p>'+summary+'</p><div><button data-play="'+id+'">'+icon('play')+'Play</button>'+
      '<button data-apply="'+id+'" title="Use '+attacks[type]+' with current power, targets, timing controls and VFX">Apply</button></div></div></article>'
    ).join('')||'<div class="acEmpty">No matching attacks. <button data-clear>Clear filters</button></div>'
    if(reset)grid.scrollTop=0
    $('[data-stars]').setAttribute('aria-pressed',String(favorites))
  }
  query.oninput=()=>render()
  dialog.addEventListener('click',e=>{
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
      try{localStorage.setItem(savedKey,JSON.stringify([...stars]))}catch{}
      render(false)
      $('[data-star="'+d.star+'"]')?.focus({preventScroll:true})
      return
    }
    const entry=combatCatalog.find(x=>x.id===(d.play||d.apply))
    if(entry){dialog.close();apply(entry,!!d.apply,power);return}
    render()
  })
  return {get open(){return dialog.open},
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
