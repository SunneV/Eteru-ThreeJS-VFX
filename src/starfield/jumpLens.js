import {MathUtils,Matrix4,Quaternion,Vector3} from 'three'
import {jumpBeat,jumpDuration} from './transit.js'

const {lerp,smoothstep}=MathUtils
const up=new Vector3(0,1,0),zero=new Vector3()

// Sample the ship's own axes at both ends of a jump. Swapping the orbital
// model for a combat formation must not move any point on the visible hull.
export function jumpLens(camera){
  const first=new Vector3(),startRotation=new Quaternion(),rotation=new Quaternion()
  const position=new Vector3(),basis=new Matrix4()
  const drive={x:0,y:0,z:0,heading:0,axis:new Vector3(),radius:0}
  let source=false,offsetX=0,offsetY=0,fov=36
  function begin(actor){
    source=!!actor
    if(!source)return
    const base=actor.group
    startRotation.copy(base.quaternion).invert()
    first.subVectors(camera.position,base.position).applyQuaternion(startRotation)
    startRotation.multiply(camera.quaternion)
    offsetX=camera.projectionMatrix.elements[8]
    offsetY=camera.projectionMatrix.elements[9]
    fov=camera.fov
    source=first.length()>actor.unit.radius
  }
  function apply(actor,left){
    const t=1-left/jumpDuration
    const {group,radii,unit}=actor
    const {focus,impact,crossing,open,reveal}=jumpBeat
    drive.axis.set(1,0,0).applyQuaternion(group.quaternion)
    drive.x=group.position.x
    drive.y=group.position.y
    drive.z=group.position.z
    drive.heading=unit.heading
    drive.radius=unit.radius
    if(t>=reveal)return drive

    const settle=smoothstep(t,open,reveal)
    const lock=source?1-smoothstep(t,0,focus):0
    const build=smoothstep(t,0,focus)
    const burst=smoothstep(t,focus,impact+.029)
    const impulse=burst*(1-smoothstep(t,crossing,.39))
    const pull=smoothstep(t,impact,.36)
    const span=Math.max(radii.x*4.4,radii.y*6.7,radii.z*5.45/Math.min(1,camera.aspect))
    const boom=span*(1-.084*build+.21*impulse+.19*pull)
    const pitch=.2-.041*build+.038*impulse+.046*pull
    position.set(-boom*Math.cos(pitch),boom*Math.sin(pitch),-.037*boom*build)
    rotation.setFromRotationMatrix(basis.lookAt(position,zero,up))
    if(lock){position.lerp(first,lock);rotation.slerp(startRotation,lock)}
    position.applyQuaternion(group.quaternion).add(group.position)
    rotation.premultiply(group.quaternion)
    camera.position.lerp(position,1-settle)
    camera.quaternion.slerp(rotation,1-settle)
    camera.fov=lerp(lerp(36-4.2*build+19.5*impulse+5.8*pull,fov,lock),camera.fov,settle)
    camera.updateProjectionMatrix()
    const m=camera.projectionMatrix.elements
    m[8]=lerp(lerp(0,offsetX,lock),m[8],settle)
    m[9]=lerp(lerp(-.118*build,offsetY,lock),m[9],settle)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    return drive
  }
  return {begin,apply}
}

export function departureGain(t){
  const {focus,impact,crossing}=jumpBeat
  return (1+.45*smoothstep(t,0,focus)+.49*smoothstep(t,focus,impact))*(1-smoothstep(t,impact,crossing))
}
