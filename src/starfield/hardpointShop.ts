import {socketStatus} from './catalog.js'
import {copyOrder} from './gunCopy.js'
import {combatRate} from './voyage.js'
import {button,icon,label,number,cost,gunArc,gunName} from './instruments.js'

const rate=value=>number(value*combatRate)+'/s'
export function gridNeed(check){
  const missing=Math.ceil(check.shortage*combatRate*10)/10
  return label('missingPower',{n:Math.max(.1,missing)})
}

// Show actual recharge after the proposed operation, including the cost
// of energising an extra feed. All rates use the same clock as the bridge.
export function gridReading(check){
  const {required,available,gross}=check
  const headroom=gross-required
  const warn=!check.ok||headroom<gross*.4
  const text=check.ok?'<span class="sf-net">'+label('net')+'</span> +'+rate(headroom):gridNeed(check)
  const hint=label('load')+' '+rate(required)+' / '+rate(available)
  return `<span class="sf-headroom${warn?' sf-warning':''}" title="${hint}">${icon('energy')}${text}</span>`
}

function purchaseSocket(save){
  const {total,max,next,price,seat}=socketStatus(save)
  const count='<span>'+label('hardpoints')+' <b>'+total+' / '+max+'</b></span>'
  if(!seat)return count+'<span class="sf-badge">'+icon('check')+label('max')+'</span>'
  const off=price>save.credits
  const title=label('addMount')+' · '+seat.size+' · '+gunArc(seat)
  const hint=off?label('missing',{n:price-save.credits}):title
  return count+button('socket',icon('plus')+title+cost(price),{hint,value:next,off,style:'sf-expand'})
}

function duplicate(save,model,rack){
  const offer=copyOrder(save,rack,model)
  if(!offer)return ''
  const {price,gun,slot,power,frame,ready,ticket}=offer
  const destination=label('slot',{n:slot+1})
  const sum=price?cost(price):label('armStore')
  const caption=label('duplicate')+' · '+gunName(gun)+(gun.grade?' II':' I')+' → '+destination
  const hint=!power.ok?gridNeed(power):price>save.credits?label('missing',{n:price-save.credits}):caption
  const action=button('duplicate',icon('copy')+caption+sum,{value:ticket,off:!ready,hint,style:'sf-copy'})
  const total=frame?'<small>'+label('includedMount')+'</small>':''
  return `<div class="sf-copy-line">${action}${total}${gridReading(power)}</div>`
}

export function hardpointShop(save,model,rack){
  return `<div class="sf-extension"><div class="sf-add-line">${purchaseSocket(save)}</div>${duplicate(save,model,rack)}</div>`
}
