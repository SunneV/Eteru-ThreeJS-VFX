import * as T from 'three'
import {rift} from '../effects/collections/rift.js'
import {disposeTree} from '../core/dispose.js'
import {createDoorWind} from './passageWind.js'
import {createHorizon} from './horizon.js'
import {getStage} from './data.js'
import {gateAxis,heading} from './passage.js'

// Replace the near plane of the second lens with the plane of the door.
// Objects behind the viewer in the other room cannot occlude the opening.
export function makeThresholdCamera(){
  const lens=new T.PerspectiveCamera()
  const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4()
  return (camera,outside)=>{
    lens.copy(camera,false)
    const n=(outside?-1:1)*Math.SQRT1_2
    plane.setComponents(n,0,n,-2*n*gateAxis).applyMatrix4(camera.matrixWorldInverse)
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    q.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(camera.projectionMatrixInverse)
    const denom=clip.dot(q)
    if(denom<=.0001)return null
    clip.multiplyScalar(2/denom)
    const m=lens.projectionMatrix.elements
    m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
    return lens
  }
}

// Both sides look through the same lens. Reverse the room being sampled
// when the lens itself crosses, several strides after the hero. This keeps
// the hero, weapon, cloth and mist in continuous world coordinates.
export function createPassageRift(scene,world,bodies){
  const track=new T.Group(),night=new T.Group()
  track.visible=false
  scene.add(track)
  const wind=createDoorWind(track)
  const {sky,u}=createHorizon(night,true)
  sky.rotation.y=heading+Math.PI
  track.add(night)
  const gate=new T.Group()
  gate.name='Chapter · Spatial Rift'
  gate.visible=false
  gate.rotation.y=heading
  gate.position.set(gateAxis,0,gateAxis)
  gate.scale.set(.98,.665,.69)
  track.add(gate)
  const pixels=new T.Vector2(),target=new T.WebGLRenderTarget(1,1)
  const baseView={texture:target.texture,pixels}
  const view:typeof baseView & {colors?:string[]}=baseView
  const tick=rift(gate,{
    variant:0,lod:1,seed:684,colors:getStage().rift,duration:5.88,
    aperture:1.08,turbulence:.84,realm:1,style:'cinematic'
  },view)
  const threshold=makeThresholdCamera()
  const {arena,hall,rear}=world
  function select(side){
    arena.visible=bodies.props.visible=bodies.cast.visible=night.visible=side
    hall.visible=!side
    scene.fog.near=side?21:4
    scene.fog.far=side?55:21
  }
  function draw(renderer,camera,c,lod){
    gate.visible=false
    track.visible=true
    sky.position.copy(camera.position)
    u.clock.value=c.age
    u.strength.value=1-c.lift
    wind(c,lod)
    const signed=(camera.position.x+camera.position.z-2*gateAxis)*Math.SQRT1_2
    const outside=signed>=-camera.near*1.08
    if(c.open<.001||Math.abs(signed)<=camera.near*1.08){
      select(outside)
      return
    }
    const lens=threshold(camera,outside)
    if(!lens){select(outside);return}
    view.colors=c.stage.rift
    renderer.getDrawingBufferSize(pixels)
    const scale=Math.min(1,[640,1120,1920][lod]/pixels.x,[560,900,1200][lod]/pixels.y)
    target.setSize(Math.max(1,Math.round(pixels.x*scale)),Math.max(1,Math.round(pixels.y*scale)))
    const prior=renderer.getRenderTarget()
    try{
      select(!outside)
      rear.visible=outside
      renderer.setRenderTarget(target)
      renderer.render(scene,lens)
    }finally{
      rear.visible=false
      renderer.setRenderTarget(prior)
      select(outside)
    }
    tick(c.age,0,0,c.open)
    gate.visible=true
  }
  function hide(){
    track.visible=false
    bodies.cast.visible=true
  }
  function dispose(){
    target.dispose()
    disposeTree(track)
  }
  return {draw,hide,dispose}
}
