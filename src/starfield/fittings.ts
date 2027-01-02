import {shipFor} from './catalog.js'
import {gridNeed} from './hardpointShop.js'
import {powerCheck,quote} from './campaign.js'
import {bayLimit,overhaul} from './shipyard.js'
import {flakLevels,rebuildSeconds} from './squadrons.js'
import {combatRate} from './voyage.js'
import {icon,button,label,number,cost} from './instruments.js'

function install(save,name,level,title){
  const active=save[name]===level,price=quote(save,name,level)
  const grid=price!==null&&!active?powerCheck(save,name,level):null
  const blocked=grid&&!grid.ok
  const disabled=!!blocked||active||price===null||price>save.credits
  const verb=blocked?icon('energy')+'−'+number(Math.ceil(grid.shortage*combatRate*10)/10)+'/s':active?icon('check'):price===null?icon('lock'):price?cost(price):label('fit')
  const hint=blocked?gridNeed(grid):price>save.credits?label('missing',{n:price-save.credits}):title
  return button(name,'<b>'+title+'</b><small>'+verb+'</small>',{value:level,off:disabled,pressed:active,hint:active?title+' · '+label('installed'):hint})
}

function option(save,name,max,heading,detail){
  const items=Array.from({length:max},(_,i)=>install(save,name,i+1,name==='hangar'?'× '+3*(i+1):'Mk '+(i+1)))
  const remove=button(name,label('unmount'),{off:!save[name],value:0,style:'sf-link'})
  return '<article class="sf-option sf-module"><div class="sf-row"><h3>'+icon(name==='hangar'?'wing':'flak')+
    heading+'</h3>'+remove+'</div><p>'+detail+'</p><div>'+items.join('')+'</div></article>'
}

export function fittings(save){
  const hull=shipFor(save.ship)
  const wing=option(save,'hangar',bayLimit(hull),label('hangarModule')+' · '+save.hangar*3+' / '+bayLimit(hull)*3,
    label('supportTime')+' · '+number(rebuildSeconds/combatRate)+' s')
  const rank=save.flak||1
  const data=flakLevels[rank]
  const anti=option(save,'flak',flakLevels.length-1,label('flak'),
    'Mk '+rank+' · '+data.range+' km · '+number(data.delay/combatRate)+' s · '+icon('energy')+' '+data.energy)
  return wing+anti
}

export function creditStatus(save){
  const full=overhaul(shipFor(save.ship),save)
  const status=full.complete?icon('check')+' '+label('max'):full.done+' / '+full.steps
  return '<div class="sf-grant"><div class="sf-row"><strong>'+label('yardCredit')+'</strong>'+
    cost(save.fund)+'</div><div class="sf-row"><span>'+status+'</span>'+
    (full.complete?'':'<span>+'+cost(full.total)+'</span>')+'</div></div>'
}
