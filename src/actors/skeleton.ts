import * as T from 'three'
import {BONE_NAMES} from './clips.js'
import {createActionGrip} from './grip.js'
import {attachWeaponSockets} from './weapons.js'
import {createDummyFrame} from './dummy.js'

export function buildSkeleton(weapon='sword'){
  const root=new T.Group()
  root.name='actor_root'
  const bones={}
  const makeBone=(name,parent,pos)=>{
    const n=new T.Group()
    n.name=name
    n.position.set(pos[0],pos[1],pos[2])
    parent.add(n)
    bones[name]=n
    return n
  }

  const pelvis=makeBone('pelvis',root,[0,0.94,0])
  const spine=makeBone('spine',pelvis,[0,0.14,0])
  const chest=makeBone('chest',spine,[0,0.22,0])
  const neck=makeBone('neck',chest,[0,0.21,0])
  const head=makeBone('head',neck,[0,0.12,0])

  const shoulderL=makeBone('shoulderL',chest,[0.18,0.17,0])
  const upperArmL=makeBone('upperArmL',shoulderL,[0.06,-0.02,0])
  const forearmL=makeBone('forearmL',upperArmL,[0,-0.28,0])
  const handL=makeBone('handL',forearmL,[0,-0.26,0])

  const shoulderR=makeBone('shoulderR',chest,[-0.18,0.17,0])
  const upperArmR=makeBone('upperArmR',shoulderR,[-0.06,-0.02,0])
  const forearmR=makeBone('forearmR',upperArmR,[0,-0.28,0])
  const handR=makeBone('handR',forearmR,[0,-0.26,0])

  const thighL=makeBone('thighL',pelvis,[0.105,-0.04,0])
  const shinL=makeBone('shinL',thighL,[0,-0.44,0])
  const footL=makeBone('footL',shinL,[0,-0.44,0])

  const thighR=makeBone('thighR',pelvis,[-0.105,-0.04,0])
  const shinR=makeBone('shinR',thighR,[0,-0.44,0])
  const footR=makeBone('footR',shinR,[0,-0.44,0])

  const cloak=[]
  let cParent=chest
  for(let i=0;i<6;i++){
    const seg=new T.Group()
    seg.name='cloak_'+i
    seg.position.set(0,i===0?0.17:-0.19,i===0?-0.12:0)
    cParent.add(seg)
    cloak.push(seg)
    cParent=seg
  }

  const hairL=[],hairR=[]
  let pL=head,pR=head
  for(let i=0;i<4;i++){
    const sL=new T.Group()
    sL.name='hairL_'+i
    sL.position.set(i===0?0.095:0,i===0?0.14:-0.14,i===0?-0.05:0)
    pL.add(sL)
    hairL.push(sL)
    pL=sL

    const sR=new T.Group()
    sR.name='hairR_'+i
    sR.position.set(i===0?-0.095:0,i===0?0.14:-0.14,i===0?-0.05:0)
    pR.add(sR)
    hairR.push(sR)
    pR=sR
  }

  const makeSocket=(name,parent,pos)=>{
    const n=new T.Object3D()
    n.name=name
    n.position.set(pos[0],pos[1],pos[2])
    parent.add(n)
    return n
  }
  const frame=createDummyFrame(root)
  const {headPivot,headRadius}=frame
  const sockets:Record<string,ReturnType<typeof makeSocket>>={
    origin:makeSocket('origin',root,[0,0,0]),
    chest:makeSocket('chest',chest,[0,0.08,0]),
    head:makeSocket('head',headPivot,[0,0,0]),
    face:makeSocket('face',headPivot,[0,0,headRadius]),
    eye_L:makeSocket('eye_L',headPivot,frame.eye(1)),
    eye_R:makeSocket('eye_R',headPivot,frame.eye(-1)),
    mouth:makeSocket('mouth',headPivot,[0,-0.08,0.207]),
    hair_back:makeSocket('hair_back',headPivot,[0,0,-headRadius]),
    boots:makeSocket('boots',root,[0,0.16,0.04]),
    hand_L:makeSocket('hand_L',handL,[0,-0.04,0]),
    hand_R:makeSocket('hand_R',handR,[0,-0.04,0]),
    foot_L:makeSocket('foot_L',footL,[0,-0.05,0.06]),
    foot_R:makeSocket('foot_R',footR,[0,-0.05,0.06]),
    front_guard:makeSocket('front_guard',chest,[0,0.06,0.68]),
    advance_guard:makeSocket('advance_guard',root,[0,1.22,2.24]),
    gravity_focus:makeSocket('gravity_focus',root,[0,0,0]),
    vortex_guard:makeSocket('vortex_guard',root,[0,0,2.74])
  }

  const hilt=new T.Group()
  hilt.name='weapon_hilt'
  sockets.hand_R.add(hilt)
  Object.assign(sockets,attachWeaponSockets(hilt,weapon))

  return {root,bones,cloak,hairL,hairR,sockets,hilt,weapon,frame,grip:createGripSolver()}
}

