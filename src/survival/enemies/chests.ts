import * as T from 'three'
import {disposeTree} from '../../core/dispose.js'
import {fxMaterial} from '../../core/material.js'
import {sat} from '../../combat/math.js'
import {BARRIER_RADIUS,MAX_CHESTS,TAU} from '../arena.js'
import {CHEST_TYPES} from '../data.js'
import {createBatch,createModel} from './batch.js'
import {createMarkers} from './markers.js'

const wood={barrier:0x285586,gold:0x855028,elite:0x9b234b}
const dark=0x221d32,gold=0xf5bd58,trim=0xffdb8a

function strongbox(type){
  const m=createModel()
  const color=wood[type],accent=new T.Color(CHEST_TYPES[type].accent).multiplyScalar(2.4)
  m.box(dark,0,.32,0,1.12,.54,.73)
  for(let i=0;i<3;i++)m.box(color,0,.175+i*.154,0,1.14,.136,.756)
  m.box(gold,0,.099,0,1.2,.085,.8)
  m.box(gold,0,.559,0,1.2,.072,.8)
  m.box(dark,0,.613,0,1.2,.049,.79)
  function arch(x,r,width,tint){
    m.part(new T.CylinderGeometry(r,r,width,12),tint,x,.627,0,1,.75,1,0,0,Math.PI*.5)
  }
  // Wrap the barrel lid between two brass straps and a central clasp.
  arch(0,.381,1.15,color)
  for(const s of [-1,1]){
    const x=.443*s
    arch(x,.405,.108,gold)
    m.box(gold,x,.329,0,.108,.54,.82)
    m.box(trim,x,.16,.423,.064,.064,.035)
    m.box(trim,x,.5,.423,.064,.064,.035)
    for(const z of [-.31,.31])m.box(dark,s*.494,.069,z,.15,.13,.14)
  }
  m.box(trim,0,.58,.421,.322,.322,.088,0,.785)
  m.box(dark,0,.58,.467,.245,.245,.04,0,.785)
  m.part(new T.OctahedronGeometry(1),accent,0,.58,.51,.114,.137,.061)
  if(type==='elite'){
    for(const s of [-1,1]){
      m.part(new T.ConeGeometry(.102,.38,5),trim,.55*s,.89,0,1,1,1,0,0,-s*.55)
      m.part(new T.OctahedronGeometry(1),accent,.44*s,.94,0,.086,.16,.083)
    }
  }
  return m.build()
}

const vertex=`
  varying vec3 bary;
  varying vec2 state;
  varying float height;
  void main(){
    int k=gl_VertexID%3;
    bary=k==0?vec3(1.,0.,0.):k==1?vec3(0.,1.,0.):vec3(0.,0.,1.);
    height=position.y;
    state=instanceColor.rg;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`
const fragment=`
  varying vec3 bary;
  varying vec2 state;
  varying float height;
  void main(){
    if(height<0.)discard;
    float seam=min(bary.x,min(bary.y,bary.z));
    float edge=1.-smoothstep(.0,.012+fwidth(seam),seam);
    float band=exp(-abs(height-state.x)*87.);
    vec3 hue=mix(vec3(.99,.16,.12),vec3(.11,.78,1.),state.x);
    float gain=.011+edge*(.065+.17*state.x)+band*.28+state.y*.26;
    gl_FragColor=vec4(hue+state.y*.54,gain);
  }`

export function createChestVisuals(scene,view){
  const root=new T.Group()
  root.name='Treasure'
  scene.add(root)
  const boxes={},colors={}
  for(const [type,def] of Object.entries(CHEST_TYPES)){
    boxes[type]=createBatch(root,'Coffer '+type,strongbox(type),MAX_CHESTS)
    colors[type]=new T.Color(def.accent).multiplyScalar(1.48)
  }
  const all=Object.values<{flush():void}>(boxes)
  const dome=createBatch(root,'Coffer wards',new T.IcosahedronGeometry(1,2),MAX_CHESTS,
    fxMaterial({vertex,fragment,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}))
  const beacons=createBatch(root,'Treasure beacons',new T.OctahedronGeometry(1),MAX_CHESTS*5,
    new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  const markers=createMarkers(root,MAX_CHESTS)
  const pose=new T.Object3D(),state=new T.Color()
  let disposed=false
  function sync(chests,elapsed){
    if(disposed)return
    for(const ch of chests){
      const {x,z,chestType:type}=ch
      const r=ch.radius||BARRIER_RADIUS
      if(ch.opened||view&&!view.visible(x,.75,z,1.7))continue
      const locked=type==='barrier'&&!ch.barrierBroken
      const yaw=ch.rotY??0
      pose.position.set(x,0,z)
      pose.rotation.set(0,yaw,0)
      pose.scale.setScalar(1)
      boxes[type].put(pose)
      const tint=colors[type]
      markers.put(x,z,locked?r/.74:r,3,tint,.86)
      if(locked){
        pose.scale.setScalar(r)
        pose.rotation.y=yaw+elapsed*.37
        state.setRGB(sat(ch.barrierHp/Math.max(1,ch.barrierMaxHp)),sat((ch.flash||0)*6),0)
        dome.put(pose,state)
        continue
      }
      const a=elapsed*2.7+(ch.id||0)
      pose.position.set(x,1.37+Math.sin(a)*.11,z)
      pose.rotation.y=a
      pose.scale.set(.15,.23,.15)
      beacons.put(pose,tint)
      for(let i=0;i<4;i++){
        const angle=i*TAU/4+a*.45
        const rise=(elapsed*.72+i/4)%1
        const size=.069*Math.sin(Math.PI*rise)
        pose.position.set(x+Math.sin(angle)*.58,.43+rise*1.14,z+Math.cos(angle)*.58)
        pose.scale.set(size*.45,size*1.54,size*.45)
        beacons.put(pose,tint)
      }
    }
    for(const batch of all)batch.flush()
    dome.flush()
    beacons.flush()
    markers.flush(elapsed)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(root)
  }
  return {sync,dispose}
}
