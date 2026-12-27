import {translatedHtml} from '../ui/dom.js'
import {languageSlot} from '../ui/languageMenu.js'
import {yard,outfit,systems,rewardFor} from './catalog.js'
import {helmRate} from './power.js'
import {combatRate} from './voyage.js'
import {armory} from './refit.js'
import {scopeCanvas} from './telemetry.js'
import {starChart} from './waypoints.js'
import {button,icon,tool,cost,label,shipName,code,gunArc,gunName,gunRange,number,role} from './instruments.js'

function mast({view,save}){
  const graphics=view==='dock'?button('display',icon('display'),{hint:translatedHtml('common.quality'),style:'sf-tool sf-display'}):''
  const nav=(view==='dock'?['hangar','refit']:['dock','hangar','refit','map']).map(key=>button('view',icon(key==='dock'?'logo':key)+label(key==='dock'?'port':key),{value:key,pressed:key===view})).join('')
  return `<header class="sf-mast">
    <div>${tool('back')}<div class="sf-identity">${icon('logo')}<div><small>ETERU</small>Starfield Command</div></div></div>
    <nav>${nav}</nav>
    <div><span title="${label('credits')}">${cost(save.credits)}</span>${graphics}${tool('manual')}
      ${tool(save.sound?'sound':'muted','sound','sound')}${tool('full')}${languageSlot}</div></header>`
}

function shipStats(model){
  const systems=[['hull',model.hp],['shield','6 × '+model.shield],['speed',number(model.speed*combatRate)+' km/s'],
    ['turnRate',number(helmRate(model)*combatRate)+'°/s'],['capacity',model.capacity],['output','+'+number(model.output*combatRate)+'/s']]
  return `<div class="sf-specs">${systems.map(([key,value])=>`<div><small>${label(key)}</small><b>${value}</b></div>`).join('')}</div>`
}

function armament(model,current){
  const guns=model.slots.map(({slot,weapon,mounts})=>{
    const gun=model.loadout.find(g=>g.slot===slot)
    const name=gun?gunName(gun)+(gun.price?' II':''):label('empty')
    const stats=gun?gunRange(gun)+' km':'—'
    return '<li>'+button('rack','<kbd>'+(slot+1)+'</kbd>'+icon(weapon||'next')+'<b>'+name+
      '</b><span>'+stats+'</span><span>'+gunArc({mounts})+'</span>',{value:slot,pressed:slot===current})+'</li>'
  })
  if(model.wings)guns.push(`<li>${icon('wing')}<b>${label('deck')}</b><span>× ${model.wings}</span></li>`)
  return `<ul class="sf-arm-list">${guns.join('')}</ul>`
}

const keyCap=()=>'<kbd>'+label('spaceKey')+'</kbd>'
function purchase(model,save){
  const key=model.key
  if(save.ship===key)return model.loadout.length
    ?button('proceed',keyCap()+label('undock')+icon('next'),{style:'sf-primary'})
    :button('view',label('needGun'),{value:'refit',style:'sf-primary'})
  const own=save.ships.includes(key),off=!own&&save.credits<model.price
  const text=own?label('equip'):label('buy')+cost(model.price)
  const warning=off?' <small>'+label('missing',{n:model.price-save.credits})+'</small>':''
  return button('ship',text+warning,{style:'sf-primary',value:key,off})
}

function ribbon({save,preview}){
  return yard.map(({key,price},index)=>{
    const text=`<small>${code(index)}${save.ship===key?icon('check'):''}</small>${shipName(key)}`
    const hint=shipName(key)+(save.ships.includes(key)?'':' · '+price)
    return button('preview',text,{value:key,hint,pressed:key===preview})
  }).join('')
}

function hangar(state){
  const {preview,save}=state,model=outfit(save,preview)
  const no=yard.findIndex(ship=>ship.key===preview)
  return `<div class="sf-yard sf-hangar">
    <section class="sf-showcase">
      <div class="sf-heading"><small>${role(model.role)} <i></i> ${code(no)} / ${yard.length}</small>
        <h1>${shipName(preview)}</h1></div>
      <div class="sf-window" data-orbit></div>
      <div class="sf-orbit">${tool('prev')}${tool('next')}<span>${label('rotate')}</span>${tool('reset')}</div>
    </section>
    <aside class="sf-panel sf-details">
      <div class="sf-dossier"><div class="sf-row"><h2>${label('stats')}</h2>
        ${save.ship===preview?'<span class="sf-badge">'+icon('check')+label('equipped')+'</span>':''}</div>
        <p>${label('ships.'+preview)}</p>
      </div>
      <div class="sf-hangar-schematic">${scopeCanvas('yard')}</div>
      ${shipStats(model)}
      ${button('edit',icon('core')+label('cores.'+model.core),{value:-2,style:'sf-core',off:preview!==save.ship})}
      <div class="sf-arsenal"><div class="sf-row"><h2>${label('weapons')}</h2>
        ${button('edit',icon('refit')+label('refit'),{value:state.rack,style:'sf-link',off:preview!==save.ship})}</div>
        ${armament(model,state.rack)}</div>
      <div class="sf-actions">${purchase(model,save)}</div>
    </aside>
    <nav aria-label="${label('choose')}" class="sf-ribbon">${ribbon(state)}</nav>
  </div>`
}

const jobs=['ilyra','talos','aster','nacre','ossa','cinder','eidolon','helion']

function map(state){
  const {index,save}=state,sys=systems[index],cleared=save.cleared
  const locked=index>cleared
  const foes=sys.foes.map(foe=>`<li>${icon('logo')}<b>${shipName(foe.key)}</b><span>${role(foe.role)}</span></li>`).join('')
  const status=locked?label('locked',{name:systems[index-1].name}):index<cleared?label('cleared'):label('available')
  return `<div class="sf-yard sf-map">
    <section class="sf-showcase"><div class="sf-heading"><small>${label('map')} <i></i> ${cleared} / ${systems.length}</small>
      <h1>${sys.name}</h1></div>${starChart(index,cleared)}
      <div class="sf-orbit">${tool('prev')}${tool('next')}<span>${status}</span></div>
    </section>
    <aside class="sf-panel sf-details">
      <div class="sf-dossier"><small>${label('mission')} ${code(index)} · ${label('threat')} ${sys.threat}</small>
        <h2>${sys.name}</h2><p>${label('jobs.'+jobs[index])}</p></div>
      <div class="sf-row"><h2>${label('reward')}</h2>${cost(rewardFor(save,index))}</div>
      <div class="sf-arsenal"><h2>${label('foe')}</h2><ul class="sf-arm-list">${foes}</ul></div>
      <div class="sf-actions"><div class="sf-row">${button('view',icon('hangar')+shipName(save.ship),{value:'hangar',style:'sf-link'})}
        ${button('view',icon('refit')+label('refit'),{value:'refit',style:'sf-link'})}</div>
        ${button('launch',locked?icon('lock')+status:keyCap()+label('jump',{name:sys.name})+icon('jump'),{off:locked,style:'sf-primary'})}
      </div>
    </aside>
  </div>`
}

function dock(state){
  const {save,view}=state,ship=outfit(save)
  const flight=view==='orbit'
  const heading=flight?'orbit':'port'
  const ready=!!ship.loadout.length
  const prompt=label(ready?(flight?'pickRoute':'undock'):'needGun')
  return `<div class="sf-berth">
    <div class="sf-window" data-orbit></div>
    <div class="sf-dock-heading">
      <small>${icon('logo')}${label(heading)} <i></i> ${role(ship.role)}</small>
      <h1>${shipName(ship.key)}</h1>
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
