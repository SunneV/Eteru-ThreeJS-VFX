import {mulberry32} from '../core/rng.js'
import {rewardFor,systems,weapons} from './catalog.js'

const span=systems.length
export const campaignTours=64
export const clearedIn=(save,tour)=>tour?Math.min(span,Math.max(0,save.patrol-(tour-1)*span)):save.cleared
export const currentTour=save=>save.cleared<span?0:1+Math.floor(save.patrol/span)
export function available(save,index,tour){
  return Number.isSafeInteger(tour)&&tour>=0&&tour<=currentTour(save)&&
    Number.isInteger(index)&&index>=0&&index<span&&index<=clearedIn(save,tour)
}

export function payout(save,index,tour){
  if(!tour)return rewardFor(save,index)
  const base=1050+110*index+Math.min(tour,campaignTours)*22
  return Math.round(base*(index<clearedIn(save,tour)?.62:1))
}

// Each commission uses stored routes rather than the win counter, so
// replays change the scenery, not the opposition advertised on the map.
// Upgrade the payload without moving a barrel, losing its original arc or
// taking a random draw from the layout of the following ships.
function battery(gun,grade,pressure){
  const ammo=weapons[gun.key][grade]
  return {...gun,grade,fx:ammo.fx,min:ammo.min,range:ammo.range,delay:ammo.delay,
    price:ammo.price,energy:ammo.energy,speed:ammo.speed,
    shield:ammo.shield*(1+2.36*pressure),hull:ammo.hull*(1+1.36*pressure)}
}

const capital=systems.slice(5).map(s=>s.foes[0])
const escorts=systems.flatMap(s=>s.foes).filter(foe=>!capital.includes(foe))
export function posting(index,tour=0){
  const world:typeof systems[number] & {variant?:number}=systems[index]
  if(!tour)return world
  const next=mulberry32((Math.imul(tour,19391)+index*1093)^0x4c0c14ed)
  const variant=(tour*3+index)%5
  const guard=capital[(index+tour)%capital.length]
  const pool=escorts.slice()
  const pick=()=>pool.splice(Math.floor(next()*pool.length),1)[0]
  const group=[guard,pick()]
  if(variant===2||index>4||tour>4)group.push(pick())
  const difficulty=Math.min(1,Math.sqrt(tour/(campaignTours-1)))
  const scale=1+.09*index+difficulty*.87
  const firepower=difficulty*(.58+.42*index/7)
  const roll=mulberry32(Math.imul(tour,97831)+index*433)
  const foes=group.map((foe,i)=>{
    const armor=scale*(i?.84+next()*.33:.95+next()*.15)
    const loadout=foe.loadout.map(gun=>battery(gun,Number(roll()<.18+.8*firepower),firepower))
    // The training target at Ilyra carries lighter armor than a patrol escort.
    const hull=foe.patrolHp??foe.hp
    return {...foe,loadout,hp:Math.round(hull*armor*(variant===1?1.18:1)),
      shield:Math.round(foe.shield*Math.sqrt(scale)*(variant===0?1.22:1)),
      speed:foe.speed*(variant===3?1.16:1),turn:foe.turn*(variant===3?1.14:1),
      wings:variant===2&&!i?Math.max(6,foe.wings):foe.wings,
      flak:variant===4?Math.min(3,foe.flak+1):foe.flak,
      cycle:foe.cycle/(1+.42*difficulty),output:foe.output*(1+.9*difficulty),
      capacity:Math.round(foe.capacity*(1+.7*difficulty)),pincer:i===0?0:i===1?1:-1}
  })
  return {...world,threat:8+tour,variant,foes}
}
