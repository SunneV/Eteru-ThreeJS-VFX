import * as T from 'three'
import {wingSkeleton} from '../../combat/wingSkeleton.js'
import {fireMaterial} from './fire.js'
import {uploadPrefix} from '../../combat/uploads.js'

// Combat's wrist and primaries drive a fan of burning vanes. The shell
// closes at rest and opens on the shield's offensive beat.
export function solarWings(torso){
  const count=14
  const geo=new T.CylinderGeometry(.015,1,1,6,9,true)
  const mat=fireMaterial(),matrix=new T.Matrix4(),tint=new T.Color()
  const back=new T.Group()
  back.name='Dawn Sentinel wings'
  back.position.set(0,.847,-.14)
  torso.add(back)
  const wings=[-1,1].map(side=>{
    const mesh=new T.InstancedMesh(geo,mat,count)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.scale.x=side
    back.add(mesh)
    for(let i=0;i<count;i++)mesh.setColorAt(i,tint.setRGB((i*.618)%1,0,0))
    return {mesh,bones:wingSkeleton(mesh,side<0?'left':'right')}
  })
  const a=new T.Vector3(),b=new T.Vector3(),x=new T.Vector3(),z=new T.Vector3()
  const pose={open:1,rise:1,hang:0,fold:0,burst:0,land:0,incidence:.19}
  return (time,flare,air,lod)=>{
    back.visible=!air
    if(air)return
    mat.uniforms.uTime.value=time
    mat.uniforms.uPower.value=flare
    pose.hang=.072+.051*Math.sin(time*2.15)
    pose.fold=.19*(1-flare)
    pose.burst=flare*.63
    back.scale.setScalar(.227+.073*flare)
    for(let j=0;j<wings.length;j++){
      const {mesh,bones}=wings[j]
      bones.pose(pose,'falcon',j)
      const n=mesh.count=lod===0?8:count
      for(let i=0;i<n;i++){
        const s=i/(n-1),curve=Math.sin(s*1.42)
        const weight=.082+.59*s
        bones.skin(a.set(.12+1.32*s,.02+.83*curve,-.11*s),weight)
        bones.skin(b.set(.81+2.7*curve,-.79+1.62*s+1.28*s**4,-.23-.39*s),weight+.28)
        const length=b.sub(a).length()
        b.multiplyScalar(1/length)
        x.set(b.y,-b.x,0).normalize()
        z.crossVectors(x,b)
        const width=(.42-.184*s)*(lod===0?1.32:1)
        matrix.makeBasis(x.multiplyScalar(width),b.multiplyScalar(length),z.multiplyScalar(.139)).setPosition(a)
        mesh.setMatrixAt(i,matrix)
      }
      uploadPrefix(mesh.instanceMatrix,n)
    }
  }
}
