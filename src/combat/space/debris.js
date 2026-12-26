import * as T from 'three'
import {smooth,stream} from '../math.js'

// Find the first real armor plate along the firing line, including
// approaches from behind or below. Query the intact hull once per salvo.
export function firstPlate(armor,source,bow){
  const shell=new T.Mesh(armor.geometry,armor.material)
  const ray=new T.Raycaster(source,source.clone().normalize().negate())
  const hit=ray.intersectObject(shell,false)[0]
  if(hit)bow.copy(hit.point)
}

// Resolve the penetrating salvo once on the solid armor. Keep each struck
// plate in local coordinates so it stays attached when the ship recoils.
export function hullAnchors(armor,plan,targets,fly,bow){
  if(plan.strikes.length<2||!(plan.spread??plan.config?.spread))return plan.shots.map(()=>bow)
  const shell=new T.Mesh(armor.geometry,armor.material)
  const ray=new T.Raycaster()
  return plan.shots.map(({index,contact})=>{
    if(!index)return bow
    fly(contact)
    targets.update()
    ray.ray.origin.copy(targets.points[index])
    ray.ray.direction.copy(ray.ray.origin).normalize().negate()
    return ray.intersectObject(shell,false)[0]?.point??bow
  })
}

// Sample the plate at the strike, not at the current playhead. Hot plates keep
// their momentum in world space after the ship rolls away from the breach.
export function hullDebris(chips,plan,flight,anchors){
  if(!plan.strikes.length)return
  const {compact,seed,force}=plan.config
  const count=compact?18:56
  const rand=stream(seed,255)
  const temp=new T.Object3D(),socket={group:temp}
  function locate(t,index,p){
    flight(t,socket,p)
    p.copy(anchors[index]).applyQuaternion(temp.quaternion).add(temp.position)
  }
  const starts=plan.strikes.map(({index,contact})=>{
    const point=new T.Vector3(),prior=new T.Vector3()
    locate(contact-.03,index,prior)
    locate(contact,index,point)
    return {point,motion:prior.sub(point).multiplyScalar(-1/.03),contact}
  })
  for(let i=0;i<count;i++){
    const start=starts[i%starts.length],angle=rand()*Math.PI*2
    const radius=(.57+rand()*2.9)*Math.sqrt(force/100)
    const velocity=new T.Vector3(.8-rand()*3,Math.cos(angle)*radius,Math.sin(angle)*radius)
    velocity.addScaledVector(start.motion,.25)
    chips.push({...start,velocity,size:.024+.089*rand()**3,spin:rand()*8-4,heat:rand(),life:.75+rand()*1.23})
  }
}

// All batteries eject the same octahedral plate. Rebuild the live prefix
// in salvo order every frame so a reverse seek cannot retain old debris.
export function fleetDebris(parent,chips,rate){
  if(!chips.length)return null
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1,0),
    new T.MeshStandardMaterial({roughness:.48,metalness:.22,fog:false}),chips.length)
  mesh.name='Molten armor'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*chips.length),3).setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  function upload(attr,count){
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,count*attr.itemSize)
    attr.needsUpdate=true
  }
  const temp=new T.Object3D()
  const hot=new T.Color(7,1.36,.21),cold=new T.Color('#667a96'),tint=new T.Color()
  return t=>{
    let n=0
    for(const {point,motion,contact,velocity,life,heat,spin,size} of chips){
      const age=(t-contact)*rate,k=age/life
      if(k<0||k>=1)continue
      const scale=size*(1-smooth((k-.47)/.53))*smooth(k/.05)
      temp.position.copy(point).addScaledVector(velocity,age).addScaledVector(motion,.036*Math.min(1,age*8))
      temp.rotation.set(age*spin*2,age*spin+heat,age*3+spin)
      temp.scale.set(1.7*scale,.36*scale,scale*(.47+heat))
      temp.updateMatrix()
      mesh.setMatrixAt(n,temp.matrix)
      mesh.setColorAt(n++,tint.copy(cold).lerp(hot,heat*Math.exp(-k*5)))
    }
    mesh.visible=n>0
    mesh.count=n
    if(n){upload(mesh.instanceMatrix,n);upload(mesh.instanceColor,n)}
  }
}
