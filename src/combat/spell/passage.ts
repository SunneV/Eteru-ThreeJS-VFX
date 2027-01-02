import * as T from 'three'
import {createGround} from './ground.js'

// The door of a teleport: the calling of the element, stood on its edge.
// Answers to the call of the old seal, so the steps need not know of it.
export function createPassage(group,tones,skin,seed=0){
  const uniforms={uFeet:{value:new T.Vector3()},uFace:{value:new T.Vector3(0,0,1)}}
  const door=createGround(group,uniforms,tones,skin,{door:true,order:4})
  return (center,normal,radius,alpha,t)=>{
    uniforms.uFeet.value.copy(center)
    uniforms.uFace.value.copy(normal)
    door.update(t,alpha,-1,Math.max(.01,radius*1.25),seed)
  }
}
