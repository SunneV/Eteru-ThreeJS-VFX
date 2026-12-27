import * as T from 'three'

const slots=8
const fields=`
attribute float joint;
uniform mat4 joints[${slots+1}];
`

// A hinge owns whole dock pieces, never individual corners. This keeps
// every plate rigid and in the original fracture batch. The fixed hull
// uses slot zero, so it needs no extra draw or shader permutation.
export function hinges(dock,scale=1){
  const sections=[]
  const joints=Array.from({length:slots+1},()=>new T.Matrix4())
  function turn(axis,pivot,rate,stroke,phase,build){
    if(sections.length===slots)throw Error('No more hinge slots')
    const start=dock.ends.at(-1)??0
    build()
    const end=dock.ends.at(-1)
    if(!(end>start))throw Error('Empty hinge')
    const point=new T.Vector3(...pivot).multiplyScalar(scale)
    sections.push({start,end,point,rate,stroke,phase,axis:new T.Vector3(...axis).normalize()})
  }
  function finish(){
    const body=dock.finish()
    const {geometry,material}=body.armor
    const index=new Uint8Array(geometry.attributes.position.count)
    sections.forEach(({start,end},i)=>index.fill(i+1,start,end))
    geometry.setAttribute('joint',new T.Uint8BufferAttribute(index,1))
    const prepare=material.onBeforeCompile,key=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+'-hinges'
    material.onBeforeCompile=(program,renderer)=>{
      prepare.call(material,program,renderer)
      program.uniforms.joints={value:joints}
      program.vertexShader=fields+program.vertexShader
        .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
          mat4 pose=joints[int(joint)];
          objectNormal=mat3(pose)*objectNormal;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          transformed=(pose*vec4(transformed,1.)).xyz;`)
    }
    const power=body.power,delta=new T.Vector3()
    body.power=(time,gain)=>{
      power(time,gain)
      for(let i=0;i<sections.length;i++){
        const {point,axis,rate,stroke,phase}=sections[i],m=joints[i+1]
        const angle=time*rate+phase
        m.makeRotationAxis(axis,stroke?stroke*Math.sin(angle):angle)
        delta.copy(point).applyMatrix4(m).negate().add(point)
        m.setPosition(delta)
      }
    }
    return body
  }
  return {turn,finish}
}
