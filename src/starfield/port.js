import {translatedHtml} from '../ui/dom.js'
import {languageSlot} from '../ui/languageMenu.js'
import {launchIssue,yard,outfit,socketStatus} from './catalog.js'
import {quote} from './campaign.js'
import {overhaul,rebate} from './shipyard.js'
import {strengths,readiness,supportSlots} from './readiness.js'
import {map} from './briefing.js'
import {armory} from './refit.js'
import {careerBar} from './careerBar.js'
import {scopeCanvas} from './telemetry.js'
import {button,icon,tool,cost,label,shipName,code,gunArc,gunName,gunRange,role} from './instruments.js'

function mast({view,save}){
  const graphics=view==='dock'?button('display',icon('display'),{hint:translatedHtml('common.quality'),style:'sf-tool sf-display'}):''
  const compact={dock:'navPort',hangar:'navYard',refit:'navGear',map:'navMap'}
  const nav=(view==='dock'?['hangar','refit']:['dock','hangar','refit','map']).map(key=>{
    const hint=label(key==='dock'?'port':key)
    const name='<span data-compact="'+label(compact[key])+'"><span>'+hint+'</span></span>'
    return button('view',icon(key==='dock'?'logo':key)+name,{value:key,hint,pressed:key===view})
  }).join('')
  return `<header class="sf-mast">
    <div>${tool('back')}<div class="sf-identity">${icon('logo')}<div><small>ETERU</small>Starfield Command</div></div></div>
    <nav>${nav}</nav>
    <div><span title="${label('credits')}">${cost(save.credits)}</span>${graphics}${tool('help','manual','manual')}
      ${tool(save.sound?'sound':'muted','sound','sound')}${tool('full')}${languageSlot}</div></header>`
}

function armament(model,current,active){
  const guns=model.slots.map(({slot,weapon,mounts,size})=>{
    const gun=model.loadout.find(g=>g.slot===slot)
    const name=gun?gunName(gun)+(gun.grade?' II':''):label('empty')
    const stats=gun?gunRange(gun)+' km':'—'
    return '<li>'+button('rack','<kbd>'+(slot+1)+' · '+(size??'S')+'</kbd>'+icon(weapon||'next')+'<b>'+name+
      '</b><span>'+stats+'</span><span>'+gunArc({mounts})+'</span>',{value:slot,pressed:slot===current})+'</li>'
  })
  const aux=supportSlots(model,active)
  if(aux)guns.push(aux)
  return `<ul class="sf-arm-list">${guns.join('')}</ul>`
}

const keyCap=()=>'<kbd>'+label('spaceKey')+'</kbd>'
function purchase(model,save){
  const key=model.key
  if(save.ship===key){
    const reason=launchIssue(model)
    return button('proceed',keyCap()+label(reason||'undock')+icon('next'),{style:'sf-primary'})
  }
  const own=save.ships.includes(key),price=quote(save,'ship',key),off=save.credits<price
  const text=own?label('equip'):label('buy')+cost(price)
  const warning=off?' <small>'+label('missing',{n:price-save.credits})+'</small>':''
  const reduction=rebate(save,model)
  const credit=reduction?'<div class="sf-rebate">'+label('yardCredit')+' −'+reduction+' <s>'+model.price+'</s></div>':''
  return credit+button('ship',text+warning,{style:'sf-primary',value:key,off})
}

function ribbon({save,preview}){
  return yard.map(({key},index)=>{
    const price=quote(save,'ship',key),model=outfit(save,key)
    const text=`<small><em>${role(model.role)}</em>${save.ship===key?icon('check'):code(index)}</small>${shipName(key)}<span>${icon('powerGraph')}${readiness(model)}</span>`
    const hint=shipName(key)+' · '+role(model.role)+(save.ships.includes(key)?'':' · '+price)
    return button('preview',text,{value:key,hint,pressed:key===preview})
  }).join('')
}

function hangar(state){
  const {preview,save}=state,model=outfit(save,preview)
  const no=yard.findIndex(ship=>ship.key===preview)
  const progress=overhaul(yard[no],preview===save.ship?save:save.berths[preview])
  return `<div class="sf-yard sf-hangar">
    <section class="sf-showcase">
      <div class="sf-heading"><small>${role(model.role)} <i></i> ${code(no)} / ${yard.length}</small>
        <h1>${shipName(preview)}</h1>
        <div class="sf-build">${label('tech')} · ${progress.done} / ${progress.steps}</div></div>
      <div class="sf-window" data-orbit></div>
      <div class="sf-orbit">${tool('prev')}${tool('next')}<span>${label('rotate')}</span>${tool('reset')}</div>
    </section>
    <aside class="sf-panel sf-details">
      <div class="sf-hangar-body">
        <div class="sf-dossier"><div class="sf-row"><h2>${label('stats')}</h2>
          ${save.ship===preview?'<span class="sf-badge" title="'+label('equipped')+'">'+icon('check')+'<span>'+label('equipped')+'</span></span>':''}</div>
          <p>${label('ships.'+preview)}</p>
        </div>
        <div class="sf-hangar-schematic">${scopeCanvas('yard')}</div>
        ${strengths(model,outfit(save))}
        ${button('edit',icon('core')+label('cores.'+model.core),{value:-2,style:'sf-core',off:preview!==save.ship})}
        <div class="sf-arsenal"><div class="sf-row"><h2>${label('weapons')} · ${model.slots.length} / ${socketStatus(save,preview).max}</h2>
          ${button('edit',icon('refit')+label('refit'),{value:state.rack,style:'sf-link',off:preview!==save.ship})}</div>
          ${armament(model,state.rack,preview===save.ship)}</div>
      </div>
      <div class="sf-actions">${purchase(model,save)}</div>
    </aside>
    <nav aria-label="${label('choose')}" class="sf-ribbon">${ribbon(state)}</nav>
  </div>`
}

function dock(state){
  const {save,view}=state,ship=outfit(save)
  const flight=view==='orbit'
  const heading=flight?'orbit':'port'
  const prompt=label(launchIssue(ship)||(flight?'pickRoute':'undock'))
  return `<div class="sf-berth">
    <div class="sf-window" data-orbit></div>
    ${flight?'':careerBar(save)}
    <div class="sf-dock-heading">
      <small>${icon('logo')}${label(heading)} <i></i> ${role(ship.role)}</small>
      <h1>${shipName(ship.key)}</h1>
      <section class="sf-berth-rating">${icon('powerGraph')}${label('rating')} <b>${readiness(ship)}</b><i></i>${icon('shield')} 6 × ${ship.shield}<i></i>${icon('pulse')} ${ship.loadout.length}${ship.wings?' '+icon('wing')+' '+ship.wings:''}</section>
      <div>${button('proceed',keyCap()+prompt+icon('next'),{style:'sf-primary'})}
        ${flight?button('view',icon('hangar')+label('leave'),{value:'dock'}):
          button('view',icon('refit')+label('refit'),{value:'refit'})}</div>
    </div>
  </div>`
}
export function port(state){
  if(state.view==='departure')return `<div class="sf-castoff sf-window">
    <div>${label('departing')}<i></i></div></div>`
  if(state.view==='orbit')return dock(state)
  if(state.view==='dock')return mast(state)+dock(state)
  return mast(state)+(state.view==='refit'?armory(state):state.view==='map'?map(state):hangar(state))
}
