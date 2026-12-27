import * as T from 'three'
import {exhaust} from '../combat/space/engines.js'
import {buildShip} from '../combat/space/ships.js'

// Larger wings keep one hull and lamp geometry per carrier. Their pilots,
// recoil, plume histories and release sockets remain independent.
export function wingInstances(parent,key,count){
  const mold=buildShip(parent,key,true)
  mold.group.visible=false
  const motor=mold.thrust.motor,tint=new T.Color(motor.x,motor.y,motor.z)
  const light=mold.group.children.find(child=>child.name.endsWith('running lights'))
  const armor=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.28,fog:false})
  const lights=new T.MeshBasicMaterial({vertexColors:true,fog:false})
  function batch(name,geometry,material){
    const mesh=new T.InstancedMesh(geometry,material,count)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name='Strike wing · '+name
    mesh.frustumCulled=mesh.visible=false
    parent.add(mesh)
    return mesh
  }
  function plane(){
    const group=new T.Group()
    parent.add(group)
    return {group,jets:mold.jets.map(jet=>jet.slice()),thrust:exhaust(tint,mold.thrust.flame)}
  }
  function bind(fighters){
    const racks=fighters.map(({group})=>group.getObjectByName('Starfield batteries'))
    for(const gun of racks)gun.visible=false
    const frame=batch('armor',mold.armor.geometry,armor)
    const lamps=batch('lights',light.geometry,lights)
    const guns=batch('launchers',racks[0].geometry,armor)
    const {socket,travel}=guns.geometry.attributes
    const pivot=new T.Vector3().fromBufferAttribute(socket,0)
    const yaw=new T.Matrix4(),offset=new T.Vector3()
    const intensity=new T.Color()
    const layers=[frame,lamps,guns]
    function draw(){
      let n=0
      for(let i=0;i<fighters.length;i++){
        const {group,thrust}=fighters[i]
        if(!group.visible)continue
        group.updateMatrix()
        frame.setMatrixAt(n,group.matrix)
        lamps.setMatrixAt(n,group.matrix)
        lamps.setColorAt(n,intensity.setScalar(1.6+thrust.motor.w))
        // Each fighter carries one axial launcher. Rotate around its
        // physical socket, then retract along that barrel's local axis.
        const pose=racks[i].material.uniforms.bearings.value[1]
        yaw.makeRotationY(-Math.atan2(pose.y,pose.x))
        offset.copy(pivot)
        offset.x+=pose.z*travel.getX(0)
        offset.applyMatrix4(yaw).negate().add(pivot)
        guns.setMatrixAt(n,yaw.setPosition(offset).premultiply(group.matrix))
        guns.setColorAt(n,intensity.setRGB(1+pose.z*7,1+pose.z*2,1))
        n++
      }
      for(const layer of layers){
        layer.visible=n>0
        layer.count=n
        if(!n)continue
        layer.instanceMatrix.needsUpdate=true
        if(layer.instanceColor)layer.instanceColor.needsUpdate=true
      }
    }
    return draw
  }
  return {plane,bind}
}
