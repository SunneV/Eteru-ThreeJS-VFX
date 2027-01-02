import {TextureUtils} from 'three'

// Retained Three objects keep programs, vertex buffers and compiled materials
// alive on return. A record is either attached to the scene OR in this pool.
// Count unique backing stores, with an allowance for generated GPU mipmaps.
function imageBytes(texture,source){
  const {width=1,height=1,depth=1}=source??{}
  let bytes
  try{
    bytes=TextureUtils.getByteLength(width,height,texture.format,texture.type)*depth
  }catch{
    // Depth and custom formats may not be covered by Three's size table.
    bytes=source?.data?.byteLength??4*width*height*depth
  }
  if(!texture.generateMipmaps)return bytes
  const bytesPerPixel=bytes/(width*height*depth)
  let w=width,h=height,d=depth
  while(w>1||h>1||texture.isData3DTexture&&d>1){
    w=Math.max(w>>1,1);h=Math.max(h>>1,1)
    if(texture.isData3DTexture)d=Math.max(d>>1,1)
    bytes+=Math.ceil(bytesPerPixel*w*h*d)
  }
  return bytes
}

export function footprint(root){
  const buffers=new Set(),textures=new Set(),materials=new Set()
  let bytes=0
  function buffer(a){
    if(!a?.buffer||buffers.has(a.buffer))return
    buffers.add(a.buffer);bytes+=a.buffer.byteLength
  }
  function texture(map){
    if(!map?.isTexture||textures.has(map))return
    textures.add(map)
    const sources=Array.isArray(map.image)?map.image:[map.image]
    for(const face of sources){
      const source=face?.isTexture?face.image:face
      if(source?.data?.buffer){
        if(buffers.has(source.data.buffer))continue
        buffers.add(source.data.buffer)
        bytes+=Math.max(source.data.buffer.byteLength,imageBytes(map,source))
      }else bytes+=imageBytes(map,source)
    }
  }
  root.traverse(o=>{
    o.userData?.warmTextures?.().forEach(texture)
    if(o.geometry){
      for(const a of Object.values<import('three').BufferAttribute>(o.geometry.attributes))buffer(a.array)
      for(const attributes of Object.values<import('three').BufferAttribute[]>(o.geometry.morphAttributes??{}))
        for(const a of attributes)buffer(a.array)
      buffer(o.geometry.index?.array)
      buffer(o.instanceMatrix?.array);buffer(o.instanceColor?.array)
    }
    for(const m of o.material?[].concat(o.material):[]){
      if(materials.has(m))continue
      materials.add(m)
      for(const value of Object.values(m))texture(value)
      for(const u of Object.values<import('three').IUniform>(m.uniforms||{})){
        if(Array.isArray(u?.value))u.value.forEach(texture)
        else texture(u?.value)
      }
      bytes+=8192
    }
  })
  return bytes
}

export function previewCache({count=5,limit=44*1024*1024}={}){
  const recent=new Map()
  let bytes=0,hits=0,misses=0
  function take(key){
    const row=recent.get(key)
    if(!row){misses++;return null}
    hits++;recent.delete(key);bytes-=row.bytes
    return row.fx
  }
  function drop(key){
    const row=recent.get(key)
    if(!row)return
    recent.delete(key)
    bytes-=row.bytes;row.fx.dispose()
  }
  function put(key,fx,series,onAccept?){
    fx.group.removeFromParent()
    // Never fill every slot with tiny slider changes of the same preset.
    for(const [k,row] of recent)if(row.series===series||k===key)drop(k)
    const size=fx.estimateBytes?.()??footprint(fx.group)
    if(size>limit||!count){fx.dispose();return false}
    // A failed speculative compile must not poison the next preview.
    try{onAccept?.(fx)}catch(error){fx.dispose();throw error}
    recent.set(key,{fx,series,bytes:size})
    bytes+=size
    while(bytes>limit||recent.size>count)drop(recent.keys().next().value)
    return true
  }
  return {take,put,has:key=>recent.has(key),clear(){for(const key of recent.keys())drop(key)},
    stats:()=>({entries:recent.size,bytes,hits,misses})}
}
