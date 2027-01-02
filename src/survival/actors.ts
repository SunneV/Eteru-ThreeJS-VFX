import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {createView,createEnemyActorPool} from './enemies/crowd.js'
import {createChestVisuals} from './enemies/chests.js'
import {createBlades,createLoot} from './enemies/loot.js'

export {createEnemyActorPool,createChestVisuals}

// The engine owns the hero. All environment actors share the camera frustum
// rebuilt at the start of syncEnemies, including pickups and locked chests.
export function createSurvivalRenderers(scene){
  const root=new T.Group()
  root.name='Survival actors'
  scene.add(root)
  const view=createView()
  const cast=new T.Group()
  root.add(cast)
  const enemies=createEnemyActorPool(cast,view)
  const props=new T.Group()
  root.add(props)
  const chests=createChestVisuals(props,view)
  const syncOrbitBlades=createBlades(props)
  const syncPickups=createLoot(props,view)
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    enemies.dispose()
    chests.dispose()
    disposeTree(root)
  }
  return {view,chests,props,cast,cloakedRig:enemies.cloakedRig,syncEnemies:enemies.sync,countActor:enemies.countActor,syncPickups,syncOrbitBlades,dispose}
}
