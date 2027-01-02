import {systems} from './catalog.js'
import {campaignTours,currentTour,clearedIn,payout,posting} from './patrol.js'
import {mapClock,starChart} from './waypoints.js'
import {button,icon,tool,cost,label,shipName,code,gunName,role,tourName} from './instruments.js'

const tactics=['field','armor','wings','maneuver','flak']

// The briefing lists hull classes and visible weapons. Health, firing
// sectors and damaged components remain hidden until a successful scan.
function contact(foe,id,locked){
  const weapons=foe.loadout.map(gun=>'<span title="'+gunName(gun)+'">'+icon(gun.key)+gunName(gun)+(gun.grade?' II':'')+'</span>').join('')
  const support=foe.wings?'<span title="'+label('wings')+'">'+icon('wing')+' × '+foe.wings+'</span>':''
  const flak=foe.flak?'<span title="'+label('flak')+'">'+icon('flak')+' '+foe.flak+'</span>':''
  const mark=locked?'':`<canvas width="200" height="200" data-briefing="${id+1}" aria-hidden="true"></canvas>`
  return `<li><div class="sf-id">${icon(locked?'lock':'logo')}${mark}</div>
    <div><div class="sf-row"><b>${shipName(foe.key)}</b><span>${role(foe.role)}</span></div>
    <div class="sf-intel">${weapons}${support}${flak}</div></div></li>`
}

function ledger(save){
  const count=save.cleared+save.patrol,total=systems.length*campaignTours
  const score=count>=total?label('freePatrol')+' · '+count:count+' / '+total
  const width=Math.min(100,count/total*100)
  return `<div class="sf-ledger"><div class="sf-row"><span>${label('cleared')}</span><b>${score}</b></div>
    <div class="sf-training"><i style="width:${width}%"></i></div></div>`
}

const jobs=['ilyra','talos','aster','nacre','ossa','cinder','eidolon','helion']

export function map(state){
  const {index,save,tour}=state,sys=posting(index,tour),cleared=clearedIn(save,tour)
  const latest=currentTour(save)
  const badge=tourName(tour,true)
  const pages=latest?'<div class="sf-tours">'+
    button('tour',icon('prev'),{value:tour-1,off:tour===0,hint:label('prev')})+
    '<strong>'+badge+'</strong>'+
    button('tour',icon('next'),{value:tour+1,off:tour>=latest,hint:label('next')})+
    (tour!==latest?button('tour',icon('jump'),{value:latest,hint:label('available')}):'')+'</div>':''
  const objective=tour?label('tactics.'+tactics['variant' in sys?sys.variant:undefined]):label('jobs.'+jobs[index])
  const locked=index>cleared
  const foes=sys.foes.map((foe,i)=>contact(foe,i,locked)).join('')
  const status=locked?label('locked',{name:systems[index-1].name}):index<cleared?label('cleared'):label('available')
  return `<div class="sf-yard sf-map">
    <section class="sf-showcase"><div class="sf-heading"><small>${label('map')} <i></i> ${cleared} / ${systems.length}</small>
      <h1>${sys.name}</h1>${pages}<span class="sf-globe" aria-hidden="true"><i></i><b>${code(index)}</b></span></div>${starChart(index,cleared)}
      <div class="sf-orbit">${tool('prev')}${tool('next')}<span>${status}</span>${mapClock(state.freezeOrbits)}</div>
    </section>
    <aside class="sf-panel sf-details">
      <div class="sf-briefing"><div class="sf-dossier"><small>${label('mission')} ${code(index)} · ${label('threat')} ${sys.threat}</small>
        <h2>${sys.name}</h2><p>${objective}</p></div>
      <div class="sf-row"><h2>${label('reward')}</h2>${cost(payout(save,index,tour))}</div>
      <div class="sf-arsenal"><h2>${label('foe')}</h2><ul class="sf-arm-list sf-manifest">${foes}</ul></div>
      ${ledger(save)}</div>
      <div class="sf-actions"><div class="sf-row">${button('view',icon('hangar')+shipName(save.ship),{value:'hangar',style:'sf-link'})}
        ${button('view',icon('refit')+label('refit'),{value:'refit',style:'sf-link'})}</div>
        ${button('launch',locked?icon('lock')+status:'<kbd>'+label('spaceKey')+'</kbd>'+label('jump',{name:sys.name})+icon('jump'),{off:locked,style:'sf-primary'})}
      </div>
    </aside>
  </div>`
}
