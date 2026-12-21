import * as T from 'three'
import {sparks} from '../combat/surfaces.js'
import {disposeTree} from '../core/dispose.js'
import {MAX_HAZARDS,MAX_NEEDLES} from './arena.js'
import {furrowFx} from './volleys/furrowFx.js'
import {fallingLight} from './volleys/skyFx.js'
import {shardHalo} from './skyFx/needles.js'
import {fallingRocks} from './skyFx/rocks.js'

export function createSkyFx(parent){
  const root=new T.Group()
  root.name='Sky projectiles'
  root.visible=false
  parent.add(root)
  const ground=new T.Group(),air=new T.Group()
  ground.name='Crescent Furrows'
  air.name='Amber and moonlight'
  root.add(ground,air)
  const furrows=furrowFx(ground),salvos=fallingLight(air)
  const pool=sparks(root,MAX_HAZARDS*10+MAX_NEEDLES*5)
  const needles=shardHalo(root,pool.emit)
  const rocks=fallingRocks(root,pool.emit)
  let disposed=false

  function reset(){
    root.visible=false
    pool.clear()
    pool.flush()
  }
  function sync(run,lod=2){
    if(disposed)return
    if(!run.needles.length&&!run.hazards.length&&!run.amber.length&&!run.furrows.length&&!run.shades.length&&!run.crowns.length&&!run.wardBlades.length&&!run.lunar.length&&!run.afterimage&&!run.pulses.length){
      if(root.visible)reset()
      return
    }
    root.visible=true
    pool.clear()
    furrows(run.furrows,lod,run.elapsed)
    salvos(run,lod)
    needles(run,lod)
    rocks(run,lod)
    pool.flush()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(root)
  }
  return {sync,reset,dispose}
}
