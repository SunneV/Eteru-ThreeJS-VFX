import * as T from 'three'
import {planPaths} from '../core/ballistics.js'
import {createActor} from './rig.js'

// Pick an actual vertex on the forward face of the floating torso. The
// skeleton chest socket sits higher than the visible surface of the dummy.
function strikePoint(torso){
  const vertices=torso.geometry.attributes.position
  let best=0,score=Infinity
  for(let i=0;i<vertices.count;i++){
    const distance=Math.abs(vertices.getY(i)-.71)-vertices.getZ(i)
    if(distance<score){best=i;score=distance}
  }
  return new T.Vector3().fromBufferAttribute(vertices,best).applyMatrix4(torso.matrixWorld)
}

// Share one fully evaluated dummy, including its ink hull and eye geometry.
// The number of draw calls is independent of the number of opponents.
export function targetMeshes(template,root,count,label='Volley targets'){
  const parts=[]
  template.group.updateMatrixWorld(true)
  template.group.traverseVisible(node=>{
    if(!node.isMesh||node.name.startsWith('dummy_shadow_hand'))return
    const shadow=node.name==='dummy_shadow_body'
    const mesh=new T.InstancedMesh(node.geometry,node.material,count)
    mesh.name=label+' · '+(node.name||node.parent.name)
    mesh.frustumCulled=false
    mesh.renderOrder=node.renderOrder
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.receiveShadow=node.receiveShadow
    root.add(mesh)
    parts.push({mesh,source:node.parent.name,local:node.matrixWorld.clone(),shadow,tint:node.material.isMeshToonMaterial})
  })
  return parts
}

export function createVolleyTargets(binding,s,group){
  const count=binding.scenario==='crowd'?10:binding.scenario==='passive'?1:0
  if(!count)return {update(p,primary){primary?.userData.setVolleyTargets?.(null)},dispose(){}}

  const root=new T.Group()
  root.name='Volley opponents'
  group.add(root)
  const dummy=createActor({as:'Training dummy',rig:{
    style:'knight',weapon:'none',cloak:false,motions:[{clip:'idle_ready',at:[0,1]}]
  }})
  const parts=targetMeshes(dummy,root,count)
  const front=strikePoint(dummy.group.getObjectByName('dummy_torso'))
  const duration=s.duration||4,k=binding.scale??s.scale??1
  const size=(s.scale??1)*(s.size??1)
  const basis=new T.Vector3(s.girth??1,s.stretch??1,s.girth??1).multiplyScalar(size)
  const targets=Array.from({length:count},(_,i)=>{
    const x=count===1?1.95:.24+i*.55
    const z=count===1?0:i%2?-2.36:2.36
    return {x:x*k,z:z*k,yaw:-1.19-z*.084,hits:[]}
  })
  const contacts=planPaths(s).map(({i,hit})=>{
    const index=i%count
    targets[index].hits.push(hit)
    return {index,hit}
  })
  const pivot=new T.Object3D(),matrix=new T.Matrix4(),shade=new T.Color()
  pivot.scale.setScalar(k*(count===1?1:.89))
  const hover=(i,t)=>.026*Math.sin(i*2.7+t*3.1)
  // Evaluate the recoil from all preceding hits. No integration or clock
  // accumulation: repeated shots and backwards scrubbing use the same pose.
  function pose(i,t){
    const target=targets[i]
    let impact=0,flash=0
    for(const hit of target.hits){
      if(t+1e-8<hit||t-hit>.43)continue
      const age=Math.max(0,t-hit)
      impact+=Math.sin(Math.PI*age/.43)*Math.exp(-age*5)
      flash=Math.max(flash,Math.exp(-age*15))
    }
    const recoil=Math.min(1,impact*2.1)
    pivot.position.set(target.x+k*.145*recoil,k*(hover(i,t)+.065*recoil),target.z)
    pivot.rotation.set(0,target.yaw,-.235*recoil,'ZXY')
    pivot.updateMatrix()
    shade.setRGB(.52+.92*flash,.58-.44*flash,.67-.6*flash)
  }
  const destinations=contacts.map(({index,hit})=>{
    pose(index,hit)
    const point=front.clone().applyMatrix4(pivot.matrix)
    point.y-=s.height??0
    return point.divide(basis)
  })

  let lastTime=-1,previous=null
  function update(p,primary?){
    const time=p*duration
    if(primary!==previous){
      previous?.userData.setVolleyTargets?.(null)
      previous=primary
    }
    primary?.userData.setVolleyTargets?.(destinations)
    if(time===lastTime)return
    lastTime=time
    for(let i=0;i<count;i++){
      pose(i,time)
      for(const {mesh,local,shadow,tint} of parts){
        if(shadow){
          matrix.makeScale(k,k,k).setPosition(pivot.position.x,0,pivot.position.z).multiply(local)
        }else matrix.multiplyMatrices(pivot.matrix,local)
        mesh.setMatrixAt(i,matrix)
        if(tint)mesh.setColorAt(i,shade)
      }
    }
    for(const {mesh} of parts){
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  function dispose(){
    previous?.userData.setVolleyTargets?.(null)
    root.removeFromParent()
    for(const {mesh} of parts)mesh.dispose()
    dummy.dispose()
  }
  update(0)
  return {update,dispose,contacts,destinations}
}
