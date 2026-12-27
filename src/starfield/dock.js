import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {dockGear} from './dockGear.js'
import {port} from './dockPort.js'
import {portLight} from './dockLight.js'

// The ship and camera stay in the same inertial frame. Only the berth
// passes astern, after the last coupler is below the belly of the ship.
export function createDock(scene){
  const group=new T.Group()
  group.name='Orbital drydock'
  group.visible=false
  scene.add(group)
  const station=port(),light=portLight(station.lamps,group)
  const structure=new T.Mesh(station.geometry(),light.surface)
  structure.name='Launch gantries'
  group.add(structure)
  const hardware=dockGear(group,light.surface)
  let disposed=false
  function update(actor,time,departure=0){
    if(disposed||!actor||departure>=1){hide();return}
    const p=Math.max(0,departure),t=Math.max(0,(p-.23)/.77)
    group.visible=true
    group.position.x=-98*t**3.6-22*t*t
    hardware(actor,time,p)
    light.update(actor,time,p)
  }
  function hide(){group.visible=false}
  function dispose(){
    if(disposed)return
    disposed=true
    hide()
    disposeTree(group)
  }
  return {update,hide,dispose}
}
