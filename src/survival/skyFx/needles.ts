import * as T from 'three'
import {smooth,sat} from '../../combat/math.js'
import {uploadPrefix} from '../../combat/uploads.js'
import {prismFacets} from '../../packs/prism/facets.js'
import {MAX_NEEDLES} from '../arena.js'
import {WEAPONS} from '../data.js'
import {needleHeight} from '../projectiles.js'
import {needleLight} from './lines.js'

const starlight=new T.Color(WEAPONS.needles.accent)
const opal=new T.Color(0xe4f6ff),sun=new T.Color(0xffcb69)
const forward=new T.Vector3(0,0,1)
const impactHeight=needleHeight(1,1)

function crystals(parent){
  const facets=prismFacets(true)
  facets.foil(0,[0,0,-1],[0,0,.81],.59,1)
  facets.node(0,[0,0,-.52],.53,1)
  const geometry=facets.finish()
  const {clockFace,position}=geometry.attributes
  const colors=new T.BufferAttribute(new Float32Array(position.count*3),3)
  const dark=new T.Color(0x273bba),shade=new T.Color()
  for(let i=0;i<position.count;i++){
    const tone=clockFace.getW(i)
    shade.copy(dark).lerp(starlight,tone*tone).lerp(opal,smooth((position.getZ(i)-.12)/.73))
    shade.multiplyScalar(.72+tone*1.36)
    colors.setXYZ(i,shade.r,shade.g,shade.b)
  }
  geometry.setAttribute('color',colors)
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false})
  const mesh=new T.InstancedMesh(geometry,mat,MAX_NEEDLES)
  mesh.name='Shard Halo'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,opal)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  return mesh
}

export function shardHalo(parent,emit){
  const mesh=crystals(parent)
  const rays=needleLight(parent,starlight)
  const head=new T.Vector3(),aim=new T.Vector3(),target=new T.Vector3()
  const tail=new T.Vector3(),knee=new T.Vector3(),v=new T.Vector3(),at=new T.Vector3()
  const scale=new T.Vector3(),matrix=new T.Matrix4(),tint=new T.Color()
  const rotation=new T.Quaternion(),turn=new T.Quaternion()
  const locks=new Set()

  function afterglow(s,age,lod){
    const from=Math.max(0,age-.095-.04*lod)
    const span=age-from
    if(span<.001)return
    const width=s.radius*(s.profile.evolved?1.26:1)
    tail.set(s.x-s.vx*span,needleHeight(from,s.fall),s.z-s.vz*span)
    if(age>s.fall&&from<s.fall){
      const dt=age-s.fall
      knee.set(s.x-s.vx*dt,s.y,s.z-s.vz*dt)
      rays.strand(head,knee,width,1,1,0,dt/span)
      rays.strand(knee,tail,width,1,1,dt/span,1)
    }else rays.strand(head,tail,width,1,1)
  }

  return (run,lod)=>{
    const n=Math.min(MAX_NEEDLES,run.needles.length)
    for(let i=0;i<n;i++){
      const s=run.needles[i],p=s.profile
      head.set(s.x,s.y,s.z)
      const flying=s.launched,age=s.age-s.delay
      const charged=smooth(s.age/p.windup)
      const flash=1-sat(Math.abs(age)*10)
      const lock=!flying&&s.target&&!(s.target.hp<=0)&&!s.target.barrierBroken
      const dx=Math.sin(s.angle),dz=Math.cos(s.angle)
      if(flying){
        aim.set(s.vx,(needleHeight(age+.01,s.fall)-s.y)*100,s.vz).normalize()
        afterglow(s,age,lod)
      }else if(lock){
        target.set(s.target.x,impactHeight,s.target.z)
        aim.subVectors(target,head).normalize()
        if(charged>.5&&!locks.has(s.target)){
          const glow=(charged-.5)*(.46+flash*.33)
          rays.strand(head,target,.056,glow,0)
          locks.add(s.target)
        }
      }else aim.set(dx,-.58,dz).normalize()
      turn.setFromUnitVectors(forward,aim)
      rotation.setFromUnitVectors(forward,v.set(dx*.23,1,dz*.23).normalize())
        .slerp(turn,smooth(1+age/.19))
      turn.setFromAxisAngle(forward,s.angle+run.elapsed*4)
      rotation.multiply(turn)
      const spacing=1/(1+.023*Math.max(0,p.count-5))
      const radius=s.radius*(.06+.94*charged)*(p.evolved?1.07:1)*spacing
      scale.set(radius,radius,radius*(3.25+flash*.72))
      mesh.setMatrixAt(i,matrix.compose(head,rotation,scale))
      tint.setScalar(.85+.24*charged+.77*flash)
      mesh.setColorAt(i,tint)
      if(lod||!flying)rays.strand(head,head,radius*(2.94+flash),(.63+flash)*spacing,2)
      if(!lod)continue
      if(!flying&&charged<1){
        tail.set(run.x,s.base,run.z).lerp(head,.48)
        rays.strand(head,tail,radius,.35*Math.sin(charged*Math.PI),1)
      }
      const marks=(flying?1:lod+1)+(p.evolved?2:0)
      for(let j=0;j<marks;j++){
        const a=s.angle+run.elapsed*7+j*2.39996
        v.set(Math.sin(a),Math.cos(a),.13).applyQuaternion(rotation)
        at.copy(head).addScaledVector(v,radius*(1.55+.45*Math.sin(a)))
        v.copy(forward).applyQuaternion(rotation)
        emit(at,v,radius*.123,radius*(flying?1.45:.61),p.evolved&&j%2?sun:starlight,1.66+flash)
      }
    }
    locks.clear()
    mesh.count=n
    mesh.visible=n>0
    uploadPrefix(mesh.instanceMatrix,n)
    uploadPrefix(mesh.instanceColor,n)
    rays.flush()
  }
}
