// Reproduce a playable progression with the real flight and settlement
// clocks. The JSON round trip never reads or writes a browser save.
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
import {beginApproach} from '../../src/starfield/approach.js'
import {battleFor,command,tick} from '../../src/starfield/battle.js'
import {armQuote,campaign,equip,install,quote,settle} from '../../src/starfield/campaign.js'
import {systems} from '../../src/starfield/catalog.js'
import {activityXP,contractXP,duty,milestones,stations,training} from '../../src/starfield/crew.js'
import {campaignTours} from '../../src/starfield/patrol.js'
import {calibrationSteps} from '../../src/starfield/shipyard.js'
import {distance,facing} from '../../src/starfield/tactics.js'
import {jumpDuration} from '../../src/starfield/transit.js'
import {clockRate,initial} from '../../src/starfield/voyage.js'

const {values}=parseArgs({options:{missions:{type:'string'},details:{type:'boolean'},salvo:{type:'boolean'}}})
const total=Number(values.missions??campaignTours*systems.length)
if(!Number.isSafeInteger(total)||total<1||total>4096)throw Error('Use 1–4096 missions')

// Factory guns on a battleship, or a carrier with purchased batteries.
// Both spend the actual refit credit on the next hull before saving for XL.
const refit=Array.from({length:3},()=>[['tech','armor'],['tech','field'],['tech','drive']]).flat()
const middleFleet=values.salvo?[
  ['ship','aerie'],['hangar',2],['gun',0,'sirocco'],['flak',1],['core','flux'],['hangar',3],
  ...refit,['flak',2],['core','stellar'],['gun',1,'gannet'],['gun',1,'pilum']
]:[['ship','rampart'],['flak',1],['core','flux'],['hangar',1],...refit]
const orders=[
  ['ship','caldera'],['core','capacitor'],['tech','armor'],['core','flux'],...refit.slice(1),...middleFleet,
  ['ship','meridian'],['hangar',3],['flak',1],['core','stellar'],['hangar',4],['hangar',5],['flak',2],['flak',3],
  ...refit,...(values.salvo?[['gun',0,'longbow'],['gun',1,'narwhal']]:[]),
  ...calibrationSteps.map(()=>['calibration'])
]

function fit(save){
  const purchases=[]
  while(orders.length){
    const [part,...args]=orders[0],gun=part==='gun'
    const cost=gun?armQuote(save,...args as [string,string,number?]):quote(save,part,...args)
    if(cost===null||save.credits<cost)break
    const {credits,fund}=save
    assert.ok(gun?install(save,...args as [string,string,number?]):equip(save,part,...args),orders[0].join('/'))
    assert.equal(save.credits,credits-cost)
    purchases.push({order:orders.shift(),cost,rebate:Math.max(0,fund-save.fund)})
  }
  return purchases
}

function fly(battle){
  const ship=battle.units[0]
  assert.ok(command(battle,'track'))
  assert.ok(command(battle,'alert','red'))
  if(battle.index>=5||battle.tour)assert.ok(command(battle,'next'))
  let check=0,frames=0,nextVolley=0
  const stats={breaches:0,damage:0,rocks:0,faults:0,volleys:0}
  while(!battle.done&&frames<30*360){
    if(battle.time>=check){
      const target=battle.units[battle.target],side=facing(ship,target)
      if(!ship.scan&&target.scanned<.96&&distance(ship,target)<=39)command(battle,'scan')
      if(ship.energy>33&&ship.sectors[side]<.63*ship.spec.shield)command(battle,'reinforce',side)
      if(values.salvo&&battle.time>nextVolley&&!battle.volley&&distance(ship,target)<=36&&command(battle,'volley')){
        stats.volleys++
        nextVolley=battle.time+10
      }
      check=battle.time+.2
    }
    const dt=clockRate({battle})/30,steps=Math.ceil(dt*60)
    for(let i=0;i<steps;i++)tick(battle,dt/steps)
    for(const event of battle.events){
      if(event.type==='rockHit')stats.rocks++
      if(event.type!=='hit'||event.target)continue
      stats.breaches+=Number(!!event.broken)
      stats.faults+=Number(!!event.fault)
      stats.damage+=event.damage
    }
    battle.events.length=0
    frames++
  }
  assert.equal(battle.done,'won','Patrol '+(battle.tour+1)+' at '+systems[battle.index].name)
  assert.ok(Number.isFinite(battle.finishAt))
  return {...stats,seconds:frames/30,outro:battle.finishAt-battle.time}
}

let seconds=0,save=campaign()
function record(battle?,stats?){
  const {index=-1,tour=0}=battle??{}
  return {system:systems[index]?.name??'Port',ship:save.ship,tour,index,wins:save.wins,
    hours:seconds/3600,credits:save.credits,fund:save.fund,calibration:save.calibration,
    level:stations.map(key=>duty(save.crew,key).level),xp:{...save.crew},perks:training(save.crew),
    earned:battle?activityXP(battle):{},xpForContract:battle?contractXP(battle):0,...stats}
}

const rows=[record()]
for(let i=0;i<total;i++){
  const {index,tour}=initial(save)
  const before={...save.crew}
  const purchases=fit(save)
  const battle=beginApproach(battleFor(save,index,tour))
  const stats=fly(battle)
  seconds+=stats.seconds
  assert.deepEqual(save.crew,before)
  const reward=settle(save,battle)
  assert.ok(reward>0)
  assert.equal(settle(save,battle),0)
  const loaded=campaign(JSON.parse(JSON.stringify(save)))
  assert.deepEqual(loaded,save)
  assert.equal(loaded.wins,i+1)
  for(const key of stations){
    const earned=contractXP(battle)+activityXP(battle)[key]
    assert.equal(loaded.crew[key],Math.min(milestones.at(-1),before[key]+earned))
  }
  save=loaded
  rows.push(record(battle,{...stats,reward,purchases}))
}
const maximum=Object.fromEntries(stations.map((key,i)=>[key,rows.find(r=>r.level[i]===milestones.length)?.wins??null]))
const firstFlight=Object.fromEntries(save.ships.map(key=>[key,rows.find(r=>r.wins&&r.ship===key)?.wins]))
const purchases=rows.flatMap(row=>row.purchases??[])
const spent=purchases.reduce((sum,p)=>sum+p.cost,0)
const rebate=purchases.reduce((sum,p)=>sum+p.rebate,0)
const rewards=rows.reduce((sum,row)=>sum+(row.reward??0),0)
assert.equal(save.credits,rows[0].credits+rewards-spent)
if(total>=campaignTours*systems.length)assert.deepEqual(orders,[])
// Every launch has a jump and a final explosion. Continuing from the map
// can skip undocking, so do not bill departures or time in the menus.
const travel=rows.slice(1).reduce((sum,row)=>sum+jumpDuration+row.outro,0)
const summary={contracts:total,hours:seconds/3600,hoursToDebrief:(seconds+travel)/3600,
  levels:rows.at(-1).level,maximum,
  route:values.salvo?'salvo':'factory',firstFlight,rewards,spent,rebate,credits:save.credits,fund:save.fund}
console.log(JSON.stringify(values.details?{...summary,stations,milestones,rows}:summary))
