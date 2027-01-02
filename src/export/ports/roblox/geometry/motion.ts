export const MAX_BYTES=48*1024*1024

// Reserve one byte per frame for every possible disjoint triangle island.
// The two length words cover one island plus one layer header per island.
export const motionCost=frames=>(4+2*Math.ceil(frames/2))/3

// A cut after k is legal iff no triangle has vertices on both sides.
// Unreferenced vertices never need an interval of their own.
function spans(indices,n){
  const ends=new Uint16Array(n)
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    const lo=Math.min(a,b,c),hi=Math.max(a,b,c)
    ends[lo]=Math.max(ends[lo],hi+1)
  }
  const ranges=[]
  let start=0,end=0
  for(let i=0;i<n;i++){
    end=Math.max(end,ends[i])
    if(i+1===end&&end-start>=3){
      ranges.push(end)
      start=end
    }
  }
  if(!ranges.length)ranges.push(n)
  ranges[ranges.length-1]=n
  return ranges
}

export function occupancy(plan){
  const ends=[]
  let base=0
  for(const {faces,spec} of plan.layers){
    for(const n of spans(faces,spec.vertices))ends.push(base+n)
    base+=spec.vertices
  }
  return rgba=>{
    let used=0,start=0
    for(const end of ends){
      for(let j=start*4+3;j<end*4;j+=4)if(rgba[j]){
        used+=end-start
        break
      }
      start=end
    }
    return used
  }
}

function frame(data){
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength)
  return {data,view,x:view.getFloat32(0,true),y:view.getFloat32(4,true),z:view.getFloat32(8,true),step:view.getFloat32(12,true)}
}

function active(a,start,end){
  for(let j=start+9;j<end;j+=10)if(a.data[j])return true
  return false
}

// A transparent corner contributes to the area of its visible neighbours.
// Time must advance identically at all three corners, even on a cutout.
function continuous(a,b,start,end,limit){
  const vx=b.x-a.x,vy=b.y-a.y,vz=b.z-a.z
  const p=a.view,q=b.view,u=a.step,v=b.step
  let peak=0
  for(let j=start;j<end;j+=10){
    const dx=vx+q.getUint16(j,true)*v-p.getUint16(j,true)*u
    const dy=vy+q.getUint16(j+2,true)*v-p.getUint16(j+2,true)*u
    const dz=vz+q.getUint16(j+4,true)*v-p.getUint16(j+4,true)*u
    const distance=dx*dx+dy*dy+dz*dz
    if(distance>=limit)return false
    peak=Math.max(peak,distance)
  }
  // Suppress sub-quantization jitter of otherwise stationary geometry.
  return peak>4*Math.max(u*u,v*v)
}

export function motionRanges(indices,layer,poses,alphaOffset,span){
  const rows=poses.map(frame)
  const limit=(.15*span)**2,words=Math.ceil(rows.length/2)
  const output=[0]
  let start=alphaOffset-9,previous=0
  for(const last of spans(indices,layer.vertices)){
    const end=alphaOffset-9+10*last
    const flags=new Uint8Array(rows.length)
    for(let i=0;i<rows.length;i++){
      if(!active(rows[i],start,end))continue
      flags[i]=1
      if(i&&flags[i-1]&&continuous(rows[i-1],rows[i],start,end,limit)){
        flags[i-1]|=2
        flags[i]|=4
      }
    }
    let same=previous!==0
    for(let i=0;same&&i<words;i++)
      same=output[previous+1+i]===(flags[2*i]|(flags[2*i+1]<<8))
    if(same)output[previous]=last
    else{
      output[0]++
      previous=output.length
      output.push(last)
      for(let i=0;i<words;i++)output.push(flags[2*i]|(flags[2*i+1]<<8))
    }
    start=end
  }
  return Uint16Array.from(output)
}
