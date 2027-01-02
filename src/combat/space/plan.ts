import {smooth} from '../math.js'
import {fieldExtent,patternOf} from '../../packs/space/timing.js'
import {breachDelay} from '../../packs/space/catalog.js'
import {classes,lineup} from './classes.js'
import {enduranceOf,focusOf,gunsOf,poseOf} from './stance.js'
import {aftermath,collapse} from './finale.js'
import {spaceConfig,spaceRange,weaponOf} from './command.js'
export * from './command.js'

export const hullHP=150
const packetDamage=id=>Math.round(54+16*weaponOf(id).flight)
export const spaceDamage=c=>packetDamage(c.weaponId)
const share=(total,i,count)=>Math.floor(total*(i+1)/count)-Math.floor(total*i/count)

function ships(c){
  const attackers=lineup(c,true),defenders=lineup(c,false)
  const broadside=poseOf(c)==='broadside'
  const pitch=side=>Math.max(...side.map(k=>{
    const [x,,z]=classes[k].radii
    return broadside?Math.max(x,z):x
  }))
  // A line or evasive wing needs room to roll aside under incoming fire.
  const clearance=poseOf(c)==='line'||poseOf(c)==='evasion'?3.36:2.03
  const separation=Math.max(c.distance,pitch(attackers)+pitch(defenders)+4.8)
  const units=[]
  function add(line,left){
    const row=[]
    let positive=0,negative=0
    for(const [index,key] of line.entries()){
      const spec=classes[key],r=spec.radii
      const w=broadside?Math.max(r[0],r[2]):r[2]
      const sign=index%2?1:-1
      const lane=index?sign*((sign>0?positive:negative)+w+clearance):0
      if(index===0||sign>0)positive=lane+w
      if(index===0||sign<0)negative=-lane+w
      const x=(left?-1:1)*(separation*.5+Math.min(3,index*.68))
      const home=[x,2-lane*.3,lane]
      const capacity=Math.max(hullHP,Math.round(spec.mass*120))*enduranceOf(c,left)
      const weaponId=index?(left?c.leftArms:c.rightArms)[index-1]:left?c.weaponId:c.counterWeaponId
      const unit={id:units.length,i:units.length,left,index,key,home,defense:'ward',destroyed:Infinity,core:Infinity,
        capacity,weaponId,fieldId:left?c.counterFieldId:c.fieldId,incoming:[],outgoing:[],damage:[]}
      row.push(unit)
      units.push(unit)
    }
    return row
  }
  const right=add(defenders,false),left=add(attackers,true)
  return {units,left,right,separation}
}

// Leave enough flight time to swing behind the target before the next run.
// Timings are expressed in mission seconds. Tempo scales movement and fire together.
const maneuver={
  belt:{period:2.87,minimum:9.85},raid:{period:3.47,minimum:11.2},
  pincer:{period:4.85,minimum:10.85},orbit:{period:4.61,minimum:10.6},
  eclipse:{period:3.24,minimum:11.87}
}
function exchanges(c,fleet,entry,rate){
  const count=Math.max(c.attackers,c.defenders)*gunsOf(c)
  const schedule=[]
  const period=maneuver[poseOf(c)]?.period
  const cadence=poseOf(c)==='eclipse'?.32:poseOf(c)==='broadside'?.19:poseOf(c)==='wing'?.157:.129
  function side(round,senders,receivers){
    for(let i=0;i<count;i++){
      const origin=senders[i%senders.length]
      const weapon=weaponOf(origin.weaponId)
      const flight=weapon.flight*Math.sqrt(fleet.separation/spaceRange.default)/rate
      const order=i<senders.length?i:senders.length-1+(i-senders.length+1)*1.32
      const reply=poseOf(c)==='eclipse'&&origin.left===Boolean(round%2)?.79:0
      const launch=entry+(1.16+reply+order*cadence+round*(period??1.46+cadence*(count-1)))/rate
      schedule.push({origin,receivers,aim:(i+round)%focusOf(c,receivers.length,round),round,gun:i,launch,weapon,flight})
    }
  }
  for(let round=0;round<c.salvos;round++){
    side(round,fleet.left,fleet.right)
    if(c.returnFire)side(round,fleet.right,fleet.left)
  }
  return schedule.sort((a,b)=>a.launch-b.launch)
}

// At a planned release, ignore damage from rounds that are still in flight.
// A launcher already committed to a salvo finishes it before breaking apart.
function disabled(unit,t){
  let hp=unit.capacity
  for(const event of unit.damage)if(event.contact<=t)hp-=event.damage
  return hp<=0
}

