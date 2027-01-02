import * as T from 'three'
import {smooth} from './plan.js'

const up=new T.Vector3(0,1,0),zero=new T.Vector3()
const palette={
  ferrule:0xffbf65,fletching:0x79dfff,point:0xe4efff,glow:0x508090,shaft:0x513124,
  iron:0x303542,silver:0xc9d9f3,bronze:0xf6b154,wood:0x693726,cord:0xffe6ac
}
const steel=color=>new T.MeshStandardMaterial({color,metalness:.48,roughness:.36})
function add(parent,name,geometry,material,position?){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  if(position)mesh.position.fromArray(position)
  parent.add(mesh)
  return mesh
}
function rod(parent,name,material,radius,start,end){
  const shaft=add(parent,name,new T.CylinderGeometry(radius,radius,end-start,8),material,[0,0,(start+end)/2])
  shaft.rotation.x=Math.PI/2
  return shaft
}
const lengthOf=type=>type==='crossbow'?.56:.78

// Shared by the loaded and flying models. The point, not the shaft center,
// occupies the world-space sample of the flight path.
export function projectileMesh(group,type,colors=[]){
  const bolt=type==='crossbow',length=lengthOf(type)
  const dart=new T.Group()
  dart.name=bolt?'bolt':'arrow'
  group.add(dart)
  const bronze=steel(palette.ferrule),fletching=new T.MeshBasicMaterial({color:colors[2]??palette.fletching,side:T.DoubleSide})
  const point=steel(palette.point)
  point.emissive.set(colors[1]??palette.glow).multiplyScalar(.48)
  const size=bolt?.091:.116
  rod(dart,'shaft',steel(palette.shaft),bolt?.013:.011,-length,-size*.65)
  rod(dart,'ferrule',bronze,.023,-size-.045,-size*.71)
  rod(dart,'nock',bronze,.021,-length,-length+.04)
  const head=add(dart,'broadhead',new T.ConeGeometry(bolt?.034:.047,size,4),point,[0,0,-size*.5])
  head.rotation.x=Math.PI/2
  if(!bolt)head.scale.z=.38
  const quill=new T.Shape()
  quill.moveTo(0,.01)
  quill.lineTo(.048,.019)
  quill.lineTo(.17,.064)
  quill.lineTo(.145,.013)
  quill.closePath()
  const fin=new T.ShapeGeometry(quill).rotateY(-Math.PI/2)
  for(let i=0;i<3;i++){
    const feather=add(dart,'fletching',fin,fletching,[0,0,-length+.026])
    feather.rotation.z=i*Math.PI*2/3
    feather.scale.set(1,bolt?.61:.74,bolt?.63:.81)
  }
  return dart
}

// The recurved limb rotates around the riser. Its nock is at (0,span,-sweep)
// in hinge space. The bronze inlay follows the same curved profile.
function limb(parent,sign,layout,materials){
  const {cross,span,sweep,hub,base}=layout
  const joint=new T.Group(),arm=new T.Group()
  const {bright,dark,bronze,string}=materials
  parent.add(joint)
  joint.rotation.z=cross?-sign*Math.PI/2:sign<0?Math.PI:0
  joint.add(arm)
  arm.position.set(0,base,hub)
  const points=[[0,0],[.23,.16],[.52,-.08],[.78,-.91],[.91,-1.18],[1,-1]]
    .map(([r,z])=>new T.Vector3(0,span*r,sweep*z))
  const profile=new T.CatmullRomCurve3(points)
  const beam=add(arm,'limb',new T.TubeGeometry(profile,20,.034,7),bright)
  beam.scale.x=cross?1.12:.84
  const inlay=add(arm,'inlay',new T.TubeGeometry(profile,18,.013,6),dark,[0,0,.026])
  inlay.scale.x=1.44
  const cap=add(arm,'limb_nock',new T.OctahedronGeometry(.048),bronze,[0,span,-sweep])
  cap.scale.y=1.52
  add(arm,'pivot',new T.CylinderGeometry(.053,.047,.095,8),bronze).rotation.z=Math.PI/2
  const cord=add(joint,'bowstring',new T.CylinderGeometry(.006,.006,1,5),string)
  const axis=new T.Vector3()
  return (angle,z)=>{
    arm.rotation.x=-angle
    axis.copy(cap.position).applyQuaternion(arm.quaternion).add(arm.position)
    axis.z-=z
    cord.position.copy(axis).multiplyScalar(.5)
    cord.position.z+=z
    cord.scale.y=axis.length()
    cord.quaternion.setFromUnitVectors(up,axis.normalize())
  }
}

