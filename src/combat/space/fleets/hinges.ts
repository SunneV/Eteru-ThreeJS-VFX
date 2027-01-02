import * as T from 'three'
import {launchGuides} from '../fittings.js'

const slots=8
const fields=`
attribute float joint;
uniform mat4 joints[${slots+1}];
`

// Attach the guide lamps and their housing to the same physical hinge.
// The nozzles and the stationary running lights stay on matrix zero.
function carriage(lamp,sections,joints){
  const {geometry,material}=lamp
  const index=new Uint8Array(geometry.attributes.position.count)
  sections.forEach(({from,to},i)=>index.fill(i+1,from,to))
  geometry.setAttribute('joint',new T.BufferAttribute(index,1))
  material.uniforms.joints={value:joints}
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-carriage'
  material.vertexShader=fields+material.vertexShader.replace(
    'modelViewMatrix*vec4(position,1.)','modelViewMatrix*(joints[int(joint)]*vec4(position,1.))')
}

// A hinge owns whole dock pieces, never individual corners. This keeps
// every plate rigid and in the original fracture batch. The fixed hull
// uses slot zero, so no additional draw is needed.
export function hinges(dock,scale=1){
  const {guide,lamps}=launchGuides(dock.lights)
  const sections=[]
  const joints=Array.from({length:slots+1},()=>new T.Matrix4())
  function turn(axis,pivot,rate,stroke,phase,build){
    if(sections.length===slots)throw Error('No more hinge slots')
    const start=dock.ends.at(-1)??0
    const from=dock.lights.ends.at(-1)??0
    build()
    const end=dock.ends.at(-1)
    const to=dock.lights.ends.at(-1)??0
    if(!(end>start))throw Error('Empty hinge')
    const point=new T.Vector3(...pivot).multiplyScalar(scale)
    sections.push({start,end,from,to,point,rate,stroke,phase,axis:new T.Vector3(...axis).normalize()})
  }
  function finish(){
    const body=dock.finish({lamps})
    const {geometry,material}=body.armor
    if(sections.some(section=>section.to>section.from)){
      const lamp=body.armor.parent.children.find(item=>item.geometry?.attributes.nozzle)
      carriage(lamp,sections,joints)
    }
    const index=new Uint8Array(geometry.attributes.position.count)
    sections.forEach(({start,end},i)=>index.fill(i+1,start,end))
    geometry.setAttribute('joint',new T.BufferAttribute(index,1))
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
  return {turn,guide,finish}
}
