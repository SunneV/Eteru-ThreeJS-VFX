import {Box3,Vector3} from 'three'

const pt=new Vector3()
export function geometryEncoder(plan){
  const bounds=new Box3(),box=new Box3()
  const frameSize=plan.total*10+16
  const indexBytes=plan.layers.reduce((n,a)=>n+a.faces.byteLength,0)
  function encode(positions,rgba,first){
    const prefix=first?indexBytes:0
    const frame=new Uint8Array(prefix+frameSize)
    const view=new DataView(frame.buffer)
    if(first){
      let j=0
      for(const layer of plan.layers)for(const id of layer.faces){
        view.setUint16(j,id,true)
        j+=2
      }
    }
    box.makeEmpty()
    for(let i=0;i<plan.total;i++)if(rgba[i*4+3]){
      pt.fromArray(positions,i*3)
      if(Number.isFinite(pt.x+pt.y+pt.z))box.expandByPoint(pt)
      else rgba[i*4+3]=0
    }
    if(!box.isEmpty())bounds.union(box)
    else box.expandByPoint(pt.set(0,0,0))
    const {x,y,z}=box.min
    const d=Math.max(.00001,box.max.x-x,box.max.y-y,box.max.z-z)/65535
    for(const [i,v] of [x,y,z,d].entries())view.setFloat32(prefix+i*4,v,true)
    const colors=new Uint32Array(rgba.buffer,rgba.byteOffset,plan.total)
    for(let i=0,j=prefix+16;i<plan.total;i++,j+=10){
      if(!Number.isFinite(positions[3*i]+positions[3*i+1]+positions[3*i+2]))continue
      view.setUint16(j,Math.max(0,Math.min(65535,Math.round((positions[3*i]-x)/d))),true)
      view.setUint16(j+2,Math.max(0,Math.min(65535,Math.round((positions[3*i+1]-y)/d))),true)
      view.setUint16(j+4,Math.max(0,Math.min(65535,Math.round((positions[3*i+2]-z)/d))),true)
      view.setUint32(j+6,colors[i],true)
    }
    return frame
  }
  function finish(){
    if(bounds.isEmpty())throw Error('No visible vertices in this range')
    const {x,y,z}=bounds.getSize(pt)
    const span=Math.max(.001,x,y,z)*1.025
    return {box:{center:bounds.getCenter(pt).toArray(),span},indexBytes,frameSize}
  }
  return {encode,finish}
}