export function createWeapon(hero,type,colors=[]){
  const cross=type==='crossbow'
  const {group:root,sockets}=hero.rig
  const {weapon_hilt:hilt,weapon_tip:tip,weapon_base:nock,weapon_mid:middle}=sockets
  hilt.getObjectByName('weapon_bow').visible=false
  const rail=new T.Group()
  rail.name=cross?'combat_crossbow':'combat_bow'
  hilt.add(rail)
  const dark=steel(palette.iron),bright=steel(palette.silver),bronze=steel(palette.bronze),wood=steel(palette.wood)
  const materials={dark,bright,bronze,string:new T.MeshBasicMaterial({color:palette.cord})}
  const hub=cross?.24:0,base=cross?.062:.19,span=cross?.5:.605,sweep=cross?.155:.195
  const rest=hub-sweep,maxPull=cross?.388:.422
  const layout={cross,span,sweep,hub,base}
  const arms=[-1,1].map(side=>limb(rail,side,layout,materials))
  const stock=(name,material,position,size)=>add(rail,name,new T.BoxGeometry(...size),material,position)
  if(cross){
    stock('stock',wood,[0,-.091,-.205],[.108,.103,.915])
    stock('butt',dark,[0,-.145,-.613],[.126,.184,.142]).rotation.x=.22
    stock('trigger_grip',dark,[0,-.202,-.366],[.089,.224,.098]).rotation.x=.26
    stock('trigger',bronze,[0,-.157,-.281],[.026,.076,.027]).rotation.x=.27
    stock('latch',bronze,[0,-.036,-.33],[.094,.069,.047])
    // A recessed sight channel leaves clearance for the point and vanes.
    stock('front_mount',bronze,[0,-.1,hub],[.174,.078,.074])
    for(const side of [-1,1]){
      stock('mount_cheek',bronze,[side*.072,-.046,hub],[.038,.108,.075])
      stock('rail',bright,[side*.043,-.035,-.078],[.023,.032,.653])
    }
  }else{
    stock('riser',dark,[-.043,0,0],[.042,.385,.074])
    add(rail,'grip',new T.CylinderGeometry(.039,.039,.19,9),wood,[0,-.119,0])
    for(const side of [-1,1])stock('fitting',bronze,[0,side*base,0],[.095,.037,.092])
    stock('arrow_rest',bronze,[0,-.033,0],[.104,.022,.038])
  }
  const loaded=projectileMesh(rail,type,colors)
  loaded.name='loaded_'+loaded.name
  const pivot=new T.Vector3(),forward=new T.Vector3(),local=new T.Vector3()
  const rotation=new T.Quaternion(),parents=new T.Quaternion(),matrix=new T.Matrix4()
  const gripR=new T.Vector3(0,cross?-.175:-.119,cross?-.357:0)
  rail.position.copy(gripR).negate()
  function hand(side){
    const socket=sockets['hand_'+side],dummy=root.getObjectByName('dummy_hand_'+side)
    const shadow=root.getObjectByName('dummy_shadow_hand'+side)
    return grip=>{
      local.copy(grip).applyQuaternion(rotation).add(pivot)
      dummy.position.copy(local)
      shadow.position.x=local.x-.08
      shadow.position.z=local.z-.06
      shadow.scale.setScalar(.34+local.y*.08)
      socket.position.copy(socket.parent.worldToLocal(root.localToWorld(local)))
      socket.updateWorldMatrix(false,false)
    }
  }
  const right=hand('R'),left=hand('L'),gripL=new T.Vector3()
  const chord=Math.hypot(span,sweep),cord=span+base
  function aimWeapon(t,b,aim,wind,finish){
    // String length stays constant through draw and snap-back. Release is the
    // instant of separation, so acceleration starts just before that time.
    const lift=smooth(wind*1.52)*(1-smooth(finish))
    const next=b.launches?.findIndex(at=>at>t)??(t<b.release?0:-1)
    const release=next>0?b.launches[next]:b.release
    const reset=next>0?(t-b.launches[next-1])/(release-b.launches[next-1]):wind
    const pull=smooth(reset/(next>0?.55:cross?.65:.89))
    const snap=smooth((t-release+.045)/.045)
    const z=rest-maxPull*pull*(1-snap)
    const dist=Math.hypot(base,hub-z)
    const cosine=(cord*cord-chord*chord-dist*dist)/(2*chord*dist)
    const angle=Math.acos(T.MathUtils.clamp(cosine,-1,1))-Math.atan2(hub-z,base)-Math.atan2(sweep,span)
    for(const flex of arms)flex(angle,z)
    loaded.position.z=z+lengthOf(type)
    loaded.visible=next===0||(next>0&&reset>.26)
    nock.position.copy(rail.position);nock.position.z+=z
    tip.position.copy(rail.position);tip.position.z+=loaded.position.z
    middle.position.lerpVectors(nock.position,tip.position,.5)

    pivot.set(-.345,1.08+lift*.28,(cross?.591:.714)-.09*finish)
    if(aim)root.worldToLocal(forward.fromArray(aim)).sub(pivot).normalize()
    else forward.set(0,0,1)
    forward.y-=.26*(1-lift)
    forward.normalize()
    rotation.setFromRotationMatrix(matrix.lookAt(forward,zero,up))
    if(cross)gripL.set(0,-.155,.054)
    else gripL.set(.1*smooth(finish),-.024,rest-maxPull*pull-.065*snap+.26*smooth(finish))
    right(gripR)
    left(gripL)
    hilt.quaternion.copy(root.quaternion).multiply(rotation).premultiply(hilt.parent.getWorldQuaternion(parents).invert())
    hilt.updateMatrixWorld(true)
  }
  return aimWeapon
}
