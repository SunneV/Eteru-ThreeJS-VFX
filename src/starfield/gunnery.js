import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {createSpaceField,createSpaceTargets,createSpaceWeapon} from '../packs/space/fleet.js'
import {weaponProfile,weaponWeight} from '../packs/space/catalog.js'
import {ordnanceTypes} from './discharge.js'
import {arsenal,massFactor} from './arsenal.js'
import {launchControl,specializeRound} from './launch.js'

function emitter(parent,common,magnitude,variant,serial){
  const group=new T.Group()
  group.name='Test discharge '+(serial+1)
  group.scale.setScalar(magnitude)
  parent.add(group)
  // Scale the payload and recoil plume without scaling the firing range.
  const local=value=>value.clone().divideScalar(magnitude)
  const {from,point,center,radii}=common
  const options={...common,from:local(from),point:local(point),center:local(center),radii:local(radii)}
  const targets=createSpaceTargets(options)
  const path={releases:targets.points.map(()=>options.from),intercepts:targets.points}
  const bolt=createSpaceWeapon(group,{...options,targets,path,mode:'impact'})
  const control=launchControl(group,weaponProfile(variant))
  if(control){
    const mount={group:new T.Group(),radii:new T.Vector3(1,.32,.54)}
    mount.group.position.copy(from)
    const target={group:new T.Group(),radii}
    target.group.position.copy(center)
    control({from,serial},mount,new T.Vector3(),target)
  }
  group.traverse(specializeRound)
  return {group,bolt,sites:createSpaceTargets(common)}
}

// One shield receives the whole salvo. Keep its contacts in time order
// even when delayed submunitions from two consecutive tubes interleave.
export function demonstration(gun,fieldId){
  const scene=new T.Scene(),group=new T.Group()
  scene.add(group)
  scene.background=new T.Color('#06111e')
  const id=gun.fx,{linked,variant}=ordnanceTypes.get(id)
  const seed=gun.model.split('').reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,1431+id)
  const from=new T.Vector3(-8.2,0,0),point=new T.Vector3(5.28,0,0),normal=new T.Vector3(-1,0,0)
  const center=new T.Vector3(7,0,0),radii=new T.Vector3(1.72,1.34,1.5)
  const common={id,seed,from,point,normal,center,radii,spread:.45,quality:'eco',lod:2}
  const magnitude=massFactor(gun.size)*(gun.grade?1.08:1)
  const weight=weaponWeight(variant)*magnitude
  const rounds=Array.from({length:gun.burst},(_,i)=>
    emitter(group,{...common,seed:seed+193*i},magnitude,variant,i))
  const targets=rounds[0].sites
  const contacts=rounds.flatMap(({sites},i)=>sites.points.map((point,j)=>({
    point,weight,at:i*gun.gap+j*sites.delay,age:-1
  }))).sort((a,b)=>a.at-b.at)
  const field=createSpaceField(group,{...common,id:fieldId,weaponId:id,targets,mode:'absorb',
    force:magnitude,shockRadius:Math.sqrt(magnitude)})
  const travel=linked?.24:Math.min(1.32,.56+13.5/gun.speed)
  const cycle=travel+1.88+contacts.at(-1).at
  function animate(seconds){
    const time=(seconds+.3)%cycle,age=time-.3-travel
    let recent=0
    for(let i=0;i<rounds.length;i++){
      const {group,bolt}=rounds[i],delay=i*gun.gap
      group.visible=time>=delay
      if(group.visible)bolt.update(time-delay,age-delay,travel)
      if(age>=delay)recent=delay
    }
    for(const hit of contacts)hit.age=age-hit.at
    field.update(time,age-recent,age-contacts.at(-1).at,1,contacts)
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
    const gun=arsenal[node.dataset.weapon]?.[Number(node.dataset.grade)]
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
