import {arsenal,armKeys,weapons} from './arsenal.js'
import {canMount,slotsFor} from './catalog.js'
import {fieldFor,fieldTypes} from './fieldTypes.js'
import {powerCheck} from './grid.js'

// A part belongs to one hull, including when it sits in that hull's store.
// Stock is a physical total per model and mark, including mounted copies.
const count=(value,limit)=>Number.isSafeInteger(value)&&value>=0&&value<=limit?value:0
function add(stock,key,grade){
  const pair=stock[key]??=[0,0]
  pair[grade]++
}
function readStock(data,ship,cleared,sockets){
  const stock:Record<string,number>={}
  // Preserve the five-copy allowance of older holds even on small hulls.
  const limit=Math.max(5,ship.slots.length+sockets)
  for(const key of armKeys){
    const row=data?.stock?.[key]
    // Prior releases sold a permanent Mk II licence. Keep a copy even
    // when it was in storage, or mounted on a ship in another berth.
    if(!data?.stock&&Object.hasOwn(weapons,key)&&data?.unlocked?.[key]===1)add(stock,key,1)
    if(!Array.isArray(row))continue
    const pair=arsenal[key].map(gun=>gun.name&&gun.at>cleared?0:count(row[gun.grade],limit))
    if(pair[0]||pair[1])stock[key]=pair
  }
  for(const {weapon} of ship.slots){
    if(weapon&&!stock[weapon]?.[0])add(stock,weapon,0)
  }
  return stock
}

export function cargo(data,ship,cleared,sockets=0){
  const requested=Array.isArray(data?.fields)?data.fields:[]
  const fields=[...new Set(['standard',...requested.filter(key=>fieldTypes.some(part=>part.key===key&&part.at<=cleared))])]
  const fieldType=fields.includes(data?.fieldType)?data.fieldType:'standard'
  return {stock:readStock(data,ship,cleared,sockets),fields,fieldType}
}

export function restoreMounts(save,data,ship,kit){
  const key=ship.key
  const old=key===save.ship?data:data?.berths?.[key]??data
  const legacy=!old?.stock
  const starter=legacy&&key==='shrike'&&(data?.revision!=null||!data?.racks?.shrike&&data?.unlocked)
  let row=data?.racks?.[key],marks=data?.grades?.[key]
  // The old two-weapon starter numbered its wingtips first. Preserve the
  // physical positions when migrating the now bow-first diagram.
  if(starter){
    const original=(index,fallback)=>{
      const part=row?.[index]
      return part===null||typeof part==='string'&&Object.hasOwn(weapons,part)?part:fallback
    }
    row=[original(1,'beam'),original(0,'pulse')]
    marks=[marks?.[1],marks?.[0]]
  }
  if(!Array.isArray(row))return
  const used={}
  save.racks[key]=[]
  save.grades[key]=[]
  for(const {slot,weapon} of slotsFor(key,kit.sockets)){
    const pick=row[slot]
    let gun=canMount(key,slot,pick)?pick:weapon
    let grade=gun?(marks?.[slot]??kit.fitted[gun]??0):0
    if(grade!==1||legacy&&!kit.unlocked[gun])grade=0
    if(gun){
      const inUse=used[gun]?.[grade]??0
      if(inUse>=(kit.stock[gun]?.[grade]??0)){
        if(legacy&&!arsenal[gun][0].name)add(kit.stock,gun,grade)
        else gun=null
      }
      if(gun)add(used,gun,grade)
    }
    save.racks[key].push(gun)
    save.grades[key].push(gun?grade:0)
  }
}

export const clearedContracts=save=>save.cleared+save.patrol

export function fieldQuote(save,key){
  const field=fieldFor(key)
  if(field.key!==key)return null
  if(save.fields.includes(key))return 0
  return field.at<=clearedContracts(save)?field.price:null
}

export function spareCopies(save,model,grade,slot=-1){
  const owned=save.stock[model]?.[grade]??0
  const row=save.racks[save.ship],marks=save.grades[save.ship]
  let inUse=0
  for(const seat of slotsFor(save.ship,save.sockets)){
    const index=seat.slot
    if(index===slot||(row?row[index]:seat.weapon)!==model)continue
    if((marks?.[index]??save.fitted[model]??0)===grade)inUse++
  }
  return Math.max(0,owned-inUse)
}

export function armQuote(save,slot,model,grade=0){
  if(!canMount(save.ship,slot,model)||slot>=slotsFor(save.ship).length+(save.sockets??0))return null
  if(grade!==0&&grade!==1)return null
  if(model===null)return grade?null:0
  if(spareCopies(save,model,grade,slot))return 0
  const gun=arsenal[model][grade]
  return gun.at<=clearedContracts(save)?gun.price:null
}

export function install(save,slot,model,grade=0){
  const price=armQuote(save,slot,model,grade)
  if(price===null||price>save.credits)return false
  const key=save.ship
  const row=save.racks[key]??slotsFor(key,save.sockets).map(item=>item.weapon)
  const grades=save.grades[key]??row.map(gun=>save.fitted[gun]??0)
  if(row[slot]===model&&grades[slot]===grade)return false
  if(!powerCheck(save,'install',model,slot,grade).ok)return false
  if(price){
    save.credits-=price
    add(save.stock,model,grade)
  }
  if(grade&&Object.hasOwn(save.unlocked,model))save.unlocked[model]=1
  row[slot]=model
  grades[slot]=grade
  save.racks[key]=row
  save.grades[key]=grades
  return true
}
