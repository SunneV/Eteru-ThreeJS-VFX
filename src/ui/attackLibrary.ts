import {listeners} from '../engine/listeners.js'
import {t} from '../i18n/runtime.js'
import {attackText,npcCount,term,variantName} from './combatText.js'
import {catalogGrid,catalogHeader,translateCatalog} from './catalogGrid.js'
import {escapeHtml as esc,translatedHtml as th,updateMarkup} from './dom.js'
import {preferences} from './preferences.js'
import {combatCatalog,filterCombatCatalog} from '../combat/catalog.js'
import {attacks,elements,impacts,movements,powers,reactions} from '../combat/plan.js'
import {attackBag} from '../combat/shuffle.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'

const powerNames={preset:'Preset',...powers}
const families=['Blade','Magic','Ranged','Special']
const icons={slash:'sword',wave:'katana',beam:'wand',lightning:'lightning',meteor:'meteor',orb:'crystal_staff',volley:'crescent_staff',bow:'bow',crossbow:'crossbow',special:'angelic'}
const savedKey='eteru-attack-stars'
const group=(key,label,count,active)=>'<button data-school="'+esc(key)+'" aria-pressed="'+active+'">'+label+'<small>'+count+'</small></button>'

const sections=families.map(family=>{
  const schools=new Map()
  for(const entry of combatCatalog)if(entry.family===family)schools.set(entry.type,entry.school)
  return {family,schools}
})

function aliasesFor({type,title,summary,family,school,config}){
  return [attackText(title),attackText(summary),term(family),term(school),term(attacks[type]),variantName(config),
    term(powers[config.power]),term(elements[config.skin].name),term(impacts[config.impact]),term(movements[config.motion]),
    ...config.defenses.map(d=>term(reactions[d]))].join(' ')
}

function attackCard({id,type,config,title,summary,school}){
  const element=document.createElement('article')
  element.innerHTML='<button class="acStill"><img loading="lazy" alt=""><span></span></button>'+
    '<button data-star>'+icon('star')+'</button>'+
    '<div class="acText"><b></b><small></small><p></p><div>'+
    '<button data-play>'+icon('play')+'<span></span></button><button data-apply></button></div></div>'
  const cover=element.firstElementChild as HTMLElement,star=element.querySelector<HTMLElement>('[data-star]')
  const play=element.querySelector<HTMLElement>('[data-play]'),apply=element.querySelector<HTMLElement>('[data-apply]')
  cover.dataset.play=play.dataset.play=star.dataset.star=apply.dataset.apply=id
  cover.querySelector('img').setAttribute('src','./assets/stills/attacks/'+id+'.png')
  function translate(){
    const name=attackText(title)
    cover.setAttribute('aria-label',t('combatLibrary.playName',{name}))
    cover.querySelector('span').textContent=term(school)+' · '+variantName(config)
    star.title=t('combatLibrary.saveName',{name})
    star.setAttribute('aria-label',star.title)
    element.querySelector('b').textContent=name
    element.querySelector('p').textContent=attackText(summary)
    play.querySelector('span').textContent=t('combatLibrary.play')
    apply.textContent=t('combatLibrary.apply')
    apply.title=t('combatLibrary.applyTip',{attack:term(attacks[type])})
  }
  return {element,star,translate,description:element.querySelector('small')}
}

