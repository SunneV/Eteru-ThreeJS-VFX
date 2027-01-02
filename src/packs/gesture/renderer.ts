import * as T from 'three'
import {gestureBuffers} from './buffers.js'
import {flightCode,gestureFlights} from './flights.js'
import {gesturePath} from './pathShader.js'
import {strokeMaterial} from './strokeShader.js'
import {dustMaterial} from './dustShader.js'

// One instanced stroke buffer covers all four beats. No per-frame vertex uploads.
export function gesture(group,r){
  const lod=Math.max(0,Math.min(3,r.lod|0))
  const mode=['cinematic','natural','stylized','toon'].indexOf(r.style)
  const {geometry,cloud}=gestureBuffers(r,lod,mode)
  const u=value=>({value})
  const [ink,mid,high]=r.colors.map(c=>u(new T.Color(c)))
  const uniforms={phase:u(0),time:u(0),amp:u(r.turbulence??1),wind:u(new T.Vector2()),ink,mid,high,style:u(mode),offset:u(((Math.imul((r.seed??r.id)>>>0,2654435761)>>>0)/4294967296)*6.28)}
  // Wings hang on masses worked out beforehand.
  const flights=gestureFlights(r),flown=flights.list.map(f=>f.id)
  Object.assign(uniforms,flights.uniforms)
  const pathCode=gesturePath(r.sequence.includes('mirrors'),flightCode(flights.list,lod<2))
  const material=strokeMaterial(uniforms,pathCode,lod,flown)
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false;mesh.renderOrder=9;mesh.name='Gesture · painted strokes';group.add(mesh)
  // Sample the original centre lines to launch glowing shavings, mist and
  // glitter. Their ballistic paths are reversible under playhead scrubbing.
  const dust=dustMaterial(uniforms,pathCode,flown)
  const fragments=new T.Mesh(cloud,dust)
  fragments.name='Gesture · splinters and pressure fronts'
  fragments.renderOrder=10;fragments.frustumCulled=false;group.add(fragments)
  return (time,wx=0,wz=0)=>{uniforms.phase.value=time/r.duration;uniforms.time.value=time;uniforms.wind.value.set(wx,wz)}
}
