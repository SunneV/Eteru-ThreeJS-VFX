import * as T from 'three'

export type AttributeSpec=(T.BufferAttribute & {size?:never,dynamic?:never}) |
  [ArrayLike<number>,number?,boolean?] |
  {array:ArrayLike<number>,size:number,dynamic?:boolean}

// Build a BufferGeometry from named [array, itemSize] attribute specs and an optional index.
export function buildGeometry(attributes={},index=null){
  const g=new T.BufferGeometry()
  for(const [name,spec] of Object.entries<AttributeSpec>(attributes)){
    if(!spec)continue
    if('isBufferAttribute' in spec&&spec.isBufferAttribute){g.setAttribute(name,spec);continue}
    const [data,size,dynamic]=Array.isArray(spec)?spec:[spec.array,spec.size,spec.dynamic]
    const attr=new T.Float32BufferAttribute(data,size||3)
    if(dynamic)attr.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name,attr)
  }
  if(index)g.setIndex(Array.isArray(index)||index.isBufferAttribute?index:new T.BufferAttribute(index,1))
  return g
}

export function dynamicAttribute(count,itemSize){
  const attr=new T.BufferAttribute(new Float32Array(count*itemSize),itemSize)
  attr.setUsage(T.DynamicDrawUsage)
  return attr
}

export function seededArray(count,itemSize,rng){
  return Float32Array.from({length:count*itemSize},rng)
}
