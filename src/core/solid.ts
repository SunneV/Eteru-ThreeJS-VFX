import * as T from 'three'

const place=new T.Vector3(),turn=new T.Quaternion(),euler=new T.Euler(),size=new T.Vector3(),matrix=new T.Matrix4()
export function put(geo,{at=[0,0,0],turn:r=[0,0,0],size:s=[1,1,1]}={}){
  geo.applyMatrix4(matrix.compose(place.fromArray(at),turn.setFromEuler(euler.fromArray(r as T.EulerTuple)),size.fromArray(s)))
  return geo
}
// Several closed bodies as one mesh with positions, normals and places.
export function fused(parts){
  const position=[],normal=[],uv=[],index=[]
  for(const part of parts){
    const from=position.length/3,{position:p,normal:n,uv:u}=part.attributes
    for(const v of p.array)position.push(v)
    for(const v of n.array)normal.push(v)
    if(u)for(const v of u.array)uv.push(v)
    else for(let i=0;i<p.count;i++)uv.push(0,0)
    if(part.index)for(const i of part.index.array)index.push(from+i)
    else for(let i=0;i<p.count;i++)index.push(from+i)
    part.dispose()
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  return geo
}