export function attackLibrary(root,apply,roll){
  const events=listeners()
  const dialog=document.createElement('dialog')
  dialog.className='attackBrowser paper'
  root.append(dialog)
  const draw=attackBag()
  let power='preset',rows=combatCatalog
  let family='all',type='all',favorites=false,active=''
  const stars=preferences.readSet(savedKey)
  dialog.innerHTML=catalogHeader(icon('layers'),'<button data-stars aria-pressed="false">'+icon('star')+'<span></span></button>')+
    '<div class="acActions"><b></b><div class="acPower">'+
    Object.keys(powerNames).map(k=>'<button data-power="'+k+'"></button>').join('')+
    '</div><button data-random>'+icon('dice')+'<span></span></button>'+
    '<button data-shuffle>'+icon('shuffle')+'<span></span></button></div>'+
    '<div class="acLayout"><div class="acList"></div>'+
    '<div class="acResults"><div class="acInfo"></div><div class="acGrid"></div></div></div>'
  const $=s=>dialog.querySelector(s)
  const list=$('.acList'),grid=$('.acGrid'),query=$('input')
  const paint=catalogGrid(grid,'combatLibrary.noAttacks',attackCard)
  const offLanguage=translateCatalog(dialog,{
    title:'combatLibrary.attackCatalog',find:'combatLibrary.findAttack',placeholder:'combatLibrary.attackPlaceholder',close:'combatLibrary.close'
  },()=>{
    $('[data-stars]').title=t('combatLibrary.savedAttacks')
    $('[data-stars] span').textContent=t('combatLibrary.saved')
    $('.acActions b').textContent=t('combatLibrary.power')
    for(const button of dialog.querySelectorAll<HTMLElement>('[data-power]')){
      const key=button.dataset.power
      button.title=t('combatLibrary.setPower')
      button.textContent=key==='preset'?t('combatLibrary.preset'):term(powerNames[key])
    }
    $('[data-random]').title=t('combatLibrary.playRandom')
    $('[data-random] span').textContent=t('combatLibrary.random')
    $('[data-shuffle]').title=t('combatLibrary.shuffleTip')
    $('[data-shuffle] span').textContent=t('combatLibrary.shuffle')
    list.setAttribute('aria-label',t('combatLibrary.families'))
  },render)
  // Keep the current search result (and hence the shuffle bag) stable while
  // changing languages, until the visitor edits their query.
  let lastQuery,results
  function render(reset=true){
    if(query.value!==lastQuery){
      lastQuery=query.value
      results=filterCombatCatalog({query:lastQuery,aliasesFor})
    }
    const pool=results.filter(e=>!favorites||stars.has(e.id))
    rows=pool.filter(e=>(type==='all'||e.type===type)&&(family==='all'||e.family===family))
    const counts=new Map()
    for(const entry of pool){
      counts.set(entry.family,(counts.get(entry.family)||0)+1)
      counts.set(entry.type,(counts.get(entry.type)||0)+1)
    }
    updateMarkup(list,group('all',th('combatLibrary.allAttacks'),pool.length,type==='all'&&family==='all')+
      sections.map(({family:key,schools})=>
        '<section>'+group(key,esc(term(key)),counts.get(key)||0,type==='all'&&family===key)+
        Array.from(schools,([kind,label])=>group(kind,equipmentIcon(icons[kind])+esc(term(label)),counts.get(kind)||0,type===kind)).join('')+'</section>'
      ).join(''))
    dialog.querySelectorAll<HTMLElement>('[data-power]').forEach((el:HTMLElement)=>el.setAttribute('aria-pressed',String(el.dataset.power===power)))
    $('[data-random]').disabled=!rows.length
    $('[data-shuffle]').disabled=rows.length<2
    updateMarkup($('.acInfo'),'<b>'+th('combatLibrary.variants',{shown:rows.length,total:combatCatalog.length})+
      '</b><span>'+th('combatLibrary.applyHint')+'</span>')
    paint(rows,({element,star,description},{id,config})=>{
      element.classList.toggle('acActive',id===active)
      star.setAttribute('aria-pressed',String(stars.has(id)))
      description.textContent=term(powers[power==='preset'?config.power:power])+' · '+npcCount(config.enemies)+' · '+term(elements[config.skin].name)
    })
    if(reset)grid.scrollTop=0
    $('[data-stars]').setAttribute('aria-pressed',String(favorites))
  }
  query.oninput=()=>render()
  events.on(dialog,'click',e=>{
    if(e.target.closest('[data-language-slot]'))return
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
  return {dispose(){offLanguage();events.dispose();query.oninput=null;dialog.remove()},get open(){return dialog.open},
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
