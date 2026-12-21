import * as T from 'three'
import {createBatch,createModel} from '../enemies/batch.js'
import {gold,ink,ornament,pair} from './finery.js'

const {sin,cos,PI}=Math

// One bolt curls between the actual spear prongs. Two smaller forks
// travel around the hilt on high detail. The tip position is never sampled
// from last frame, even when the character is turning into a thrust.
export function storm({rig}){
  const spear=rig.group.getObjectByName('weapon_spear')
  const batch=createBatch(spear,'Storm circuit',new T.CylinderGeometry(.66,1,1,4),20,new T.MeshBasicMaterial())
  const pose=new T.Object3D(),up=new T.Vector3(0,1,0),point=new T.Vector3()
  const a=new T.Vector3(),b=new T.Vector3(),tint=new T.Color()
  function segment(thickness){
    point.subVectors(b,a)
    pose.scale.set(thickness,point.length()*1.14,thickness)
    pose.quaternion.setFromUnitVectors(up,point.normalize())
    pose.position.lerpVectors(a,b,.5)
    batch.put(pose,tint)
    a.copy(b)
  }
  return (time,flare,air,lod)=>{
    const pulse=.44+.28*sin(time*9.38)+.12*sin(time*23)+.55*flare
    tint.setRGB(.63+pulse,1.52+pulse,3.54)
    a.set(-.144,.02,1.535)
    for(let i=1;i<=8;i++){
      const u=i/8,h=sin(u*PI)
      b.set(-.144+.288*u,.02+h*.061*cos(time*11+i*2.7),1.535+h*(.131+.062*pulse+.079*sin(time*19+i*4.37)))
      segment(.012+.006*pulse)
    }
    if(lod){
      tint.setRGB(.13,.5+pulse,2.77)
      for(const s of pair){
        const turn=time*4.47+s
        a.set(0,.02,1.31)
        for(let i=1;i<=6;i++){
          const angle=turn+i*1.012
          const reach=s*(.084+.032*pulse)*sin(i*PI/6)
          b.set(reach*cos(angle),.02+reach*sin(angle),1.31-.13*i)
          segment(.008)
        }
      }
    }
    batch.flush()
  }
}

export function hive({torso}){
  const model=createModel()
  model.part(new T.SphereGeometry(1,10,8),gold,0,0,0,.056,.055,.086)
  model.part(new T.CylinderGeometry(.057,.057,.032,10),ink,0,0,-.013,1,1,1,PI/2)
  model.part(new T.SphereGeometry(.041,9,6),ink,0,.009,.061)
  for(const s of pair)model.part(new T.SphereGeometry(.013,7,5),0xfff9c5,s*.026,.022,.092)
  const bodies=createBatch(torso,'Amber messengers',model.build(),3,new T.MeshBasicMaterial({vertexColors:true}))
  const wings=createBatch(torso,'Honeyglass wings',new T.SphereGeometry(1,10,5),6,
    new T.MeshBasicMaterial({color:new T.Color(1.89,1.49,.62),transparent:true,opacity:.83,depthWrite:false}))
  const pose=new T.Object3D(),q=new T.Quaternion(),offset=new T.Vector3(),axis=new T.Vector3(0,1,0)
  return (time,flare,air,lod)=>{
    for(let i=0;i<1+lod;i++){
      const a=time*(2.89+.14*i)+i*2.094
      const x=.612*sin(a),z=.406*sin(a*2)
      const yaw=Math.atan2(.612*cos(a),.812*cos(a*2))
      const y=1.36+.133*i+.129*cos(a*2)+.052*sin(time*13+i)
      const size=.87+.21*cos(a-.2)+.26*flare
      q.setFromAxisAngle(axis,yaw)
      pose.position.set(x,y,z)
      pose.rotation.set(0,yaw,.24*sin(a),'YXZ')
      pose.scale.setScalar(size)
      bodies.put(pose)
      for(const s of pair){
        const beat=.49+.47*sin(time*47+i)
        offset.set(s*.073*size,.039+.041*beat,0).applyQuaternion(q)
        pose.position.set(x,y,z).add(offset)
        pose.rotation.set(.33,yaw,s*beat,'YXZ')
        pose.scale.set(.077*size,.009*size,.032*size)
        wings.put(pose)
      }
    }
    bodies.flush()
    wings.flush()
  }
}

export function twinMoons({torso,outfit}){
  const slices=pair.map(s=>{
    const m=ornament(torso,'Lunar escort',outfit)
    m.moon(m.glow,0,0,0,.113,s*.51)
    m.gem(gold,.029,0,0,.023,.042,.023)
    return m.build()
  })
  return (time,flare)=>{
    for(let i=0;i<2;i++){
      const a=PI*i+time*2.36
      const r=.446+.13*flare
      const moon=slices[i]
      moon.position.set(r*cos(a),.614+.19*cos(a)+.11*flare,r*sin(a))
      moon.rotation.set(-.29,-a+1.57,.48*sin(a))
    }
  }
}

export function star({rig}){
  const blade=rig.group.getObjectByName('shinobi_inlay')
  blade.position.set(0,.027,.293)
  blade.scale.setScalar(.326)
  return (time,flare)=>{
    blade.rotation.set(1.12+.08*cos(time*3),time*2.7+flare*1.86,.25,'XZY')
  }
}
