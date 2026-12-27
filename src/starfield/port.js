import {languageSlot} from '../ui/languageMenu.js'
import {yard,outfit,systems,rewardFor} from './catalog.js'
import {armory} from './refit.js'
import {scopeCanvas} from './telemetry.js'
import {starChart} from './waypoints.js'
import {button,icon,tool,cost,label,shipName,code,gunArc,gunName,gunRange,number,role} from './instruments.js'

function mast({view,save}){
  const nav=['hangar','map','refit'].map(key=>button('view',icon(key)+label(key),{value:key,pressed:key===view})).join('')
  return `<header class="sf-mast">
    <div>${tool('back')}<div class="sf-identity">${icon('logo')}<div><small>ETERU</small>Starfield Command</div></div></div>
    <nav>${nav}</nav>
    <div><span title="${label('credits')}">${cost(save.credits)}</span>${tool('manual')}
      ${tool(save.sound?'sound':'muted','sound','sound')}${tool('full')}${languageSlot}</div></header>`
}

function shipStats(model){
  const systems=[['hull',model.hp],['shield','6 × '+model.shield],['speed',number(model.speed)+' km/s'],
    ['turnRate',Math.round(model.turn)+'°/s'],['capacity',model.capacity],['output','+'+number(model.output)+'/s']]
  return `<div class="sf-specs">${systems.map(([key,value])=>`<div><small>${label(key)}</small><b>${value}</b></div>`).join('')}</div>`
}

function armament(model){
  const guns=model.loadout.map((gun,i)=>`<li><button type="button" class="sf-btn" data-sf="showArc" data-value="${i}" aria-pressed="${i===0}">${icon(gun.key)}<b>${gunName(gun)} ${gun.price?'II':''}</b>
    <span title="${label('range')}">${gunRange(gun)} km</span><span title="${label('angle')}">${gunArc(gun)}</span></button></li>`)
  if(model.wings)guns.push(`<li>${icon('wing')}<b>${label('deck')}</b><span>× ${model.wings}</span></li>`)
  return `<ul class="sf-arm-list">${guns.join('')}</ul>`
}

function purchase(model,save){
  const key=model.key
  if(save.ship===key)return button('view',label('toMap')+icon('next'),{value:'map',style:'sf-primary'})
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
  return `<div class="sf-yard">
    <section class="sf-showcase">
      <div class="sf-heading"><small>${role(model.role)} <i></i> ${code(no)} / ${yard.length}</small>
        <h1>${shipName(preview)}</h1></div>
      <div class="sf-window" data-orbit></div>
      <div class="sf-hangar-schematic">${scopeCanvas()}</div>
      <div class="sf-orbit">${tool('prev')}${tool('next')}<span>${label('rotate')}</span>${tool('reset')}</div>
    </section>
    <aside class="sf-panel sf-details">
      <div class="sf-dossier"><div class="sf-row"><h2>${label('stats')}</h2>
        ${save.ship===preview?'<span class="sf-badge">'+icon('check')+label('equipped')+'</span>':''}</div>
        <p>${label('ships.'+preview)}</p>
      </div>
      ${shipStats(model)}
      <div class="sf-arsenal"><div class="sf-row"><h2>${label('weapons')}</h2>
        ${button('view',icon('refit')+label('refit'),{value:'refit',style:'sf-link'})}</div>
        ${armament(model)}</div>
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
        ${button('launch',locked?icon('lock')+status:label('jump',{name:sys.name})+icon('jump'),{off:locked,style:'sf-primary'})}
      </div>
    </aside>
  </div>`
}

export function port(state){
  return mast(state)+(state.view==='refit'?armory(state):state.view==='map'?map(state):hangar(state))
}
