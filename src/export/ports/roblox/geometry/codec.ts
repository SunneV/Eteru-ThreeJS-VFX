import {Box3,Vector3} from 'three'

const pt=new Vector3()

// Even a zero-alpha corner defines the silhouette and gradient of a
// translucent face. Include exactly one ring, never a dormant neighbour.
function includeEdges(layers,rgba,edges){
  edges.fill(0)
  let first=0
  for(const {faces,spec} of layers){
    if(!spec.solid)for(let i=0;i<faces.length;i+=3){
      const a=first+faces[i],b=first+faces[i+1],c=first+faces[i+2]
      const anchor=rgba[4*a+3]?a:rgba[4*b+3]?b:rgba[4*c+3]?c:-1
      if(anchor>=0)edges[a]=edges[b]=edges[c]=anchor+1
    }
    first+=spec.vertices
  }
}

export function geometryEncoder(plan){
  const bounds=new Box3(),box=new Box3()
  const edges=new Uint16Array(plan.total)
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
    for(let i=0;i<plan.total;i++){
      if(!Number.isFinite(positions[3*i]+positions[3*i+1]+positions[3*i+2]))rgba[i*4+3]=0
    }
    includeEdges(plan.layers,rgba,edges)
    for(let i=0;i<plan.total;i++)if(rgba[i*4+3]||edges[i]){
      pt.fromArray(positions,i*3)
      if(Number.isFinite(pt.x+pt.y+pt.z))box.expandByPoint(pt)
    }
    if(!box.isEmpty())bounds.union(box)
    else box.expandByPoint(pt.set(0,0,0))
    const {x,y,z}=box.min
    const d=Math.max(.00001,box.max.x-x,box.max.y-y,box.max.z-z)/65535
    for(const [i,v] of [x,y,z,d].entries())view.setFloat32(prefix+i*4,v,true)
    const colors=new Uint32Array(rgba.buffer,rgba.byteOffset,plan.total)
    for(let i=0,j=prefix+16;i<plan.total;i++,j+=10){
      let k=3*i
      // An absent corner folds to a visible neighbour, never the global box minimum.
      if(!Number.isFinite(positions[k]+positions[k+1]+positions[k+2])){
        if(!edges[i])continue
        k=3*(edges[i]-1)
      }
      view.setUint16(j,Math.max(0,Math.min(65535,Math.round((positions[k]-x)/d))),true)
      view.setUint16(j+2,Math.max(0,Math.min(65535,Math.round((positions[k+1]-y)/d))),true)
      view.setUint16(j+4,Math.max(0,Math.min(65535,Math.round((positions[k+2]-z)/d))),true)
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
