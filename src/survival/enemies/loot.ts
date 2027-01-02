import {shuriken} from '../shuriken.js'
import * as T from 'three'
import {MAX_BLADES,MAX_PICKUPS,TAU} from '../arena.js'
import {PICKUP_CATEGORIES} from '../data.js'
import {createBatch,createModel} from './batch.js'
import {createMarkers} from './markers.js'

const gold=0xffd074
const white=new T.Color(1.45,1.45,1.45)
const quarter=Math.PI*.5

function coin(){
  const m=createModel()
  m.part(new T.CylinderGeometry(.89,.89,.26,16),0xb2aaa4,0,0,0,1,1,1,quarter)
  for(const s of [-1,1]){
    m.part(new T.TorusGeometry(.735,.11,4,12),white,0,0,s*.14)
    m.box(white,0,0,s*.16,.59,.59,.08,0,quarter*.5)
    m.box(0x9d8b72,0,0,s*.21,.24,.24,.06,0,quarter*.5)
  }
  return m.build()
}

function gem(){
  const m=createModel()
  m.part(new T.ConeGeometry(.68,1.16,6),0xeeeeff,0,-.32,0,1,1,1,Math.PI)
  m.part(new T.CylinderGeometry(.38,.68,.46,6),white,0,.49,0)
  m.part(new T.CylinderGeometry(.705,.705,.082,6),white,0,.26,0)
  return m.build()
}

function flask(){
  const m=createModel()
  m.part(new T.IcosahedronGeometry(.72,1),0x2ac786,0,-.11,0,1,1,.76)
  m.part(new T.CylinderGeometry(.31,.38,.38,8),0x75ffca,0,.55,0)
  m.part(new T.CylinderGeometry(.39,.39,.16,8),gold,0,.70,0)
  m.part(new T.CylinderGeometry(.27,.24,.24,7),0xb85b39,0,.84,0)
  m.box(white,0,-.08,.52,.71,.22,.11)
  m.box(white,0,-.08,.52,.22,.71,.11)
  return m.build()
}

function magnet(){
  const m=createModel()
  m.part(new T.TorusGeometry(.54,.235,5,11,Math.PI),0x56bfff,0,-.07,0,1,1,1,0,0,Math.PI)
  for(const s of [-1,1]){
    m.box(0x56bfff,.54*s,.16,0,.44,.49,.42)
    m.box(white,.54*s,.58,0,.44,.31,.42)
  }
  m.part(new T.OctahedronGeometry(.22),gold,0,.37,0)
  return m.build()
}

function seal(){
  const m=createModel()
  m.part(new T.TorusGeometry(.56,.13,5,12),gold,0,0,0)
  m.part(new T.OctahedronGeometry(1),0xff4831,0,0,0,.4,.66,.42)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    m.part(new T.OctahedronGeometry(1),i%2?gold:white,.73*Math.cos(a),.73*Math.sin(a),0,.27,.11,.08,0,0,a)
  }
  return m.build()
}

const build={coin,gem,heal_flask:flask,magnet_orb:magnet,ultima_seal:seal}

export function createLoot(root,view){
  const pose=new T.Object3D(),color=new T.Color()
  const markers=createMarkers(root,MAX_PICKUPS)
  const batches:Record<string,ReturnType<typeof createBatch>>={}
  const palette={}
  for(const category of Object.values(PICKUP_CATEGORIES)){
    for(const item of Object.values(category.items))palette[item.id]=new T.Color(item.color)
  }
  for(const [type,model] of Object.entries(build))batches[type]=createBatch(root,'Loot '+type,model(),MAX_PICKUPS)
  const all=Object.values(batches)
  return function syncPickups(pickups,t,offset=0,lod=2){
    for(const p of pickups){
      if(!view.visible(p.x,.43,p.z,p.radius+.35))continue
      const phase=p.phase||0
      const y=.38+Math.sin(t*4.8+phase)*.07
      const isCoin=p.category==='coin'
      const type=isCoin?'coin':p.pickupType.startsWith('xp_')?'gem':p.pickupType
      const special=type!=='gem'&&!isCoin
      pose.position.set(p.x,special?y+.16:y,p.z)
      pose.rotation.set(.27,special?.79+Math.sin(t*2.7+phase)*.52:phase+t*(isCoin?4.1:2.9),special?.12:0,'YXZ')
      pose.scale.setScalar(p.radius*(special?1.18:1))
      color.set(palette[p.pickupType]??p.color)
      if(special||lod>0)markers.put(p.x,p.z,p.radius*(special?2.4:1.55),special?3:2,color,special?.8:.43)
      if(!special)color.multiplyScalar(p.magnetized?2.8:1.83)
      const batch=batches[type]||batches.gem
      batch.put(pose,special?undefined:color)
    }
    for(const batch of all)batch.flush()
    markers.flush(t)
    return offset
  }
}

export function createBlades(root){
  const batch=createBatch(root,'Orbit shuriken',shuriken(),MAX_BLADES)
  const pose=new T.Object3D()
  const frost=new T.Color(.95,1,1),lilac=new T.Color(1.33,.68,1.16)
  return function syncOrbitBlades(list){
    for(const {angle,x,z,spin=0,size=1,inner} of list){
      const dx=Math.cos(angle),dz=Math.sin(angle)
      pose.position.set(x,.88,z)
      pose.rotation.set(.19*dz,-spin,-.19*dx,'ZXY')
      pose.scale.setScalar(size)
      batch.put(pose,inner?lilac:frost)
    }
    batch.flush()
  }
}
