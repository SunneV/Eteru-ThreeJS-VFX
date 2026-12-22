import * as T from 'three'
import {flightNumbers} from '../classic/camera.js'

// Projectile presets share one path, because the camera, the light and the
// sound follow it. `clock` runs 0..1 over the take, the hit falls on `hit`.
// GLSL: vec3 flightAt(float clock) is the place of the head at that moment.
// flight.z: 0 thrown, 1 bouncing, 2 falling from `fallFrom` to `fallTo`.
export const flightPath=`
uniform vec4 flight;
uniform float reach;
uniform vec3 fallFrom,fallTo;
uniform vec2 breeze;
float flightShare(float clock){
  float u=clamp(clock/flight.x,0.,1.);
  if(flight.z>.5)return clock<.19666667?clock/.59:clock<.86333333?1./3.+(clock-.19666667)*.5:2./3.+(clock-.86333333)/.41;
  return (u*.82+.18*u*u)*.89+max(clock-flight.x,0.)*1.3;
}
vec3 flightAt(float clock){
  if(flight.z>1.5){float u=clamp(clock/flight.x,0.,1.);return mix(fallFrom,fallTo,u*(.8+.2*u));}
  float f=flightShare(clock);
  float rise=flight.z>.5?abs(sin(9.42477796*f))*(2.99-.89*f)-.9:sin(3.14159265*f)*flight.y;
  return vec3((f-.5)*6.92*reach,1.31+rise+.018*breeze.x*f,.41*sin(6.28318531*f)+breeze.y*f*.11);
}
`
// Turns a body that points along +y into the way of flight.
export const flightFrame=`
mat3 flightFrame(float clock){
  if(flight.z>1.5)clock=min(clock,flight.x-.005);
  vec3 y=normalize(flightAt(clock+.004)-flightAt(clock-.012)+vec3(1e-5,0.,0.));
  vec3 x=normalize(cross(y,vec3(0.,0.,1.)));
  return mat3(x,y,cross(x,y));
}
`
// The same path for objects the scene graph moves.
function placeAt(clock,{hit,arc,rebound,fall,reach},out){
  const u=Math.min(1,Math.max(0,clock/hit))
  if(fall)return out.fromArray(fall.from.map((v,k)=>v+(fall.to[k]-v)*u*(.8+.2*u)))
  const f=rebound?(clock<.19666667?clock/.59:clock<.86333333?1/3+(clock-.19666667)*.5:2/3+(clock-.86333333)/.41)
    :(u*.82+.18*u*u)*.89+Math.max(clock-hit,0)*1.3
  const rise=rebound?Math.abs(Math.sin(3*Math.PI*f))*(2.99-.89*f)-.9:Math.sin(Math.PI*f)*arc
  return out.set((f-.5)*6.92*reach,1.31+rise,.41*Math.sin(2*Math.PI*f))
}
// `fall` {from,to,hit} turns the throw into a fall from the sky.
export function flightOf(group,recipe,fall){
  const {arc,reach,...numbersOf}=flightNumbers(recipe),period=fall?recipe.duration:numbersOf.period,late=fall?0:numbersOf.lead,hit=fall?.hit??numbersOf.hit,clock={value:0}
  const anchor=new T.Object3D()
  anchor.name='Flight anchor'
  group.add(anchor)
  const numbers={hit,arc,rebound:!!recipe.reboundPath,fall,reach},up=new T.Vector3(0,1,0),ahead=new T.Vector3(),behind=new T.Vector3()
  return {hit,
    // Puts an object on the path, its +y along the flight.
    carry(object,at){
      placeAt(at,numbers,object.position)
      ahead.copy(object.position).sub(placeAt(at-.02,numbers,behind))
      if(ahead.lengthSq()>1e-8)object.quaternion.setFromUnitVectors(up,ahead.normalize())
    },
    uniforms:{clock,reach:{value:reach},flight:{value:new T.Vector4(hit,arc,fall?2:recipe.reboundPath?1:0,period)},
      ...(fall?{fallFrom:{value:new T.Vector3(...fall.from)},fallTo:{value:new T.Vector3(...fall.to)}}:{})},
    // Before its take begins the head waits where it starts.
    tick(t){const c=(t-late)/period;clock.value=recipe.loop?c%1:Math.min(1,Math.max(0,c))}}
}
