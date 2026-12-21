import {createHorizon} from '../horizon.js'

// Keep the horizon behind the terrain throughout the camera move.
// The doorway and its embers live in the scene and obey depth testing.
export function createEmberSky(group){
  const {sky,u}=createHorizon(group)
  return (c,camera)=>{
    sky.visible=!!(c&&c.blend>0)
    if(!sky.visible)return
    sky.position.copy(camera.position)
    sky.rotation.y=c.yaw
    u.clock.value=c.age
    u.strength.value=c.blend
    u.roar.value=c.roar
  }
}