// Resolve clearance in actor space for both the rendered and the sampled skeleton.
// The weapon, hand mesh and trail share this one corrected transform.
function createGripSolver(){
  const local=new T.Matrix4(),point=new T.Vector3(),chest=new T.Vector3()
  const applyAction=createActionGrip()
  const direction=new T.Vector3(),forward=new T.Vector3(0,0,1)
  function place(socket,side,root){
    socket.position.set(0,-.04,0)
    socket.updateWorldMatrix(true,false)
    point.setFromMatrixPosition(socket.matrixWorld).applyMatrix4(local)
    const dx=point.x-chest.x,dz=point.z-chest.z,r=Math.hypot(dx,dz)
    const clearance=1-T.MathUtils.smoothstep(Math.abs(point.y-chest.y),.58,.69)
    if(clearance>0&&r<.36){
      const radius=r+(.36-r)*clearance
      point.x=chest.x+(r>1e-4?dx/r:side)*radius
      point.z=chest.z+(r>1e-4?dz/r:0)*radius
      point.applyMatrix4(root.matrixWorld)
      socket.position.copy(socket.parent.worldToLocal(point))
    }
    socket.updateWorldMatrix(false,false)
  }
  const former=new T.Quaternion(),current=new T.Quaternion()
  const origin=new T.Vector3(),start=new T.Vector3(),end=new T.Vector3(),pole=new T.Vector3()
  function project(node,root,heading,distance,lift,source?){
    if(source)node.position.setFromMatrixPosition(source.matrixWorld)
    else node.position.setFromMatrixPosition(root.matrixWorld)
    node.position.x+=Math.sin(heading)*distance*root.scale.x
    node.position.y+=lift*root.scale.y
    node.position.z+=Math.cos(heading)*distance*root.scale.z
    node.position.applyMatrix4(local)
    node.updateMatrixWorld(true)
  }
  function aim(q,target,clip,sockets,hilt){
    q.copy(hilt.quaternion)
    if(!target)return
    direction.fromArray(target)
    sockets.hand_R.worldToLocal(direction)
    if(direction.lengthSq()<1e-10)return
    if(clip==='staff_slam_ground')forward.copy(sockets.weapon_tip.position).normalize()
    else forward.set(0,0,1)
    q.setFromUnitVectors(forward,direction.normalize())
  }
  return (skel,pose)=>{
    const {root,sockets,hilt}=skel
    local.copy(root.matrixWorld).invert()
    chest.setFromMatrixPosition(sockets.chest.matrixWorld).applyMatrix4(local)
    chest.set(chest.x*.35,chest.y-.26,chest.z*.35)
    place(sockets.hand_L,1,root)
    place(sockets.hand_R,-1,root)
    hilt.quaternion.identity()
    applyAction(skel,pose)
    const blend=pose.aimTransition
    if(pose.aimAt||blend){
      if(blend?.from&&pose.aimAt&&blend.clip!=='staff_slam_ground'&&pose.clip!=='staff_slam_ground'){
        // Interpolate the shaft direction before solving the wrist. Two
        // independently aimed quaternions can flip hemispheres mid-turn.
        const u=blend.weight
        origin.setFromMatrixPosition(sockets.hand_R.matrixWorld)
        start.fromArray(blend.from).sub(origin).normalize()
        end.fromArray(pose.aimAt).sub(origin).normalize()
        const lift=Math.max(0,-start.dot(end))*2*u*(1-u)
        // Route an about-face over the shoulder, including vertical aims.
        if(Math.abs(start.y)>.98)pole.set(1,0,0)
        else pole.set(0,1,0)
        start.lerp(end,u).addScaledVector(pole,lift).add(origin)
        sockets.hand_R.worldToLocal(start)
        if(start.lengthSq()>1e-10)hilt.quaternion.setFromUnitVectors(forward.set(0,0,1),start.normalize())
      }else{
        aim(current,pose.aimAt,pose.clip,sockets,hilt)
        if(blend){
          aim(former,blend.from,blend.clip,sockets,hilt)
          hilt.quaternion.slerpQuaternions(former,current,blend.weight)
        }else hilt.quaternion.copy(current)
      }
    }
    hilt.updateMatrixWorld(true)
    // Share the grip's inverse matrix. Lean and roll should never sweep the
    // wall back through the head or staff when the caster accelerates.
    project(sockets.advance_guard,root,pose.heading,2.24,1.22)
    project(sockets.vortex_guard,root,pose.heading,2.74,0)
    // The lens and rubble sample the same release from the palm on seeks.
    const u=pose.clip==='singularity_palm_cast'?T.MathUtils.smoothstep(pose.clipPhase,.055,.289):0
    project(sockets.gravity_focus,root,pose.heading,3.06*u,.39*u,sockets.hand_L)
  }
}

export function applyPose(skel,pose){
  skel.root.position.set(pose.rootPosition[0],pose.rootPosition[1],pose.rootPosition[2])
  skel.root.rotation.set(pose.rootRotation[0],pose.rootRotation[1],pose.rootRotation[2])
  skel.root.scale.setScalar(pose.scale??1)
  for(const name of BONE_NAMES){
    const b=skel.bones[name],r=pose.bones[name]
    if(b&&r)b.rotation.set(r[0],r[1],r[2])
  }
  for(let i=0;i<skel.cloak.length;i++){
    const c=pose.cloak[i]
    if(c)skel.cloak[i].rotation.set(c[0],c[1],c[2])
  }
  for(let i=0;i<skel.hairL.length;i++){
    const hl=pose.hairL?.[i],hr=pose.hairR?.[i]
    if(hl)skel.hairL[i].rotation.set(hl[0],hl[1],hl[2])
    if(hr)skel.hairR[i].rotation.set(hr[0],hr[1],hr[2])
  }
  skel.root.updateMatrixWorld(true)
  skel.grip(skel,pose)
}
