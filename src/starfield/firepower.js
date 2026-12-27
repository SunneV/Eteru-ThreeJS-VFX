import {moduleTime} from './damage.js'
import {presets,weaponCycle} from './power.js'
import {lockSeconds} from './targeting.js'
import {combatRate} from './voyage.js'

// Keep only the last set of scalar inputs per gun. A catalogue preview
// must not keep an old campaign alive after the player changes ships.
const ratings=new WeakMap()

const pair=(gun,frequency)=>Object.freeze({
  shield:gun.shield*frequency,hull:gun.hull*frequency
})

// One capacitor discharge per complete trigger. The quoted damage already
// includes every round and only one of the eligible barrels fires. Assume
// continuous aim, sufficient charge and a neutral target, with no reflection,
// scan bonus, cover, misses or competition from another battery.
export function firepower(ship,gun,unit=null,rate=combatRate){
  if(!gun||unit?.id&&!(unit.scanned>0))return null
  const feeds=unit?.routing?.[2]??presets.yellow[2]
  const skill=ship.training?.gunnery??1
  const power=unit?.batteryPower??1
  const lock=lockSeconds(unit,gun)
  const issue=gun.energy>ship.capacity?'weakCore':
    unit&&moduleTime(unit,gun.id??gun.key)>0?'fault':''
  const cached=ratings.get(gun)
  if(cached&&cached.rate===rate&&cached.feeds===feeds&&cached.cycle===ship.cycle&&
    cached.skill===skill&&cached.power===power&&cached.lock===lock&&cached.issue===issue&&
    cached.shield===gun.shield&&cached.hull===gun.hull&&cached.delay===gun.delay)return cached.value

  // The ship's cycle already includes gunnery training. Undo that one
  // factor to show the generator contribution before applying the crew.
  // A hostile lock follows reload and is unaffected by any reload bonus.
  const reload=gun.delay*ship.cycle
  const interval=reload*weaponCycle(feeds)+lock
  const output=rate*power
  const raw=output/(gun.delay+lock)
  const core=output/(reload*skill+lock)
  const trained=output/(reload+lock)
  const routed=output/interval
  const nominal=pair(gun,routed)
  const value=Object.freeze({
    shield:issue?0:nominal.shield,hull:issue?0:nominal.hull,seconds:interval/rate,issue,nominal,
    base:pair(gun,raw),generator:pair(gun,core-raw),crew:pair(gun,trained-core),
    routing:pair(gun,routed-trained),capacity:pair(gun,issue==='weakCore'?-routed:0),
    fault:pair(gun,issue==='fault'?-routed:0)
  })
  ratings.set(gun,{rate,feeds,cycle:ship.cycle,skill,power,lock,issue,
    shield:gun.shield,hull:gun.hull,delay:gun.delay,value})
  return value
}
