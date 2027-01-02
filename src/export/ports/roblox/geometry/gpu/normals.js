import {BufferAttribute,BufferGeometry,InstancedBufferGeometry} from 'three'

// Screen derivatives of a GL point vanish. Restore face normals from a
// neighbouring triangle after the original shader has displaced the mesh.
const cross=/\bcross\(\s*dFdx\(([^()]+)\)\s*,\s*dFdy\(\1\)\s*\)/g
export function needsNeighbours(material){
  return !!material.fragmentShader.match(cross)
}
export function withNormals(source){
  return source.replace(cross,(_,field)=>/eye|view|^ve$/i.test(field)?
    '(mat3(viewMatrix)*rbNormal)':'rbNormal')
}
export function vertexTable({geometry,indices},adjacent){
  const g=geometry.isInstancedBufferGeometry?new InstancedBufferGeometry():new BufferGeometry()
  g.attributes={...geometry.attributes}
  if(adjacent){
    const pairs=new Float32Array(2*geometry.attributes.position.count)
    for(let i=0;i+2<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2]
      pairs[2*a]=b;pairs[2*a+1]=c
      pairs[2*b]=c;pairs[2*b+1]=a
      pairs[2*c]=a;pairs[2*c+1]=b
    }
    g.setAttribute('rbAdjacent',new BufferAttribute(pairs,2))
  }
  return g
}

export const neighbourCode=`
attribute vec2 rbAdjacent;
uniform highp sampler2D rbField;
out vec3 rbNormal;
vec3 rbPoint(int first,float local){
  int id=first+int(local);
  return texelFetch(rbField,ivec2(id%int(rbDimensions.x),id/int(rbDimensions.x)),0).xyz;
}
void rbShade(int first){
  vec3 p=rbPosition.xyz;
  vec3 n=cross(rbPoint(first,rbAdjacent.x)-p,rbPoint(first,rbAdjacent.y)-p);
  rbNormal=length(n)>1e-10?normalize(n):vec3(0.,1.,0.);
  if(dot(rbNormal,cameraPosition-p)<0.)rbNormal=-rbNormal;
}
`
