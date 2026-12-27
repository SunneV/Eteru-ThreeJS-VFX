import {generators,levels,shipFor,systems,weapons,yard,rewardFor} from './catalog.js'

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
  return {ship:ships.includes(data?.ship)?data.ship:initial,ships,cores,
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

export function settle(save,battle){
  const index=battle.index
  if(!battle.done||battle.paid||battle.done!=='won'||!systems[index]||index>save.cleared)return 0
  battle.paid=true
  const reward=rewardFor(save,index)
  save.credits+=reward
  save.wins++
  save.cleared=Math.max(save.cleared,index+1)
  return reward
}
