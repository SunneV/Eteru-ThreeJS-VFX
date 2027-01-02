import {Vector3} from 'three'
import {clamp,smooth} from './load.js'
import {falling} from './flight.js'

function ribbons(plant,items){
  const air=plant.group.getObjectByName('Air')
  if(!air||!plant.ribbons)return
  const {position,part,uv}=air.geometry.attributes,{gain,ripple,light,glow}=air.material.uniforms
  const color=light.value.clone().lerp(glow.value,.42)
  for(let i=0;i<position.count-1;i+=2){
    const type=part.getY(i)
    if(type===1)continue
    const id=part.getX(i),t=uv.getX(i)
    if(t!==0&&t!==1&&(i/2)%2)continue
    const top=new Vector3().fromBufferAttribute(position,i)
    const bottom=new Vector3().fromBufferAttribute(position,i+1)
    const mid=top.clone().lerp(bottom,.5),span=top.sub(mid)
    const r=Math.max(1e-6,span.length()*.22)
    items.push({kind:t===0?3:4,color,r,sample(b,o){
      const phase=b.time*.1,delta=t-((phase*4-.52-id*.16+1)%1)
      const pulse=smooth(-.62,-.08,delta)*(1-smooth(0,.20,delta))
      const packet=type?.28*smooth(2.9,4,b.time)*(1-smooth(6.6,8.2,b.time)):
        pulse*gain.value.y*b.gust*(id===1?gain.value.w:1)
      const extent=.22*clamp(packet*plant.ribbons*b.wind)
      const wave=type?0:Math.sin(t*9-phase*12*Math.PI+id*2)*ripple.value
      o.p.set(b.x*mid.x-b.z*mid.z,mid.y+wave,b.z*mid.x+b.x*mid.z)
      o.u.set(b.x*span.x-b.z*span.z,span.y,b.z*span.x+b.x*span.z).multiplyScalar(extent)
      o.v.set(0,0,0)
      return true
    }})
  }
}

function frame(items,pose,step){
  const out={p:new Vector3(),u:new Vector3(),v:new Vector3()}
  const bytes=new Uint8Array(2+14*items.length),view=new DataView(bytes.buffer)
  let at=2
  for(const [i,{sample,r}] of items.entries()){
    if(!sample(pose,out))continue
    view.setUint16(at,i+1,true)
    for(let k=0;k<3;k++){
      const n=Math.round(out.p.getComponent(k)/step)
      if(!Number.isFinite(n)||Math.abs(n)>32767)throw Error('Plant drift exceeds local bounds')
      view.setInt16(at+2+2*k,n,true)
      view.setInt8(at+8+k,Math.round(out.u.getComponent(k)*127/r))
      view.setInt8(at+11+k,Math.round(out.v.getComponent(k)*127/r))
    }
    at+=14
  }
  view.setUint16(0,(at-2)/14,true)
  return bytes.subarray(0,at)
}

// Store only airborne instances per key. A folded leaf needs its centre
// and two rotating axes, regardless of the number of vertices on the blade.
export function drift(plant,poses,spec){
  const items=falling(plant)
  if(poses.some(b=>b.wind))ribbons(plant,items)
  if(!items.length)return null
  const step=Math.max(plant.height*3.2,plant.reach*3,plant.legacy?12:0)/32760
  const layout=new Uint8Array(items.length*8),view=new DataView(layout.buffer)
  let vertices=2,triangles=0
  for(const [i,{kind,color,r}] of items.entries()){
    layout[i*8]=kind
    vertices+=kind===0?6:kind<3?4:2
    triangles+=kind===3?0:kind===4?2:4
    for(let k=0;k<3;k++)layout[i*8+1+k]=Math.round(255*clamp(color.getComponent(k)*1.12))
    view.setFloat32(i*8+4,r/127,true)
  }
  const frames=Math.min(240,poses.length-1)
  const sequence=[layout]
  for(let i=0;i<=frames;i++){
    const pose=i===frames?poses.at(-1):frames===spec.frames?poses[i]:plant.update(spec.start+spec.duration*i/frames)
    sequence.push(frame(items,pose,step))
  }
  const bytes=sequence.reduce((n,f)=>n+f.length,0)
  const info={items:items.length,frames,vertices,triangles,bytes,step,elevation:plant.elevation,
    dimensions:plant.dimensions.toArray()}
  return {info,sequence}
}
