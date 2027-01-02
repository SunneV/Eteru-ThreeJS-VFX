import {canScan} from './commands.js'
import {canReinforce,obstruction} from './tactics.js'
import {stoneTarget} from './rockAim.js'

// Orders that spend energy wait for the first live tick. Helm, selection,
// engineering and the volley schedule can be edited in place while frozen.
export function planOrder(battle,ship,target,action,value){
  let key=action
  switch(action){
    case 'scan':if(!canScan(ship,target))return false;break
    case 'reinforce':if(!canReinforce(ship,value))return false;break
    case 'fire':case 'excavate':{
      const slot=action==='fire'?value:value?.slot
      const gun=ship.spec.loadout[slot]
      if(!gun)return false
      const mark=action==='fire'?target:stoneTarget(battle,value,gun)
      if(!mark||obstruction(ship,mark,gun))return false
      key='bank'+slot
      break
    }
    default:return null
  }
  const orders=battle.orders
  const i=orders.findIndex(order=>order.key===key)
  if(i>=0){
    const old=orders.splice(i,1)[0]
    if(old.action===action&&old.target===target.id&&old.value===value)return true
  }
  orders.push({action,key,target:target.id,value})
  return true
}

// Recheck energy, arcs, live contacts and the global firing interlock
// before every shot. A lost contact never redirects a manual order.
export function releaseOrders(battle,dispatch){
  const ship=battle.units[0],orders=battle.orders
  while(orders.length){
    const next=orders[0]
    if((next.action==='fire'||next.action==='excavate')&&ship.gate>battle.time)break
    orders.shift()
    if(next.action==='fire'||next.action==='scan'){
      if(!battle.units[next.target]?.hp)continue
    }
    dispatch(battle,next.action,next.value,next.target)
  }
}