function engage(plan,order){
  const {origin,launch,weapon,round,gun,flight,receivers,aim}=order
  if(disabled(origin,launch))return
  const target=receivers.slice(aim).concat(receivers.slice(0,aim)).find(actor=>!disabled(actor,launch))
  if(!target)return
  const {config:c,rate,batteries,shots,strikes,events}=plan
  const [count,delay]=patternOf(weapon.variant)
  const breach=c.response==='break',damage=packetDamage(weapon.id),residual=breach?Math.round(damage*.7):0
  const salvo={id:batteries.length,origin:origin.id,target:target.id,weaponId:weapon.id,round,gun,
    launch,flight,contact:launch+flight,shots:[],strikes:[],spread:c.spread}
  for(let i=0;i<count;i++){
    const when=salvo.contact+i*delay/rate,absorbed=share(damage-residual,i,count)
    const common={index:i,beat:round,source:origin.id,target:target.id,battery:salvo.id,hold:0}
    const shot={...common,id:events.length,launch:launch+i*delay/rate,flight,contact:when,defense:'ward',damage:0,
      absorbed,rawDamage:absorbed,groupWard:{primary:true,breaks:breach,damage:0}}
    salvo.shots.push(shot)
    shots.push(shot)
    events.push(shot)
    if(!breach)continue
    const through=share(residual,i,count)
    const strike={...common,id:events.length,launch:when,flight:breachDelay/rate,contact:when+breachDelay/rate,
      defense:'hit',damage:through,rawDamage:through,absorbed:0}
    salvo.strikes.push(strike)
    strikes.push(strike)
    target.damage.push(strike)
    events.push(strike)
  }
  batteries.push(salvo)
  origin.outgoing.push(salvo)
  target.incoming.push(salvo)
}

const byContact=(a,b)=>a.contact-b.contact
function resolveUnit(unit,entry,rate,veil){
  unit.incoming.sort(byContact)
  unit.damage.sort(byContact)
  unit.shots=unit.incoming.flatMap(b=>b.shots).sort(byContact)
  unit.salvos=unit.outgoing.flatMap(b=>b.shots)
  unit.arrival=entry?(.49+.068*unit.index+(unit.left?.081:0))/rate:0
  let hp=unit.capacity
  for(const strike of unit.damage){
    hp-=strike.damage
    if(hp>0)continue
    unit.lethal=strike
    unit.destroyed=Math.max(strike.contact,...unit.salvos.map(shot=>shot.launch))
    // The hull burns from the wound to the stern before the reactor goes.
    unit.core=unit.destroyed+collapse(unit.key)/rate
    break
  }
  // A veiled field flares under the first salvos and fails half way, a
  // field that is always in view fails at the first.
  unit.fall=veil?Math.floor(unit.incoming.filter(b=>b.contact<unit.destroyed).length/2):0
  let loss=0
  for(const shot of unit.shots){
    loss+=shot.absorbed
    shot.groupWard.damage=shot.groupWard.breaks?1:Math.min(loss/unit.capacity,1)
  }
}

export function spaceCharge(plan,t){
  const {config:c,rate}=plan
  let sum=0
  for(const actor of plan.enemies){
    if(t>=actor.destroyed)continue
    let amount=actor.capacity
    for(const shot of actor.shots){
      if(shot.contact>t)break
      amount=Math.max(0,amount-shot.absorbed)
      if(c.response==='break'&&shot.contact>=actor.incoming[actor.fall].contact)amount=0
    }
    const last=actor.shots.at(-1)?.contact??plan.duration
    const age=(t-last)*rate
    if(c.response==='raise')amount*=fieldExtent((t-plan.entry)*rate,age,true)
    if(c.response==='impact')amount+=(actor.capacity-amount)*smooth((age-.42)/1.3)
    sum+=amount
  }
  return Math.round(sum)
}

export function spacePlan(input){
  const c=spaceConfig(input),fleet=ships(c),rate=c.tempo*.01
  const entry=c.entry==='none'?0:1.28/rate
  const formation={config:{...c,durability:'hp'} as typeof c & import('../options.js').CombatConfig,rate,entry,...fleet,
    start:fleet.left[0].home,enemies:c.returnFire?fleet.units:fleet.right,
    beats:[],events:[],shots:[],strikes:[],batteries:[]}
  const plan:typeof formation & {
    duration?:number
    groupWard?:{caster:number,start:number,breach:number,hp:number}
  }=formation
  for(const order of exchanges(c,fleet,entry,rate))engage(plan,order)
  plan.shots.sort(byContact)
  plan.strikes.sort(byContact)
  const {enemies,shots,beats}=plan
  for(const unit of fleet.units)resolveUnit(unit,entry,rate,c.veil)
  const breach=c.response==='break'?Math.max(...enemies.map(u=>u.incoming[u.fall]?.contact??Infinity)):Infinity
  plan.groupWard={caster:0,start:0,breach,hp:enemies.reduce((sum,e)=>sum+e.capacity,0)}
  const minimum=maneuver[poseOf(c)]?.minimum??0
  const finales=fleet.units.filter(u=>u.core<Infinity).map(u=>u.core+aftermath(u.key)/rate)
  // A formation has nothing left to show once the last volley has faded.
  const linger=poseOf(c)==='line'?1.7:2.35
  plan.duration=Math.max(shots.at(-1).contact+linger/rate,entry+minimum/rate,...finales)
  for(const salvo of plan.batteries){
    if(beats[salvo.round])continue
    beats.push({i:salvo.round,start:salvo.launch-1.16/rate,ready:salvo.launch-.74/rate,release:salvo.launch,
      end:plan.duration,main:salvo.target})
  }
  return plan
}
