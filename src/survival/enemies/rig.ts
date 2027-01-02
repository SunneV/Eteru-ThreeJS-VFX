import type {RenderNode} from '../../core/renderNode.js'
import * as T from 'three'
import {createActor} from '../../actors/index.js'
import {releaseResources} from '../../core/dispose.js'
import {sat} from '../../combat/math.js'
import {ENEMIES} from '../data.js'
import {MAX_ENEMIES} from '../arena.js'
import {bakeMeshes,createBatch} from './batch.js'
import {dressEnemy} from './costumes.js'
import {bindCountPose} from '../count/pose.js'

import {enemyHeight,outfits} from './outfits.js'

const white=new T.Color(),warning=new T.Color('#ff5947')
const frozen=new T.Color(.35,1.76,2.48),burning=new T.Color(2.2,.65,.38)
const sworn=new T.Color(1.47,.36,2.38)
const hit=new T.Color(2.6,2.1,2.1),windup=new T.Color(1.7,.68,.59)

// Bake the actual idle pose once per archetype. Lower subdivisions retain
// the authored profile, hand placement, weapon, cape and glowing eyes.
function simplify(geometry){
  const p=geometry.parameters
  if(geometry.type==='LatheGeometry'&&p.points.length>15){
    const samples=p.points.filter((_,i)=>!(i%4)||i===p.points.length-1)
    return new T.LatheGeometry(samples,9)
  }
  if(geometry.type==='SphereGeometry')return new T.SphereGeometry(p.radius,9,6)
  if(geometry.type==='TorusGeometry')return new T.TorusGeometry(p.radius,p.tube,4,12,p.arc)
  return geometry
}

function mergeWeapon(group,type){
  const weapon=group.getObjectByName('weapon_'+type)
  const geometry=bakeMeshes(weapon).build()
  const parts=weapon.children.filter(node=>node.isMesh)
  releaseResources(parts)
  for(const node of parts)node.removeFromParent()
  weapon.add(new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true})))
}

function makeRig(def,spec){
  const clip=spec.spell?'mage_standoff_breath':'idle_ready'
  const motion={clip,at:[0,1],from:[0,0,0],yaw:0}
  const baseExpression={at:[0,1],browAngry:.86}
  const expression:typeof baseExpression & {manaSpark?:number}=baseExpression
  const rig=createActor({as:'enemy_'+def.archetype,rig:{
    style:'archmage_dusk',weapon:spec.weapon||'none',
    cloak:Boolean(spec.cloak),scale:spec.size,colors:['#19192b',def.bodyColor,def.eyeColor],
    expressions:[expression],motions:[motion]
  }},{duration:1})
  const {group}=rig
  const initialScale=group.scale.clone()
  const body=(group.getObjectByName('dummy_torso') as RenderNode).material
  const eyes=(group.getObjectByName('eye_L_glow') as RenderNode).material
  const base=new T.Color(def.bodyColor),eye=new T.Color(def.eyeColor)
  if(spec.weapon)mergeWeapon(group,spec.weapon)
  const wings=dressEnemy(rig,def,spec)
  const count=def.isBoss?bindCountPose(rig,expression):null
  const shadows=[]
  group.traverse((node:RenderNode)=>{
    if(node.name.startsWith('dummy_shadow_'))shadows.push(node)
    if(node.isMesh)node.castShadow=false
  })
  function pose(e,elapsed,y,lean,bounce,arrival?){
    const phase=e.phase||0
    if(count)count(e,elapsed,arrival)
    else{
      let progress=.5-.5*Math.cos((elapsed*(.85+(e.speed||1)*.16)+phase)*Math.PI)
      motion.clip=clip
      if(e.stun>0||e.flash>.03){
        motion.clip='stagger_knockback'
        progress=.3
      }else if(e.castTimer>0){
        motion.clip='staff_thrust_fire'
        progress=sat(1-e.castTimer/.45)
      }
      rig.update(progress,1,.3)
      group.position.set(e.x,y,e.z)
      group.rotation.set(lean,e.angle||0,bounce,'YXZ')
    }
    for(const shadow of shadows)shadow.visible=false
    if(spec.slime)group.scale.set(spec.size*1.86,spec.size*.63,spec.size*1.86)
    else group.scale.copy(initialScale)
    if(e.size!=null)group.scale.multiplyScalar(e.size)
    if(wings){
      const flap=Math.sin(elapsed*(spec.bat?15:6.2)+phase)*.56
      wings[0].rotation.y=flap
      wings[1].rotation.y=-flap
    }
    body.color.copy(base)
    if(e.commanded)body.color.lerp(sworn,.45)
    else if(e.frozen>0)body.color.lerp(frozen,.75)
    else if(e.flash>0)body.color.lerp(white,.87)
    else if(e.burnTimer>0)body.color.lerp(burning,.32)
    else if(e.windup>0)body.color.lerp(warning,.48)
    eyes.color.copy(eye)
    eyes.emissive.copy(e.commanded?sworn:eye)
    if(count)eyes.emissive.multiplyScalar(1.76+expression.manaSpark*2.7)
  }
  pose({x:0,z:0},.2,0,0,0)
  return {group,pose,rig,gradientMap:body.gradientMap}
}

