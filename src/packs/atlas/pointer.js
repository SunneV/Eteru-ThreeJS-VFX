import {Matrix4,Plane,Raycaster,Vector3} from 'three'

// Record input in effect time. Pausing replaces the current sample, and
// seeking backwards discards future gestures instead of replaying them.
export function pointerTrack(group,frame,ground){
  const plane=new Plane(ground?new Vector3(0,1,0):new Vector3(0,0,1),0)
  const inverse=new Matrix4(),ray=new Raycaster(),point=new Vector3()
  let cursor=null,time=0
  const samples=[]
  group.userData.aimRay=(camera,ndc)=>{
    cursor=null
    if(!ndc)return
    group.updateWorldMatrix(true,false)
    ray.setFromCamera(ndc,camera)
    ray.ray.applyMatrix4(inverse.copy(group.matrixWorld).invert())
    if(!ray.ray.intersectPlane(plane,point))return
    cursor=point.clone().clampScalar(-3.2,3.2)
    cursor.y=Math.max(0,cursor.y)
  }
  frame.history=age=>{
    const t=time-age
    let lo=0,hi=samples.length
    while(lo<hi){
      const mid=(lo+hi)>>1
      if(samples[mid].t<=t)lo=mid+1
      else hi=mid
    }
    const a=samples[lo-1],b=samples[lo]
    if(!a?.point||!b?.point)return a?.point??null
    return a.point.clone().lerp(b.point,(t-a.t)/(b.t-a.t))
  }
  return seconds=>{
    if(seconds<time)samples.length=0
    time=seconds
    if(samples.length&&time-samples.at(-1).t<.005)samples.pop()
    while(samples.length>512||samples[0]?.t<time-2.6)samples.shift()
    if(cursor||samples.length)samples.push({t:time,point:cursor})
    frame.pointer=cursor
  }
}
