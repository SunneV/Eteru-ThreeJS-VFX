import {Color,Matrix4,Vector3} from 'three'
import {texelReader} from './texels.js'

// Standard Three materials need no WebGL context. getVertexPosition also
// resolves morph targets and skinning for arbitrary meshes from a GLTF.
export function cpuReader(items){
  const sample=texelReader()
  let total=0
  for(const a of items){
    a.offset=total
    total+=a.count*a.n
  }
  const world=new Float32Array(total*4),colors=new Float32Array(total*4)
  const position=new Vector3(),matrix=new Matrix4()
  const dye=new Color(),ink=new Color(),rgb=new Color()
  return ()=>{
    world.fill(0)
    colors.fill(0)
    for(const a of items){
      const {object:o,geometry,material:m,n,active}=a
      const attr=geometry.attributes
      for(let i=0;i<active;i++){
        dye.copy(m.color??rgb.setScalar(1))
        if(o.isInstancedMesh){
          o.getMatrixAt(i,matrix)
          matrix.premultiply(o.matrixWorld)
          if(o.instanceColor){o.getColorAt(i,ink);dye.multiply(ink)}
        }else matrix.copy(o.matrixWorld)
        for(let j=0;j<n;j++){
          if(o.getVertexPosition)o.getVertexPosition(j,position)
          else position.fromBufferAttribute(attr.position,j)
          const k=4*(a.offset+i*n+j)
          position.applyMatrix4(matrix).toArray(world,k)
          world[k+3]=1
          rgb.copy(dye)
          let alpha=m.opacity
          if(m.vertexColors&&attr.color){
            rgb.multiply(ink.fromBufferAttribute(attr.color,j))
            if(attr.color.itemSize===4)alpha*=attr.color.getW(j)
          }
          if(m.map&&attr.uv)alpha*=sample(m.map,attr.uv,j,rgb)
          if(m.emissive)rgb.add(ink.copy(m.emissive).multiplyScalar(m.emissiveIntensity))
          rgb.toArray(colors,k)
          colors[k+3]=alpha<m.alphaTest?0:alpha
        }
      }
    }
    return {world,colors}
  }
}
