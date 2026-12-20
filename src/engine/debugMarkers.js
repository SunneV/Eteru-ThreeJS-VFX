import {colors} from './gizmoColors.js'
import * as T from 'three'
import {disposeChildren} from '../core/dispose.js'

const ACTOR_SOCKET_OFFSETS={
  root:[0,0,0],
  pelvis:[0,0.92,0],
  torso:[0,1.24,0],
  chest:[0,1.38,0],
  head:[0,1.68,0],
  hand_l:[-0.36,1.08,0.18],
  hand_r:[0.36,1.08,0.18],
  foot_l:[-0.16,0.06,0],
  foot_r:[0.16,0.06,0],
  weapon_base:[0.42,1.12,0.28],
  weapon_tip:[0.58,1.52,0.95],
  muzzle:[0.36,1.26,0.45],
  ground:[0,0.01,0],
  impact:[0,1.4,0]
}

const sockets=Object.entries(ACTOR_SOCKET_OFFSETS)
const origin=[0,0,0]
const markerLimit=48,readoutLimit=32

// The overlay is rebuilt only as its high-water mark grows. Materials belong
// to the palette, even when no visible marker is using a particular colour.
export function createDebugMarkers(anchors,bounds){
  const palette=new Map(),box=new T.Box3(),size=new T.Vector3()
  let diamond,referenceAxes,boundsHelper,visible=0
  function marker(name,color,x,y,z){
    if(visible>=markerLimit)return
    let material=palette.get(color)
    if(!material){
      material=new T.MeshBasicMaterial({color,wireframe:true})
      material.userData.shared=true
      palette.set(color,material)
    }
    const index=2*visible++
    let mesh=anchors.children[index],axes=anchors.children[index+1]
    if(!mesh){
      diamond??=new T.OctahedronGeometry(.08,0)
      mesh=new T.Mesh(diamond,material)
      if(!referenceAxes)referenceAxes=axes=new T.AxesHelper(.24)
      else axes=new T.LineSegments(referenceAxes.geometry,referenceAxes.material)
      anchors.add(mesh,axes)
    }
    mesh.userData.socketName=name
    mesh.material=material
    mesh.position.set(x,y,z)
    axes.position.copy(mesh.position)
    mesh.visible=axes.visible=true
  }
  function updateAnchors(doc,instance){
    visible=0
    if(doc?.anchors){
      for(const [name,p] of Object.entries(doc.anchors)){
        if(Array.isArray(p)&&p.length>=3)marker('doc.'+name,colors.green,p[0],p[1],p[2])
        if(visible===markerLimit)break
      }
    }
    if(doc?.actors){
      for(const actor of doc.actors){
        if(visible===markerLimit)break
        const base=actor.position??origin,scale=actor.scale??1
        marker(actor.as+'.origin',colors.origin,base[0],base[1],base[2])
        if(actor.rig){
          for(const [socket,offset] of sockets){
            const name=actor.as+'.'+socket
            const point=instance?.anchors?.get?.(name)
            const color=socket.startsWith('weapon')||socket==='muzzle'?colors.orange:colors.cyan
            if(point)marker(name,color,point[0],point[1],point[2])
            else marker(name,color,base[0]+offset[0]*scale,base[1]+offset[1]*scale,base[2]+offset[2]*scale)
          }
        }else{
          const name=actor.as+'.impact'
          const point=instance?.anchors?.get?.(name)
          if(point)marker(name,colors.cyan,point[0],point[1],point[2])
          else marker(name,colors.cyan,base[0],base[1]+1.4*scale,base[2])
        }
      }
    }else if(doc?.layers){
      for(const layer of doc.layers){
        if(visible===markerLimit)break
        const p=layer.transform?.position??origin
        marker('layer.'+layer.as,colors.cyan,p[0],p[1],p[2])
      }
    }
    if(!visible&&instance?.group){
      const p=instance.group.position
      marker('fx.origin',colors.green,p.x,p.y,p.z)
    }
    for(let i=visible*2;i<anchors.children.length;i++)anchors.children[i].visible=false
  }

  function updateBounds(instance){
    box.makeEmpty()
    if(instance?.group){
      instance.group.updateMatrixWorld(true)
      box.setFromObject(instance.group)
    }
    if(box.isEmpty()){
      if(boundsHelper)boundsHelper.visible=false
      return
    }
    if(!boundsHelper){
      boundsHelper=new T.Box3Helper(box,colors.selected)
      bounds.add(boundsHelper)
    }
    boundsHelper.visible=true
  }
  // Format the snapshot on demand, separate from the render clock.
  function readout(){
    const rounded=(point,places)=>point.toArray().map(n=>+n.toFixed(places))
    const result=[]
    for(let i=0;i<Math.min(visible,readoutLimit);i++){
      const mesh=anchors.children[2*i]
      result.push({name:mesh.userData.socketName,position:rounded(mesh.position,3)})
    }
    return {sockets:result,bounds:box.isEmpty()?null:{
      min:rounded(box.min,2),max:rounded(box.max,2),size:rounded(box.getSize(size),2)
    }}
  }
  function dispose(){
    disposeChildren(anchors)
    disposeChildren(bounds)
    for(const material of palette.values())material.dispose()
    palette.clear()
    visible=0
    box.makeEmpty()
    diamond=referenceAxes=boundsHelper=null
  }
  return {updateAnchors,updateBounds,readout,dispose}
}
