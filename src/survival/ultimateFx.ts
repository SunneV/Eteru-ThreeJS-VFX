import {finishers} from '../packs/ultimates/pack.js'
import {createUltimateStage} from '../packs/ultimates/stage.js'
import {createFalcon} from './ultimateFx/falcon.js'
import {falcon} from './ultimateFx/flight.js'
import {gravityHammer} from './ultimateFx/gravity.js'
import {meteorRain} from './ultimateFx/meteors.js'

// The gallery can show an independent falling relic. Live play replaces
// that layer with the actual hero and keeps the shared expanding front.
const spells=[...finishers.filter(s=>s.key!=='angel'),{
  key:'angel',build:()=>()=>{},tones:falcon.colors
},{
  key:'gravity',build:gravityHammer,tones:[0x35115a,0x964cff,0xe29cff,0xfff0ff,0x628aff]
},{
  key:'meteors',build:meteorRain,tones:[0x440811,0xf32e0c,0xff8e21,0xfff6c2,0xff5124]
}]

export function createUltimateFx(parent,light?){
  const field=createUltimateStage(parent,spells)
  const angel=createFalcon(parent,light)
  function sync(cast,lod?,unit?){
    field.sync(cast,lod)
    angel.sync(cast,unit,lod)
  }
  return {sync,camera:angel.camera,reset:()=>sync(null),dispose(){angel.dispose();field.dispose()}}
}
