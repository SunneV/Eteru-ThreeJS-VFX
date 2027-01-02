import {canMount,outfit,socketStatus} from './catalog.js'
import {armQuote,equip,install,powerCheck} from './campaign.js'

// Use the first compatible open feed, including an empty extension the
// captain already owns. Never remove another gun to make room.
export function copyOrder(save,source,ship=outfit(save)){
  const gun=ship.loadout.find(g=>g.slot===source)
  if(!gun)return null
  const {model,grade}=gun
  const matches=seat=>!seat.weapon&&canMount(ship.key,seat.slot,model)
  const open=ship.slots.find(matches)
  const expansion=socketStatus(save)
  const seat=open??expansion.seat
  if(!seat||!matches(seat))return null
  const slot=seat.slot,frame=open?0:expansion.price
  const preview=open?save:{...save,sockets:expansion.bought+1}
  const cost=armQuote(preview,slot,model,grade)
  if(cost===null)return null
  const price=frame+cost,power=powerCheck(preview,'install',model,slot,grade)
  // Recheck the whole offer if another tab or click has changed stock.
  const ticket=[ship.key,source,slot,model,grade,frame,cost].join('/')
  return {gun,slot,frame,cost,price,power,ticket,ready:price<=save.credits&&power.ok}
}

export function fitCopy(save,source,ticket){
  const offer=copyOrder(save,source)
  if(!offer?.ready||offer.ticket!==ticket)return null
  const {slot,frame,gun}=offer
  // Buy both or neither. Preserve the active save object's storage token.
  const draft=structuredClone(save)
  if(frame&&!equip(draft,'socket',slot))return null
  if(!install(draft,slot,gun.model,gun.grade))return null
  Object.assign(save,draft)
  return slot
}