export function createFamily(root,type){
  const def=ENEMIES[type]||ENEMIES.zombie
  const spec=outfits[type]||outfits.zombie
  const first=makeRig(def,spec)
  const material=new T.MeshToonMaterial({vertexColors:true,gradientMap:first.gradientMap})
  const crowd=createBatch(root,'Crowd '+type,bakeMeshes(first.group,simplify).build(),MAX_ENEMIES,material)
  first.group.visible=false
  const pool=[first],pose=new T.Object3D()
  let used=0,previous=0,demand=0
  function reserve(){
    pool.push(makeRig(def,spec))
  }
  const height=enemyHeight(def)
  function draw(e,t,near,arrival){
    demand++
    if(e.frozen>0)t=0
    const phase=e.phase||0
    const step=Math.sin(t*(2.4+(e.speed||1)*.35)+phase)
    const hover=spec.bat?.33+Math.sin(t*6.5+phase)*.11:Math.abs(step)*.055
    const y=(e.lift||0)+hover
    const lean=e.commanded?.28:e.windup>0?-.19*sat(1-e.windup/(e.windupMax||.6)):e.lungeTimer>0?.23:0
    // A cold duplicate must not block a live frame. While the idle queue
    // fills the articulated pool, the same outfit stays in the crowd draw.
    if(near&&(used<pool.length||typeof globalThis.requestIdleCallback!=='function')){
      if(used===pool.length)reserve()
      const rec=pool[used++]
      rec.group.visible=true
      if(!rec.group.parent)root.add(rec.group)
      rec.pose(e,t,y,e.tumble??lean,step*.052,arrival)
    }else{
      pose.position.set(e.x,y,e.z)
      pose.rotation.set(e.tumble??lean,e.angle||0,step*.052,'YXZ')
      const pulse=spec.slime?Math.sin(phase+t*5)*.09:0
      pose.scale.set(1-pulse*.5,1+pulse,1-pulse*.5)
      if(e.size!=null)pose.scale.multiplyScalar(e.size)
      crowd.put(pose,e.commanded?sworn:e.frozen>0?frozen:e.flash>0?hit:e.windup>0?windup:e.burnTimer>0?burning:white)
    }
    return y+height+.13
  }
  function flush(max){
    for(let i=used;i<previous;i++){
      pool[i].group.visible=false
      pool[i].group.removeFromParent()
    }
    previous=used
    crowd.flush()
    const more=Math.min(max,demand)>pool.length
    used=demand=0
    return more
  }
  function dispose(){
    for(const rec of pool)rec.rig.dispose()
  }
  return {draw,flush,dispose,reserve,sample:first.group}
}
