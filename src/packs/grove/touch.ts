import {createHover} from './hover.js'
import {Matrix4,Raycaster,Vector2,Vector3,Vector4} from 'three'
import {TOUCHES} from './shaders.js'

// Push of a hand, or of anything else that has a position. A plant answers
// like a damped spring: the crown keeps the last second of contact at a few
// ages, each weighted by the impulse response of the spring. It yields within
// a tenth of a second, follows the contact and swings back past its rest pose.
const AGES=[.05,.15,.28,.44,.64,.9],SPANS=[.10,.11,.145,.18,.23,.29]
const DECAY=3.1,RATE=8.2
const response=AGES.map((age,i)=>SPANS[i]*Math.exp(-DECAY*age)*Math.sin(RATE*age))
const total=response.reduce((sum,w)=>sum+Math.max(0,w),0)
const WEIGHTS=response.map(w=>w/total)
const KEEP=1.4,LIMIT=256

export function createTouch(group,plant,strength){
  const {lobes}=plant
  const touch=Array.from({length:TOUCHES},()=>new Vector4()),shove=Array.from({length:TOUCHES},()=>new Vector4())
  const inverse=new Matrix4(),ray=new Raycaster(),ndc=new Vector2(),a=new Vector3(),b=new Vector3()
  const hover=createHover(plant,strength,touch[0],shove[0])
  const samples=[]
  let pointing=false
  let held=null,time=0
  const width=lobes.reduce((most,l)=>Math.max(most,l[3]),0)

  // First crown surface under the cursor, in the space of the plant.
  function hit({origin,direction}){
    let near=Infinity
    for(const [x,y,z,rx,ry,rz] of lobes){
      a.set((origin.x-x)/rx,(origin.y-y)/ry,(origin.z-z)/rz)
      b.set(direction.x/rx,direction.y/ry,direction.z/rz)
      const q=b.dot(b),p=a.dot(b),d=p*p-q*(a.dot(a)-1)
      if(d>=0){const t=(-p-Math.sqrt(d))/q;if(t>0&&t<near)near=t}
    }
    return near<Infinity?origin.clone().addScaledVector(direction,near):null
  }
  group.userData.aimRay=(camera,at)=>{
    if(!pointing){
      samples.length=0
      for(const row of [...touch,...shove])row.set(0,0,0,0)
      pointing=true
    }
    held=null
    if(!at)return
    group.updateWorldMatrix(true,false)
    ray.setFromCamera(ndc.copy(at),camera)
    ray.ray.applyMatrix4(inverse.copy(group.matrixWorld).invert())
    const point=hit(ray.ray)
    if(point)held={point,way:ray.ray.direction.clone()}
  }
  // A body at [x, y, z] with a radius, given in the space of the plant.
  group.userData.pressAt=body=>{
    if(pointing){pointing=false;hover.reset()}
    held=body?{point:new Vector3(...body.at),way:new Vector3(...(body.way??[0,0,0])),radius:body.radius??width*.8}:null
  }
  function past(at){
    for(let i=samples.length-1;i>=0;i--)if(samples[i].time<=at)return samples[i].held
    return null
  }
  function sample(seconds){
    if(pointing)return hover.follow(seconds,held)
    if(seconds<time)samples.length=0
    time=seconds
    if(samples.length&&time-samples[samples.length-1].time<.004)samples.pop()
    if(held||samples.length)samples.push({time,held})
    while(samples.length&&(samples.length>LIMIT||samples[0].time<time-KEEP))samples.shift()
    if(samples.length&&samples.every(s=>!s.held))samples.length=0
    for(let i=0;i<TOUCHES;i++){
      const then=samples.length?past(time-AGES[i]):null
      if(!then){touch[i].set(0,0,0,0);shove[i].set(0,0,0,0);continue}
      const before=past(time-AGES[i]-.08),power=strength*WEIGHTS[i]
      touch[i].set(then.point.x,then.point.y,then.point.z,then.radius)
      a.copy(then.way).multiplyScalar(.34)
      if(before)a.add(b.copy(then.point).sub(before.point).multiplyScalar(1.1).clampLength(0,.6))
      shove[i].set(a.x*power,a.y*power,a.z*power,.16*power)
    }
  }
  return {touch,shove,sample}
}
