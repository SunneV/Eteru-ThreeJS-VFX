import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {createSpaceField,createSpaceTargets,createSpaceWeapon} from '../packs/space/fleet.js'
import {ordnanceTypes} from './discharge.js'
import {weapons} from './catalog.js'
import {specializeRound} from './launch.js'

function demonstration(gun,fieldId){
  const scene=new T.Scene(),group=new T.Group()
  scene.add(group)
  scene.background=new T.Color('#06111e')
  const id=gun.fx,seed=1431+id
  const from=new T.Vector3(-8.2,0,0),point=new T.Vector3(5.28,0,0),normal=new T.Vector3(-1,0,0)
  const center=new T.Vector3(7,0,0),radii=new T.Vector3(1.72,1.34,1.5)
  const common={id,seed,from,point,normal,center,radii,spread:.45,quality:'eco',lod:2}
  const targets=createSpaceTargets(common)
  const bolt=createSpaceWeapon(group,{...common,targets,mode:'impact'})
  group.traverse(specializeRound)
  const field=createSpaceField(group,{...common,id:fieldId,weaponId:id,targets,mode:'absorb'})
  const travel=ordnanceTypes.get(id).linked?.24:Math.min(1.32,.56+13.5/gun.speed)
  const cycle=travel+1.88+targets.delay*(targets.count-1)
  function animate(seconds){
    const time=(seconds+.3)%cycle,age=time-.3-travel
    bolt.update(time,age,travel)
    field.update(time,age)
  }
  return {scene,animate,dispose(){disposeTree(group)}}
}

// A scissored second view in the port renderer. Never allocate a second
// WebGL context, simulate another battle or spend a round from the ship.
export function firingRange(renderer){
  const camera=new T.PerspectiveCamera(20,1,.1,120)
  let panel,view,elapsed=0,layout
  function select(node){
    panel=node
    elapsed=0
    view?.dispose()
    view=null
    if(!node)return
    const gun=weapons[node.dataset.weapon]?.[Number(node.dataset.grade)]
    if(gun)view=demonstration(gun,Number(node.dataset.defense))
  }
  function size(rect){
    if(!panel)return
    const box=panel.getBoundingClientRect()
    const {width,height}=box,aspect=width/Math.max(1,height)
    layout={x:box.left-rect.left,y:rect.bottom-box.bottom,width,height}
    camera.aspect=aspect||1
    camera.position.set(0,1.4,Math.max(11,9.7/(Math.tan(camera.fov*Math.PI/360)*camera.aspect)))
    camera.lookAt(0,0,0)
    camera.updateProjectionMatrix()
  }
  function render(dt,w,h){
    if(!view||!layout?.width||layout.height<2)return
    const {x,y,width,height}=layout
    view.animate(elapsed+=dt)
    renderer.setViewport(x,y,width,height)
    renderer.setScissor(x,y,width,height)
    renderer.setScissorTest(true)
    renderer.render(view.scene,camera)
    renderer.setScissorTest(false)
    renderer.setViewport(0,0,w,h)
  }
  return {size,render,select,dispose(){select(null)}}
}
