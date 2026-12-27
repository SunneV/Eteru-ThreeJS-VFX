// Twelve reactor feeds. A detent moved to one bus always comes from
// another one. Reserve applies only to automatic weapons and repairs.
export const presets={green:[8,2,2],yellow:[3,6,3],red:[2,2,8]}
export const buses=['drive','field','weapons']
export const feeds=12
export const initialPower=alert=>[...presets[alert]]

// Preserve the charge fraction of in-flight reloads when priorities change.
function updateCycle(unit,previous){
  const scale=limits(unit).cycle/previous
  for(const key of unit.spec.arms)unit.wait[key]*=scale
}

export function distribution(unit,index,value){
  if(!Number.isInteger(index)||!buses[index]||!Number.isInteger(value)||value<1||value>8)return false
  const previous=limits(unit).cycle
  const p=unit.routing
  const a=(index+1)%3,b=(index+2)%3
  const delta=value-p[index],step=Math.sign(delta)
  for(let i=0;i<Math.abs(delta);i++){
    const other=step*(p[a]-p[b])>0?a:b
    p[other]-=step
    p[index]+=step
  }
  updateCycle(unit,previous)
  unit.alert=Object.keys(presets).find(k=>p.every((v,i)=>v===presets[k][i]))??'custom'
  return true
}

export function selectMode(unit,alert){
  if(!Object.hasOwn(presets,alert))return false
  const previous=limits(unit).cycle
  unit.alert=alert
  unit.routing=initialPower(alert)
  updateCycle(unit,previous)
  return true
}

export function limits(unit){
  const [drive,shield,weapons]=unit.routing
  const driveRatio=(drive-3)*.07
  const speed=unit.spec.speed*(1+driveRatio)
  const turn=unit.spec.turn*(1+driveRatio*.78)*(1-.32*Math.min(1,unit.velocity/speed))
  return {speed,turn,restore:.12+.251*shield,cycle:1.28-.064*weapons,output:.92+.027*weapons}
}

export function repairState(unit){
  const stock=Math.round(unit.spec.hp*.33)
  return {stock,capacity:stock,threshold:50,manual:false,live:false,delay:0}
}

export function canRepair(unit){
  return unit.hp>0&&unit.hp<unit.spec.hp&&unit.repair.stock>0
}

export function repairHull(unit,dt){
  const team=unit.repair
  if(!team)return
  team.live=false
  team.delay=Math.max(0,team.delay-dt)
  if(!canRepair(unit)){team.manual=false;return}
  const ceiling=unit.spec.hp*(team.manual?1:team.threshold/100)
  if(team.delay>0||unit.hp>=ceiling)return
  const watts=team.manual?unit.energy:unit.energy-unit.reserve*unit.spec.capacity/100
  if(watts<=0)return
  const rate=unit.spec.hp*.021
  const hp=Math.min(ceiling-unit.hp,rate*dt,team.stock,watts*rate/6)
  team.live=hp>0
  unit.energy=Math.max(0,unit.energy-hp*6/rate)
  unit.hp+=hp
  team.stock-=hp
  if(!canRepair(unit))team.manual=false
}
