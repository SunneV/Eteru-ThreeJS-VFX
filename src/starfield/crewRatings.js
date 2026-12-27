import {accuracy} from './accuracy.js'
import {outfit,shipFor} from './catalog.js'
import {duty,stations} from './crew.js'
import {moduleTime,repairMeter} from './damage.js'
import {firepower} from './firepower.js'
import {hullRepairRate,limits,presets,repairState} from './power.js'
import {factoryCore,stockTech} from './shipyard.js'
import {combatRate} from './voyage.js'

// Keep the real loadout in all three columns. The stock reference has the
// hull's original reactor, standard shields and no tech or refit bonuses.
function equipment(save,ship){
  const untrained={...save,crew:null}
  const factory={...untrained,tech:stockTech(),calibration:0,fieldType:'standard',
    core:factoryCore(shipFor(ship.key))}
  return [outfit(factory),outfit(untrained),ship]
}

function systems(spec,unit,rate){
  const sample={spec,velocity:0,routing:unit?.routing??presets.yellow,faults:unit?.faults}
  const resting=limits(sample)
  sample.velocity=resting.speed
  return {
    rest:resting.turn*rate,full:limits(sample).turn*rate,
    shield:spec.shield,reflect:spec.training.reflect*100,surge:spec.training.surge*100,
    output:spec.gross*rate,load:spec.idle*rate,support:spec.supportLoad*rate,
    weapons:(spec.idle-spec.supportLoad)*rate,capacity:spec.capacity,
    net:spec.output*rate*(unit?resting.output:1),
    hull:hullRepairRate(spec)*rate,repair:spec.training.repair,spare:repairState(sample).capacity
  }
}

function batteries(specs,unit,rate){
  return specs[2].loadout.map(gun=>{
    const power=specs.map(spec=>firepower(spec,gun,unit,rate))
    const aim=specs.map(spec=>accuracy(spec,gun))
    return {gun,cycle:power.map(p=>p.seconds),accuracy:[aim[0].base,aim[1].total,aim[2].total],
      issue:power[2].issue}
  })
}

function repairs(specs,unit,rate){
  if(!unit?.faults)return []
  return Object.keys(unit.faults).filter(key=>moduleTime(unit,key)>0).map(key=>({
    key,gun:specs[2].loadout.find(g=>g.id===key),
    seconds:specs.map(spec=>repairMeter({...unit,spec},key,rate).seconds)
  }))
}

export function crewRatings(save,ship,unit=null,rate=combatRate){
  const specs=equipment(save,ship)
  const readings=specs.map(spec=>systems(spec,unit,rate))
  const values=Object.fromEntries(Object.keys(readings[0]).map(key=>[key,readings.map(row=>row[key])]))
  const ranks=Object.fromEntries(stations.map(key=>[key,duty(save.crew,key)]))
  return {ranks,values,batteries:batteries(specs,unit,rate),repairs:repairs(specs,unit,rate)}
}
