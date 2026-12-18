import * as T from 'three'

// Create an InstancedBufferGeometry copying `base`, setting instanceCount and instanced attributes.
export function instancedFrom(base,count,attributes={}){
  const g=new T.InstancedBufferGeometry().copy(base)
  g.instanceCount=count
  for(const [name,spec] of Object.entries(attributes)){
    if(!spec)continue
    if(spec.isInstancedBufferAttribute||spec.isBufferAttribute){g.setAttribute(name,spec);continue}
    const [data,size,dynamic]=Array.isArray(spec)?spec:[spec.array,spec.size,spec.dynamic]
    const arr=data instanceof Float32Array?data:new Float32Array(data)
    const attr=new T.InstancedBufferAttribute(arr,size||4)
    if(dynamic)attr.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name,attr)
  }
  return g
}

export function instancedPlane({width=2,height=2,segX=1,segY=1,count,attributes={}}){
  return instancedFrom(new T.PlaneGeometry(width,height,segX,segY),count,attributes)
}
