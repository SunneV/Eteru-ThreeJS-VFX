import * as T from 'three'
import {lcg} from '../core/rng.js'

// Actor-local phase is shared by the CPU surface sampler and the material.
// Fine ridges break up the luminous contour without swimming over the rig.
const edge=(p,axis)=>p.dot(axis)+.043*Math.sin(13*p.x+7*p.y-9*p.z)
  +.022*Math.sin(19*p.z-27*p.y)+.014*Math.sin(34*p.x-17*p.z+8*p.y)
export const cutShader=`
  varying vec3 vSurface;
  uniform vec4 uCutPlane;
  uniform vec3 uCutHue;
  float cutEdge(vec3 p){
    return dot(uCutPlane.xyz,p)+.043*sin(13.*p.x+7.*p.y-9.*p.z)
      +.022*sin(19.*p.z-27.*p.y)+.014*sin(34.*p.x-17.*p.z+8.*p.y);
  }
`

// A single deterministic area distribution on the undissolved actor.
// Store triangle indices, not frozen vertices: the cape deforms in place.
function triangles(root){
  const inv=new T.Matrix4().copy(root.matrixWorld).invert(),matrix=new T.Matrix4()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const batches=[]
  let total=0
  root.traverseVisible(mesh=>{
    if(!mesh.isMesh||mesh.material.side===T.BackSide||mesh.name.startsWith('dummy_shadow'))return
    const {index,attributes:{position}}=mesh.geometry
    const count=Math.floor((index??position).count/3)
    const cumulative=new Float64Array(count)
    matrix.multiplyMatrices(inv,mesh.matrixWorld)
    const read=(out,i)=>out.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(matrix)
    for(let i=0;i<count;i++){
      read(a,3*i);read(b,3*i+1);read(c,3*i+2)
      total+=b.sub(a).cross(c.sub(a)).length()
      cumulative[i]=total
    }
    if(count)batches.push({mesh,cumulative,total})
  })
  return {batches,total}
}

export function sampleSurface(root,count,seed){
  root.updateWorldMatrix(true,true)
  const {batches,total}=triangles(root)
  const random=lcg(seed)
  const grouped=new Map()
  for(let i=0;i<count;i++){
    const area=random()*total
    const {mesh,cumulative}=batches.find(b=>b.total>area)
    let lo=0,hi=cumulative.length-1
    while(lo<hi){
      const mid=(lo+hi)>>1
      if(cumulative[mid]>area)hi=mid
      else lo=mid+1
    }
    const idx=mesh.geometry.index
    const at=k=>idx?idx.getX(3*lo+k):3*lo+k
    const s=Math.sqrt(random()),v=random()*s
    if(!grouped.has(mesh))grouped.set(mesh,[])
    grouped.get(mesh).push({i,a:at(0),b:at(1),c:at(2),u:1-s,v,w:s-v})
  }
  return grouped
}

function limits(root,axis){
  const inv=new T.Matrix4().copy(root.matrixWorld).invert(),m=new T.Matrix4(),v=new T.Vector3()
  let low=Infinity,high=-Infinity
  root.traverseVisible(mesh=>{
    if(!mesh.isMesh||mesh.name.startsWith('dummy_shadow'))return
    m.multiplyMatrices(inv,mesh.matrixWorld)
    const a=mesh.geometry.attributes.position
    for(let i=0;i<a.count;i++){
      const d=v.fromBufferAttribute(a,i).applyMatrix4(m).dot(axis)
      low=Math.min(low,d)
      high=Math.max(high,d)
    }
  })
  return [low-.13,high+.13]
}

// Bake the crossing, once per authored pose. The two sides of the jump
// never interpolate through empty space. A random seek only selects a buffer.
export function bakeCut(rig,samples,count,pose){
  const root=rig.group,inv=new T.Matrix4(),matrix=new T.Matrix4()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),local=new T.Vector3()
  const prior=Array.from({length:count},()=>new T.Vector3())
  const previous=new Float32Array(count)
  const anchors=new Float32Array(count*8)
  const planes=[]
  for(const side of [0,1]){
    const begin=side?.58:.14
    pose(begin+.14)
    root.updateWorldMatrix(true,true)
    inv.copy(root.matrixWorld).invert()
    const axis=new T.Vector3().setFromMatrixPosition(rig.sockets.weapon_tip.matrixWorld).applyMatrix4(inv)
    axis.y-=.91
    if(axis.length()<.05)axis.set(-.35,1,.3)
    axis.normalize()
    const [low,high]=limits(root,axis)
    // Keep an identical orientation and range on CPU and GPU.
    const plane=new T.Vector4(axis.x,axis.y,axis.z,0)
    const planeAt=u=>plane.setW(T.MathUtils.lerp(low,high,side?u:1-u))
    const steps=6
    for(let j=0;j<=steps;j++){
      const f=j/steps
      pose(begin+.28*f)
      root.updateWorldMatrix(true,true)
      inv.copy(root.matrixWorld).invert()
      const threshold=planeAt(f).w
      for(const [mesh,points] of samples){
        const position=mesh.geometry.attributes.position
        matrix.multiplyMatrices(inv,mesh.matrixWorld)
        for(const {i,a:ia,b:ib,c:ic,u,v,w} of points){
          const k=(side*count+i)*4
          if(anchors[k+3])continue
          a.fromBufferAttribute(position,ia);b.fromBufferAttribute(position,ib);c.fromBufferAttribute(position,ic)
          local.copy(a).multiplyScalar(u).addScaledVector(b,v).addScaledVector(c,w).applyMatrix4(matrix)
          const gap=(edge(local,axis)-threshold)*(side?-1:1)
          local.applyMatrix4(root.matrix)
          if(j&&(gap>=0||j===steps)){
            const ratio=gap<=0?1:T.MathUtils.clamp(-previous[i]/(gap-previous[i]),0,1)
            prior[i].lerp(local,ratio).toArray(anchors,k)
            anchors[k+3]=begin+.28*(j-1+ratio)/steps
          }else{
            prior[i].copy(local)
            previous[i]=gap
          }
        }
      }
    }
    planes.push(planeAt)
  }
  return {anchors,planes}
}
