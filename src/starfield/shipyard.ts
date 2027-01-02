// The active kit stays at the top level so loading a pre-yard career can
// preserve the commander, crew, credits and every previously owned hull.
export const upgrades={drive:[45,85,155],armor:[50,100,175],field:[55,105,185]}
export const supportPrices={hangar:[270,520,810,1190,1550,2340,3640,5580],flak:[190,440,790]}
const basePrices={S:320,M:830,L:1910,XL:4260}
export function socketPrice(ship,seat,bought){
  return Math.round((basePrices[seat.size]+.08*ship.price)*(1+.46*bought)/10)*10
}
// After the first circuit a completed hull can be tuned ten more times.
// Each rank is paid for once, independently on every vessel.
export const calibrationSteps=Array.from({length:10},(_,i)=>2500+1450*i)
export const tunedHull=rank=>1+.01*rank
export const tunedOutput=rank=>1+.015*rank
export const stockTech=()=>({drive:0,armor:0,field:0})
export const factoryBay=ship=>Math.ceil(ship.wings/3)
export const factoryCore=ship=>ship.hp>=500?'flux':ship.hp>=295?'capacitor':'arc'
const baysByRole={bomber:2,frigate:2,destroyer:2,cruiser:3,battleship:5,dreadnought:6}
export function bayLimit(ship){
  if(ship.role==='titan'||ship.role==='carrier')return supportPrices.hangar.length
  return baysByRole[ship.role]??1
}
export function equipment(save,key){
  if(key===save.ship)return save
  return save.berths?.[key]
}
export function refitCost(ship,part,step){
  const base=upgrades[part]?.[step]
  if(base===undefined)return null
  return Math.round(base*Math.max(1,Math.sqrt(ship.hp/110))/5)*5
}
export function overhaul(ship,kit){
  let total=0,steps=0,done=0
  for(const [part,levels] of Object.entries(upgrades)){
    for(let i=0;i<levels.length;i++)total+=refitCost(ship,part,i)
    steps+=levels.length
    done+=kit?.tech?.[part]??0
  }
  return {total,steps,done,complete:steps===done}
}
export const rebate=(save,ship)=>save.ships.includes(ship.key)?0:Math.min(save.fund??0,Math.floor(ship.price/2))

// The strike wing and point defense are independent of the ship's normal
// gun sockets. Only extra installed squadrons draw from the main grid.
export function auxiliaries(ship,kit){
  const native=factoryBay(ship)
  const hangar=kit?.hangar??native,flak=kit?.flak??0
  const supportLoad=Math.max(0,hangar-native)*1.05+flak*.45
  return {hangar,flak,wings:3*hangar,supportLoad}
}
