import {timeline} from './timeline.js'
import {MAX_BYTES,motionRanges} from './motion.js'

// Opaque mesh parts write depth, but Roblox ignores their vertex alpha.
// Group triangles that are visible at the same times. A vertex at a cut
// belongs to a separate group on either side, so hiding one face never
// pulls its visible neighbour away from the original surface.
function groupsFor(indices,layer,frames,offset){
  const words=Math.ceil(frames.length/16),masks=new Uint16Array(layer.vertices*words)
  for(let n=0;n<frames.length;n++){
    const data=frames[n],word=n>>4,bit=1<<(n%16)
    for(let i=0,k=offset;i<layer.vertices;i++,k+=10){
      if(data[k])masks[i*words+word]|=bit
    }
  }
  const groups=new Map(),tmp=new Uint16Array(words)
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    let live=0
    for(let w=0;w<words;w++){
      tmp[w]=masks[a*words+w]&masks[b*words+w]&masks[c*words+w]
      live|=tmp[w]
    }
    if(!live)continue
    const key=String.fromCharCode(...tmp)
    let group=groups.get(key)
    if(!group){
      group={mask:tmp.slice(),faces:[]}
      groups.set(key,group)
    }
    group.faces.push(a,b,c)
  }
  return groups.values()
}

function packLayer(indices,layer,poses,offset){
  if(!layer.solid)return {layer,indices,coverage:new Uint16Array(0)}
  const coverage=[],faces=[]
  let groups=0,slots=0
  for(const {mask,faces:corners} of groupsFor(indices,layer,poses,offset)){
    const map=new Map()
    for(const id of corners){
      if(!map.has(id))map.set(id,slots++)
      faces.push(map.get(id))
    }
    coverage.push(map.size,...mask,...map.keys())
    groups++
  }
  if(slots>59997||faces.length>59997)throw Error('A single Roblox surface exceeds the vertex or triangle limit')
  return {layer:{...layer,groups,slots,triangles:faces.length/3},
    indices:Uint16Array.from(faces),coverage:Uint16Array.from(coverage)}
}

export function clipSurfaces({frames,spec},measureOnly=false){
  const first=frames[0],input=new DataView(first.buffer,first.byteOffset,first.byteLength)
  const poses=[first.subarray(spec.indexBytes),...frames.slice(1)]
  const header=[],layers=[],sets=[]
  let cursor=0,offset=16+9,bytes=0
  for(const source of spec.layers){
    const indices=new Uint16Array(3*source.triangles)
    for(let i=0;i<indices.length;i++,cursor+=2){
      indices[i]=input.getUint16(cursor,true)
      if(indices[i]>=source.vertices)throw Error('3D geometry index out of bounds')
    }
    const p=packLayer(indices,source,poses,offset)
    const motion=motionRanges(indices,source,poses,offset,spec.box.span)
    sets.push(motion)
    header.push(p.coverage,p.indices,motion)
    bytes+=p.coverage.byteLength+p.indices.byteLength+motion.byteLength
    layers.push(p.layer)
    offset+=10*source.vertices
  }
  if(cursor!==spec.indexBytes||offset-9!==spec.frameSize)throw Error('Invalid 3D geometry layout')
  const stream=timeline(sets,frames.length,bytes)
  if(measureOnly)return stream.bytes
  if(stream.bytes>MAX_BYTES)throw Error('3D cache is full. Reduce vertex count or shorten the range.')
  const prefix=new Uint8Array(bytes),view=new DataView(prefix.buffer)
  let pos=0
  for(const data of header)for(const value of data){
    view.setUint16(pos,value,true)
    pos+=2
  }
  return {blocks:[prefix,...stream.encode(poses)],spec:{...spec,layers,
    frameTable:bytes,indexBytes:bytes+4*frames.length,bytes:stream.bytes,layout:'active-islands-v1',
    triangles:layers.reduce((n,a)=>n+a.triangles,0)}}
}
