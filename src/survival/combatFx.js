import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {elements} from '../combat/plan.js'
import {sparks} from '../combat/surfaces.js'
import {createHexShield} from './combatFx/shield.js'
import {createImpacts} from './combatFx/impacts.js'
import {fireWake} from './combatFx/fireWake.js'
import {createOrbs} from './combatFx/orbs.js'

const palette=element=>element.colors.map(value=>new T.Color(value))
const fire=palette(elements.fire),curse=palette(elements.eclipse)

export function createCombatFx(parent){
  const root=new T.Group()
  root.name='Survival combat'
  parent.add(root)
  const embers=sparks(root,512)
  const ward=createHexShield(root)
  const wake=fireWake(root)
  const orbs=createOrbs(root,embers.emit,fire,curse)
  const impacts=createImpacts(root,embers.emit,fire,curse)
  let disposed=false

  function sync(run,elapsed,dt,lod=2){
    if(disposed)return
    embers.clear()
    ward.sync(run,elapsed,dt,lod)
    orbs.sync(run,elapsed,lod)
    if(run.fireOrbs)wake.sync(run.fireOrbs,dt,lod)
    impacts.sync(dt,lod)
    embers.flush()
  }
  function reset(){
    ward.reset()
    orbs.reset()
    wake.reset()
    impacts.reset()
    embers.clear()
    embers.flush()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(root)
  }
  reset()
  return {sync,orbImpact:impacts.orbImpact,block:ward.block,reset,dispose}
}
