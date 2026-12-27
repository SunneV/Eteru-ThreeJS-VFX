// Reproduce a playable progression with the real flight and settlement
// clocks. The JSON round trip never reads or writes a browser save.
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
import {beginApproach} from '../../src/starfield/approach.js'
import {battleFor,command,tick} from '../../src/starfield/battle.js'
import {campaign,equip,quote,settle} from '../../src/starfield/campaign.js'
import {systems} from '../../src/starfield/catalog.js'
import {activityXP,contractXP,duty,milestones,stations,training} from '../../src/starfield/crew.js'
import {campaignTours} from '../../src/starfield/patrol.js'
import {calibrationSteps} from '../../src/starfield/shipyard.js'
import {distance,facing} from '../../src/starfield/tactics.js'
import {clockRate,initial} from '../../src/starfield/voyage.js'

const {values}=parseArgs({options:{missions:{type:'string'},details:{type:'boolean'}}})
const total=Number(values.missions??campaignTours*systems.length)
if(!Number.isSafeInteger(total)||total<1||total>4096)throw Error('Use 1–4096 missions')

const orders=[[],[['ship','caldera']],[['core','capacitor']],[['tech','armor']],
  [['core','flux']],[['ship','aerie'],['hangar',2]],[],[['ship','meridian'],['flak',1]]]
const refits=[['hangar',3],['core','stellar'],['hangar',4],['hangar',5],['flak',2],['flak',3],
  ...Array.from({length:3},()=>[['tech','armor'],['tech','field'],['tech','drive']]).flat(),
  ...calibrationSteps.map(()=>['calibration'])]

function fit(save,index,tour){
  if(!tour){
    for(const order of orders[index])assert.ok(equip(save,...order),order.join('/'))
  }else{
    while(refits.length&&save.credits>=quote(save,...refits[0]))assert.ok(equip(save,...refits.shift()))
  }
}

function fly(battle){
  const ship=battle.units[0]
  assert.ok(command(battle,'track'))
  assert.ok(command(battle,'alert','red'))
  if(battle.index>=5||battle.tour)assert.ok(command(battle,'next'))
  let check=0,frames=0
  const stats={breaches:0,damage:0,rocks:0,faults:0}
  while(!battle.done&&frames<30*360){
    if(battle.time>=check){
      const target=battle.units[battle.target],side=facing(ship,target)
      if(!ship.scan&&target.scanned<.96&&distance(ship,target)<=39)command(battle,'scan')
      if(ship.energy>33&&ship.sectors[side]<.63*ship.spec.shield)command(battle,'reinforce',side)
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
  return {...stats,seconds:frames/30}
}

let seconds=0,save=campaign()
function record(battle,stats){
  const {index=-1,tour=0}=battle??{}
  return {system:systems[index]?.name??'Port',ship:save.ship,tour,index,wins:save.wins,
    hours:seconds/3600,credits:save.credits,calibration:save.calibration,
    level:stations.map(key=>duty(save.crew,key).level),xp:{...save.crew},perks:training(save.crew),
    earned:battle?activityXP(battle):{},xpForContract:battle?contractXP(battle):0,...stats}
}

const rows=[record()]
for(let i=0;i<total;i++){
  const {index,tour}=initial(save)
  const before={...save.crew}
  fit(save,index,tour)
  const battle=beginApproach(battleFor(save,index,tour))
  const stats=fly(battle)
  seconds+=stats.seconds
  assert.deepEqual(save.crew,before)
  assert.ok(settle(save,battle)>0)
  assert.equal(settle(save,battle),0)
  const loaded=campaign(JSON.parse(JSON.stringify(save)))
  assert.deepEqual(loaded,save)
  assert.equal(loaded.wins,i+1)
  for(const key of stations){
    const earned=contractXP(battle)+activityXP(battle)[key]
    assert.equal(loaded.crew[key],Math.min(milestones.at(-1),before[key]+earned))
  }
  save=loaded
  rows.push(record(battle,stats))
}
const maximum=Object.fromEntries(stations.map((key,i)=>[key,rows.find(r=>r.level[i]===milestones.length)?.wins??null]))
const summary={contracts:total,hours:seconds/3600,levels:rows.at(-1).level,maximum}
console.log(JSON.stringify(values.details?{...summary,stations,milestones,rows}:summary))
