import {buildGeometry} from '../core/geometry/attributes.js'

// Reserve consecutive vertices for each primitive. The layout determines the
// order of Three attributes. finish() copies only the used prefix, preserving
// Float32BufferAttribute and Three's 16/32-bit index selection.
export function scoreBatch(layout:Record<string,number>){
  const attributes=Object.entries(layout)
  const data:Record<string,Float32Array>={},index=[]
  let count=0,capacity=0

  function reserve(length){
    const first=count
    count+=length
    if(count>capacity){
      capacity=Math.max(256,capacity*2,count)
      for(const [name,width] of attributes){
        const next=new Float32Array(capacity*width)
        if(first)next.set(data[name].subarray(0,first*width))
        data[name]=next
      }
    }
    return first
  }

  function finish(){
    const specs={}
    for(const [name,width] of attributes){
      specs[name]=[data[name]?.subarray(0,count*width)??[],width]
      data[name]=null
    }
    const geometry=buildGeometry(specs,index)
    // A caller can retain a tool or a curve after creation. Its temporary
    // buffers do not belong to the immutable mesh used for playback.
    count=capacity=index.length=0
    return geometry
  }
  return {data,index,reserve,finish,get count(){return count}}
}

export function set3(buffer,vertex,x,y,z){
  const base=3*vertex
  buffer[base]=x
  buffer[base+1]=y
  buffer[base+2]=z
}

export function set4(buffer,vertex,x,y,z,w){
  const base=4*vertex
  buffer[base]=x
  buffer[base+1]=y
  buffer[base+2]=z
  buffer[base+3]=w
}
