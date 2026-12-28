import * as T from 'three'
import {disposeTree} from '../engine/engine.js'
import {barrierOf} from './barrierCatalog.js'
import {wardUniforms} from './wards/film.js'
import {createStyle} from './wards/styles/index.js'

const forward=new T.Vector3(0,0,1)

// Preserve positional calls from standalone previews.
export function createBarrierOverlay(parent,id){
  const overlay=bindBarrierOverlay(parent,id)
  if(!overlay)return null
  const contact={point:null,age:-1,gain:1}
  function update(t,center,normal,radius,point=null,age=-1,gain=1){
    contact.point=point
    contact.age=age
    contact.gain=gain
    overlay.update(t,center,normal,radius,contact)
    contact.point=null
  }
  return {update,dispose:overlay.dispose}
}

// Coordinates are relative to parent. The impact moves independently of
// the ward so off-centre hits do not drag the model along the tangent plane.
// feed writes several contacts at once, with the edge that made them.
export function bindBarrierOverlay(parent,id,{seed=0,compact=false,blunt=0}={}){
  const entry=barrierOf(id)
  if(!entry)return null
  const root=new T.Group(),u=wardUniforms(entry.colors)
  root.name=entry.name
  root.visible=false
  u.blunt.value=blunt
  Object.assign(u,{contact:{value:new T.Vector3()},age:{value:-1}})
  createStyle(root,u,entry,{seed,compact})
  parent.add(root)
  const tmp=new T.Vector3(),inverse=new T.Quaternion()
  function update(t,center,normal,radius,{point=null,age=-1,gain=1,feed=null}){
    root.visible=gain>0&&radius>0
    if(!root.visible)return
    root.quaternion.setFromUnitVectors(forward,tmp.copy(normal).normalize())
    root.scale.setScalar(radius)
    root.position.copy(center)
    inverse.copy(root.quaternion).invert()
    u.clock.value=t
    u.rise.value=Math.min(1,gain)
    u.gain.value=Math.min(1,gain*1.6)
    tmp.copy(point??center).sub(root.position).applyQuaternion(inverse).divideScalar(radius)
    u.contact.value.copy(tmp)
    u.age.value=point?age:-1
    if(feed)feed(u,root)
    else u.strikes.value[0].set(tmp.x,tmp.y,0,point&&age>=0?age:-1)
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(root)
  }
  return {update,dispose}
}
