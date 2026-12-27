import {graphicsMode} from './quality.js'
import {commend,roster} from './crew.js'
import {canMount,generators,levels,shipFor,slotsFor,systems,weapons,yard,rewardFor} from './catalog.js'

export const storageKey='eteru.starfield.command.1'
const initial=yard[0].key
const integer=(n,max,base=0)=>Number.isInteger(n)&&n>=0&&n<=max?n:base
const valid=(list,allowed,starter)=>[...new Set([starter,...(Array.isArray(list)?list.filter(allowed):[])])]
export function campaign(data={}){
  const ships=valid(data?.ships,key=>yard.some(s=>s.key===key),initial)
  const cores=valid(data?.cores,key=>typeof key==='string'&&Object.hasOwn(generators,key),'arc')
  const tech={},unlocked={},fitted={}
  for(const [name,prices] of Object.entries(levels))tech[name]=integer(data?.tech?.[name],prices.length)
  for(const key of Object.keys(weapons)){
    unlocked[key]=data?.unlocked?.[key]===1?1:0
    fitted[key]=integer(data?.fitted?.[key],unlocked[key])
  }
  const racks={},grades={}
  for(const key of ships){
    const row=data?.racks?.[key]
    if(!Array.isArray(row))continue
    racks[key]=slotsFor(key).map(({slot,weapon})=>{
      const pick=row[slot]
      return (pick===null||typeof pick==='string')&&canMount(key,slot,pick)?pick:weapon
    })
    grades[key]=racks[key].map((gun,i)=>gun?integer(data?.grades?.[key]?.[i],unlocked[gun],fitted[gun]):0)
  }
  return {racks,grades,graphics:graphicsMode(data?.graphics),crew:roster(data?.crew),ship:ships.includes(data?.ship)?data.ship:initial,ships,cores,
    core:cores.includes(data?.core)?data.core:'arc',tech,unlocked,fitted,
    credits:integer(data?.credits,1e9,160),cleared:integer(data?.cleared,systems.length),
    wins:integer(data?.wins,1e8),sound:data?.sound!==false,auto:data?.auto!==false}
}

export function load(){
  try{return campaign(JSON.parse(localStorage.getItem(storageKey)))}
  catch{return campaign()}
}

export function persist(save){
  try{localStorage.setItem(storageKey,JSON.stringify(save));return true}
  catch{return false}
}

export function quote(save,category,key){
  switch(category){
    case 'ship':
      if(shipFor(key).key!==key)return null
      return save.ships.includes(key)?0:shipFor(key).price
    case 'core':
      if(!Object.hasOwn(generators,key))return null
      return save.cores.includes(key)?0:generators[key].price
    case 'tech':
      if(!Object.hasOwn(levels,key))return null
      return levels[key][save.tech[key]]??null
    case 'arm':
      if(!Object.hasOwn(weapons,key))return null
      return save.unlocked[key]?0:weapons[key][1].price
    default:return null
  }
}

export function equip(save,category,key){
  const price=quote(save,category,key)
  if(price===null||price>save.credits)return false
  save.credits-=price
  if(category==='tech')save.tech[key]++
  else if(category==='arm'){
    save.unlocked[key]=1
    save.fitted[key]=1-save.fitted[key]
  }else{
    if(price)save[category+'s'].push(key)
    save[category]=key
  }
  return true
}

// A heavy blueprint is purchased once. The actual mounting and grade
// belong to this particular position on this hull, including empty bays.
export function install(save,slot,weapon,grade=0){
  const key=save.ship,layout=slotsFor(key)
  if(!Number.isInteger(slot)||!layout[slot]||!canMount(key,slot,weapon))return false
  if(grade!==0&&grade!==1||weapon===null&&grade)return false
  if(weapon!==null&&(typeof weapon!=='string'||!Object.hasOwn(weapons,weapon)))return false
  const cost=grade?quote(save,'arm',weapon):0
  if(cost===null||cost>save.credits)return false
  const row=save.racks[key]??layout.map(item=>item.weapon)
  const grades=save.grades[key]??row.map(gun=>save.fitted[gun]??0)
  if(row[slot]===weapon&&grades[slot]===grade)return false
  save.credits-=cost
  if(grade)save.unlocked[weapon]=1
  row[slot]=weapon
  grades[slot]=grade
  save.racks[key]=row
  save.grades[key]=grades
  return true
}

export function settle(save,battle){
  const index=battle.index
  if(!battle.done||battle.paid||battle.done!=='won'||!systems[index]||index>save.cleared)return 0
  battle.paid=true
  commend(save.crew,battle)
  const reward=rewardFor(save,index)
  save.credits+=reward
  save.wins++
  save.cleared=Math.max(save.cleared,index+1)
  return reward
}
