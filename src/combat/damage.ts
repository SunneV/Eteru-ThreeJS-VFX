import {spaceCharge,spaceDamage} from './space/plan.js'

// Damage per contact, including a complete beam hold. A volley pays per shot.
// Visual size, knockback force and palette never change the damage budget.
const damage={
  special:{angelic:68,phoenix:88},
  slash:{chain:19,rise:26,plunge:35,drive:22},
  wave:{direct:24,sway:21,spiral:29,furrows:14},
  beam:{channel:36,pulse:42,vortex:54,sweep:24,pillar:62},
  meteor:{fall:70,comet:84,cataclysm:100},
  lightning:{arc:32,chain:28,thunder:43,cloud:38,urchin:34,tempest:46},
  orb:{direct:22,lob:29,spiral:33,detonate:51,supernova:78,orchard:37},
  volley:{crown:8,fan:7,rain:9},
  bow:{direct:15,lob:19,spiral:22},
  crossbow:{direct:18,pierce:32,burst:9}
}
const scales={quick:.75,normal:1,heavy:1.5,ultimate:2.4}
export const initialHP=150

export function attackDamage(c,e:{rawDamage?:number,variant?:string,index?:number,secondary?:boolean,flight?:number,blastRadius?:number}={}){
  if(c.type==='space')return e.rawDamage??spaceDamage(c)
  const variants=damage[c.type]
  const variant=e.variant??c.variant
  const base=variants[variant]??Object.values(variants)[0]
  let scale=scales[c.power]??1
  if(c.type==='lightning'&&variant==='chain')scale*=.84**(e.index??0)
  // Secondary events store the travel time of the 12 m/s ground shockwave.
  if(e.secondary){
    const distance=(e.flight??0)*12
    const fraction=Math.min(1,distance/Math.max(.001,e.blastRadius??1))
    scale*=.85*(1-.64*fraction)
  }
  return Math.max(1,Math.round(base*scale))
}

// Run once after both shield passes. Preserve event identity and launch order
// because cast and flight geometry refer to the original event objects.
export function calculateDamage(plan){
  // The fleet plan apportions damage between field and hull contacts.
  if(plan.config.type==='space')return plan
  for(const e of plan.events){
    const blocked=e.groupWard||e.barrier||e.defense==='guard'||e.defense==='ward'
    e.rawDamage=attackDamage(plan.config,e)
    e.absorbed=blocked?e.rawDamage:0
    e.damage=blocked||e.defense==='evade'?0:e.rawDamage
  }
  return plan
}

const flashAt=age=>Math.max(0,1-age/.42)**2
function wardState(plan,t){
  const field=plan.groupWard
  if(!field||t<(field.start??0))return null
  const hp=plan.config.durability==='hp'
  const max=hp?field.hp??plan.config.wardHp??240:field.fortitude??plan.config.fortitude??12
  const broken=t>=field.breach
  return {remaining:broken?0:max,max,broken,unit:hp?'HP':'hits',owner:field.caster,
    flash:broken?flashAt(t-field.breach):0}
}

// Reconstruct state from absolute time. A late release may land before an
// earlier one, so never stop at the first event beyond the playhead.
export function damageAt(plan,t){
  const enemies=plan.enemies.map(unit=>({total:0,hp:unit.capacity??initialHP,flash:0,lastHit:0,blocked:false}))
  const ward=wardState(plan,t)
  const latest=[]
  for(const e of plan.events){
    if(e.contact>t)continue
    const flash=flashAt(t-e.contact)
    const impact=e.groupWard
    if(ward&&impact&&impact.primary!==false){
      const lost=Math.round(ward.max*impact.damage)
      ward.remaining=Math.max(0,Math.min(ward.remaining,ward.max-lost))
      ward.flash=Math.max(ward.flash,flash)
    }
    if(!e.damage&&!e.absorbed)continue
    const actor=enemies[e.target]
    actor.total+=e.damage
    actor.hp=Math.max(0,(plan.enemies[e.target].capacity??initialHP)-actor.total)
    const previous=latest[e.target]
    if(previous&&(previous.contact>e.contact||previous.contact===e.contact&&previous.id>e.id))continue
    latest[e.target]=e
    actor.lastHit=e.damage
    actor.blocked=e.absorbed>0
    actor.flash=flash
  }
  if(ward&&plan.config.type==='space'){
    ward.remaining=spaceCharge(plan,t)
    if(ward.broken)for(const actor of enemies)actor.blocked=false
  }
  return {enemies,ward}
}
