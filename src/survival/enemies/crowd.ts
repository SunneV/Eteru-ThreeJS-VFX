import * as T from 'three'
import {disposeTree} from '../../core/dispose.js'
import {MAX_ENEMIES} from '../arena.js'
import {ENEMIES,WAVES} from '../data.js'
import {createFamily} from './rig.js'
import {createEnemyWards} from './wards.js'
import {createHealthBars} from './health.js'
import {createMarkers} from './markers.js'

const detail=[1,2,4],reach=[4,6,8]

export function createView(){
  const frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere()
  const focus=new T.Vector3(),forward=new T.Vector3(),eye=new T.Vector3()
  let enabled=false
  function update(camera){
    enabled=Boolean(camera)
    if(!enabled)return
    camera.updateWorldMatrix(true,false)
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    eye.setFromMatrixPosition(camera.matrixWorld)
    focus.copy(eye)
    forward.setFromMatrixColumn(camera.matrixWorld,2).negate()
    if(Math.abs(forward.y)>.001)focus.addScaledVector(forward,(.78-focus.y)/forward.y)
  }
  function visible(x,y,z,radius){
    sphere.center.set(x,y,z)
    sphere.radius=radius
    return !enabled||frustum.intersectsSphere(sphere)
  }
  return {update,visible,focus,eye}
}

export function createEnemyActorPool(scene,view=createView()){
  const root=new T.Group()
  root.name='Survival enemies'
  scene.add(root)
  const wards=createEnemyWards(root)
  const bars=createHealthBars(root),markers=createMarkers(root,MAX_ENEMIES)
  const families=new Map(),types=Object.keys(ENEMIES)
  const seen=new Array(MAX_ENEMIES)
  const scores=new Float32Array(detail[2])
  const near=new Array(detail[2]),previous=new Array(detail[2])
  const glow=new T.Color()
  let disposed=false,idle=null

  function family(type){
    if(!families.has(type))families.set(type,createFamily(root,type))
    return families.get(type)
  }

  // The opening wave is prepared during loading. Build at most one future
  // rig in an idle interval, and only grow duplicate pools on visible demand.
  for(const type of WAVES[0].pool)family(type)
  // This pool normally stays detached until a caster approaches. Its cloak
  // needs two shader variants absent from the batch and the opening wave.
  const cloakedRig=family('cultist').sample
  const warm=new Set(types.filter(type=>!families.has(type)))
  function schedule(){
    if(idle===null&&warm.size&&typeof globalThis.requestIdleCallback==='function'){
      idle=globalThis.requestIdleCallback(prepare)
    }
  }
  function prepare(deadline){
    idle=null
    if(disposed)return
    if(deadline.timeRemaining()>3.5){
      const type=warm.values().next().value
      if(!type)return
      warm.delete(type)
      if(families.has(type))families.get(type).reserve()
      else family(type)
    }
    schedule()
  }
  schedule()

  // Keep the closest threats as fully articulated actors. A small hysteresis
  // stops two neighbours exchanging detail levels every other frame.
  function select(enemies,lod,arrival){
    let count=0,n=0
    for(const e of enemies){
      if(count===MAX_ENEMIES)break
      if(e.hp<=0||arrival?.closeUp&&!e.isBoss)continue
      const r=e.radius||.55
      if(!view.visible(e.x,(e.lift||0)+1.65*r,e.z,e.isBoss?5.5:r*2.7+.3))continue
      seen[count++]=e
      const {x,z}=view.focus
      const dx=x-e.x,dz=z-e.z
      const score=e.isBoss?-1:e.commanded?0:(dx*dx+dz*dz)*(e.isElite?.43:1)*(previous.includes(e)?.8:1)
      // A full rig is a quarter of the draws on Low. Only commanders keep it.
      if(score>(lod?reach[lod]**2:0))continue
      let i=n
      while(i>0&&score<scores[i-1])i--
      if(i>=detail[lod])continue
      if(n<detail[lod])n++
      for(let j=n-1;j>i;j--){
        near[j]=near[j-1]
        scores[j]=scores[j-1]
      }
      near[i]=e
      scores[i]=score
    }
    near.fill(null,n)
    for(let i=0;i<near.length;i++)previous[i]=near[i]
    return count
  }

  function sync(enemies,elapsed,camera?,lod=2,falling=null,showBars=true,arrival=null){
    if(disposed)return 0
    view.update(camera)
    const count=select(enemies,lod,arrival)
    for(let i=0;i<count;i++){
      const e=seen[i],type=ENEMIES[e.archetype]?e.archetype:'zombie'
      const y=family(type).draw(e,elapsed,near.includes(e),e.isBoss?arrival:null)
      if(arrival){seen[i]=null;continue}
      if(!e.specimen){
        wards.put(e,y)
        if(showBars)bars.put(e,y)
      }
      const r=e.radius||.55
      const light=e.isElite||e.chain
      if(light)glow.set(e.chain?'#69e7fe':e.eyeColor)
      markers.put(e.x,e.z,r*(light?1.58:1.28),Number(!!light),glow,1/(1+(e.lift||0)*.24))
      seen[i]=null
    }
    if(falling&&!arrival?.closeUp){
      let budget=8+16*lod
      for(const e of falling){
        if(!budget)break
        if(!view.visible(e.x,e.lift+.5,e.z,e.radius*3))continue
        family(e.archetype).draw(e,elapsed,false)
        budget--
      }
    }
    for(const [type,entry] of families){
      if(entry.flush(detail[lod]))warm.add(type)
      else warm.delete(type)
    }
    schedule()
    wards.flush()
    bars.flush()
    markers.flush(elapsed)
    return 0
  }
  function dispose(){
    if(disposed)return
    disposed=true
    if(idle!==null)globalThis.cancelIdleCallback?.(idle)
    warm.clear()
    for(const family of families.values())family.dispose()
    families.clear()
    near.fill(null)
    previous.fill(null)
    disposeTree(root)
  }
  return {sync,dispose,cloakedRig,countActor:()=>families.get('boss_count')?.sample}
}
