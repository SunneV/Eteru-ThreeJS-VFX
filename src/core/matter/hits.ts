import * as T from 'three'
import {stream} from '../rng.js'

// What all layers of a blow read: up to six blows at once in one table.
// uPoint: where and how old it is (below zero: not there), uAxis: which way it
// went and how far it reaches, uCast: 0 body, 1 shield, 2 broken shield, then
// its seed, what is left of it and how long it is fed, uShare: its part of the light.
export const live=6
export const hitUniforms=()=>({
  uPoint:{value:Array.from({length:live},()=>new T.Vector4(0,0,0,-1))},
  uAxis:{value:Array.from({length:live},()=>new T.Vector4(0,0,1,1))},
  uCast:{value:Array.from({length:live},()=>new T.Vector4())},
  uSweep:{value:Array.from({length:live},()=>new T.Vector3())},
  uLine:{value:Array.from({length:live},()=>new T.Vector4(1,0,0,1))},
  uShare:{value:new Float32Array(live).fill(1)}
})

// Shared by every layer: which strike an instance belongs to and four stable
// random numbers of it. A strike that is not there folds its instances away.
export const slotChunk=/* glsl */`
  attribute vec4 aSeed;
  attribute float aSlot;
  uniform vec4 uPoint[${live}],uAxis[${live}],uCast[${live}];
  uniform vec3 uSweep[${live}];
  uniform float uShare[${live}];
  uniform vec4 uLine[${live}];
  vec4 dice(vec4 s,float seed){return fract(s*vec4(1.,1.7,2.3,3.1)+seed*vec4(.7548,.5698,.3819,.2360)+s.wxyz*.61);}
  // A hit high on a dome never reaches the floor under it.
  float lowOf(float y){return 1.-smoothstep(1.9,3.,y);}
  // Fast out of the hit, then held back by the air.
  float burst(float t,float k){return 1.-exp(-t*k);}
`

export function instanced(source,perSlot,slots=live,seed=1){
  const geometry=new T.InstancedBufferGeometry()
  geometry.index=source.index
  for(const [key,value] of Object.entries<import('three').BufferAttribute>(source.attributes))geometry.setAttribute(key,value)
  const random=stream(seed,907),count=perSlot*slots
  const dice=new Float32Array(count*4),slot=new Float32Array(count)
  for(let i=0;i<count;i++){
    slot[i]=i%slots
    for(let k=0;k<4;k++)dice[i*4+k]=random()
  }
  geometry.setAttribute('aSeed',new T.InstancedBufferAttribute(dice,4))
  geometry.setAttribute('aSlot',new T.InstancedBufferAttribute(slot,1))
  geometry.instanceCount=count
  return geometry
}
