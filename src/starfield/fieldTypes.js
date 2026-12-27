// All six sectors keep the same capacity. Direction and ammunition change
// the pressure on a live sector, never the damage to an exposed hull.
export const fieldTypes=[
  {key:'standard',at:0,price:0,fx:null},
  {key:'prow',at:1,price:160,fx:5018,arcs:[.55,.8,1.35,1.35,1.35,.8]},
  {key:'redoubt',at:3,price:360,fx:5021,capacity:1.12,restore:.68,kinetic:.64,ion:1.35},
  {key:'polar',at:5,price:560,fx:5022,ion:.46,beam:1.4,recover:.25},
  {key:'aurora',at:8,price:820,fx:5027,beam:.6,pulse:.6,kinetic:1.28},
  {key:'net',at:14,price:1150,fx:5023,capacity:.9,share:.2,floor:.15},
  {key:'tide',at:24,price:1580,fx:5059,capacity:.76,restore:1.75,delay:.5,cost:1.35},
  {key:'crown',at:40,price:2200,fx:5028,capacity:.84,interval:4,energy:10},
  {key:'horizon',at:64,price:4900,fx:5026,capacity:.86,restore:.8,divert:.4,efficiency:.5},
  {key:'sail',at:80,price:6500,fx:5020,stopped:1.2,cruise:.65},
  {key:'cryo',at:104,price:9600,fx:5025,full:.4,partial:1.15},
  {key:'scarab',at:128,price:13700,fx:5060,torpedo:.28,rail:1.32,restore:.84},
  {key:'tempest',at:160,price:19100,fx:5061,relay:.25,ceiling:1.15,restore:.7},
  {key:'garden',at:200,price:26800,fx:5063,capacity:.88,growth:.35},
  {key:'script',at:256,price:38000,fx:5064,repeat:.5,first:1.15}
].map(field=>({capacity:1,restore:1,delay:1,cost:1,...field}))

const types=new Map(fieldTypes.map(field=>[field.key,field]))
export const fieldFor=key=>types.get(key)??fieldTypes[0]

export function applyField(model,key){
  const field=fieldFor(key)
  return {...model,fieldType:field.key,fieldId:field.fx??model.fieldId,
    shield:field.capacity===1?model.shield:Math.round(model.shield*field.capacity)}
}

export function fieldPressure(field,gun,side,unit){
  if(field.arcs)return field.arcs[side]
  if(field.stopped){
    const speed=Math.min(1,Math.max(0,unit.velocity/unit.spec.speed))
    return field.stopped+(field.cruise-field.stopped)*speed
  }
  if(field.full)return unit.sectors[side]>=unit.spec.shield?field.full:field.partial
  const family=gun.family??gun.key
  if(field.repeat)return unit.signatures?.[side]===family?field.repeat:field.first
  switch(family){
    case 'rail':return field.rail??field.kinetic??1
    case 'torpedo':return field.torpedo??field.kinetic??1
    case 'broadside':return field.kinetic??1
    case 'beam':return field.beam??1
    case 'pulse':return field.pulse??1
    case 'ion':return field.ion??1
    default:return 1
  }
}

function borrow(unit,side,field,strength,delay){
  const free=unit.sectors[side]-unit.spec.shield*field.floor
  if(free<=0||strength<=0)return 0
  const share=Math.min(free,strength*field.share)
  unit.sectors[side]-=share
  unit.flash[side]=Math.max(unit.flash[side],.6)
  unit.cool[side]=Math.max(unit.cool[side],delay)
  return share
}

function relay(unit,side,field,absorbed){
  const room=unit.spec.shield*field.ceiling-unit.sectors[side]
  if(room<=0||unit.sectors[side]<=0||absorbed<=0)return
  unit.sectors[side]+=Math.min(room,absorbed*field.relay)
  unit.flash[side]=Math.max(unit.flash[side],.5)
}

const spare=unit=>Math.max(0,unit.energy-unit.spec.capacity*unit.reserve/100)

// Count secondary absorption exactly once. Overkill still passes to the
// hull in proportion to the pressure left after all contributors run dry.
export function absorbField(unit,side,gun,field,strength,delay){
  let support=0
  if(field.share){
    support=borrow(unit,(side+5)%6,field,strength,delay)+borrow(unit,(side+1)%6,field,strength,delay)
  }else if(field.divert){
    const watts=Math.min(spare(unit),strength*field.divert/field.efficiency)
    unit.energy-=watts
    support=watts*field.efficiency
  }
  const remaining=strength-support
  const absorbed=Math.min(remaining,unit.sectors[side])
  unit.sectors[side]-=absorbed
  if(field.recover&&(gun.family??gun.key)==='ion'){
    unit.energy=Math.min(unit.spec.capacity,unit.energy+absorbed*field.recover)
  }else if(field.relay){
    relay(unit,(side+5)%6,field,absorbed)
    relay(unit,(side+1)%6,field,absorbed)
  }else if(field.repeat&&absorbed>0){
    unit.signatures??=Array(6).fill(null)
    unit.signatures[side]=gun.family??gun.key
  }
  return absorbed===remaining?strength:absorbed+support
}

// Regrowth follows the breach. It cannot retroactively stop hull damage,
// resurrect a ship or recharge a previously spent sector in the same battle.
export function regrow(unit,side,field){
  const bit=1<<side
  if(!field.growth||unit.hp<=0||(unit.regrown&bit))return false
  unit.regrown=(unit.regrown??0)|bit
  unit.sectors[side]=unit.spec.shield*field.growth
  return true
}

// Count direct impacts across the entire ring. An empty sector cannot
// advance the crown, and a ricochet must never start another reflection.
export function deflects(unit,event){
  const field=fieldFor(unit.spec.fieldType)
  if(!field.interval||!unit.shields||event.ricochet)return false
  unit.crownHits=((unit.crownHits??0)+1)%field.interval
  if(unit.crownHits||spare(unit)<field.energy)return false
  unit.energy-=field.energy
  return true
}
