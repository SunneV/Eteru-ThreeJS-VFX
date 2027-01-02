import * as T from 'three'
import {temper} from './temper.js'
import {styles} from './styles.js'
import {finishOf} from './finishes.js'
import {fxMaterial} from '../../core/material.js'

// Keep the contiguous, closed pieces used for fracture and raycasts.
// Only the draw index is reordered. Small ribs can then leave the draw
// without hiding a gun platform or changing the wreck's centre of mass.
export function plateDetail(mesh,ends){
  const geometry=mesh.geometry,positions=geometry.attributes.position
  const p=new T.Vector3(),box=new T.Box3()
  const bins=[[],[],[],[]]
  let start=0
  for(const end of ends){
    box.makeEmpty()
    for(let i=start;i<end;i++)box.expandByPoint(p.fromBufferAttribute(positions,i))
    const span=box.getSize(p).length()
    const bin=bins[span>=.62?0:span>=.31?1:span>=.16?2:3]
    for(let i=start;i<end;i++)bin.push(i)
    start=end
  }
  const limits=[]
  let count=0
  for(const bin of bins)limits.push(count+=bin.length)
  geometry.setIndex(bins.flat())
  const screen=new T.Vector2()
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const view=camera.matrixWorldInverse.elements,m=mesh.matrixWorld.elements
    const z=camera.isPerspectiveCamera?Math.max(.01,-(view[2]*m[12]+view[6]*m[13]+view[10]*m[14]+view[14])):1
    const ppm=.5*renderer.getDrawingBufferSize(screen).y*camera.projectionMatrix.elements[5]/z
    geometry.setDrawRange(0,limits[ppm>14?3:ppm>7.5?2:ppm>3.7?1:0])
  }
}

export function laminate(style){
  const {finish,cabin}=styles[style],look=finishOf(finish)
  const {bind,prepare,trim}=temper()
  trim.cabin.value.set(...new T.Color(cabin.color).toArray() as [number,number,number],cabin.share)
  // Curved shells carry their own normals, flat plates one per face.
  const m=new T.MeshStandardMaterial({vertexColors:true,fog:false,...look.material})
  const fields='varying vec3 facetPos,facetNormal;\n'
  m.onBeforeCompile=program=>{
    program.vertexShader=fields+program.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfacetPos=position;facetNormal=normal;')
    program.fragmentShader=fields+program.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+look.pattern)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+level*('+look.rough+'),.08,1.);')
    bind(program,look.gloss)
  }
  m.customProgramCacheKey=()=>'fleet-'+finish
  const result={material:m,prepare,trim}
  return result as typeof result & {dress?:(mesh:import('three').Mesh,ends:unknown)=>void,tick?:(t:number,gain:number)=>void}
}

const vertex=`
attribute vec3 color;
attribute vec4 nozzle;
varying vec3 tint;
varying vec4 jet;
varying float marker;
varying vec3 seat;
uniform float time;
void main(){
  seat=position;
  jet=nozzle;
  tint=color;
  marker=.93+.25*sin(position.x*1.7-time*3.1);
  // Furnaces flicker, veins carry a slow pulse from bow to stern.
#if UNREST==2
  marker=.62+.55*sin(position.x*1.3+time*4.2)*sin(position.x*.7+time*2.1);
#elif UNREST==1
  marker=.95+.14*sin(time*11.+position.x*3.+position.y*5.)+.09*sin(time*23.+position.z*9.);
#endif
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
}`
const engine=`    float r=length(jet.xy);
    float start=smoothstep(.0,.28,gain);
    float swirl=.78+.22*cos(atan(jet.x,jet.y+.00001)*8.+time*9.+jet.z);
    float hot=exp(-4.78*r*r);
    float band=exp(-86.*(r-.68)*(r-.68))*swirl;
    color=vec3(.003,.007,.012);
    color+=tint*(.08+4.*band+hot*4.4)*start;
    color+=core*hot*2.27*gain;`
const fragment=drive=>`
varying vec3 tint;
varying vec4 jet;
varying float marker;
varying vec3 seat;
uniform float time,gain,glow;
uniform vec3 core;${drive?.declaration??''}
void main(){
  vec3 color=tint*marker*glow;
#if UNREST==1
  // Slag drifts over the melt and cracks open where it is thin.
  vec2 flow=seat.xz*1.7+seat.y*1.3+vec2(.13,-.09)*time;
  float slag=n2(flow+.8*n2(flow*1.9-time*.16));
  float crack=1.-smoothstep(.0,.16,abs(slag-.5));
  color=color*(.2+.75*smoothstep(.3,.75,slag))+vec3(1.,.62,.2)*glow*.62*crack;
#endif
  if(jet.w<-.5){
    float lead=max(0.,cos(jet.z-time*3.92));
    color=tint*glow*(.36+3.1*lead*lead*lead*lead);
  }else if(jet.w>.5){
${drive?.nozzle??engine}
  }
  gl_FragColor=vec4(color,1.);
}`

// Tag a complete lit panel at build time. Negative nozzle flags carry a
// launch sequence instead of an exhaust profile, sharing the lamp draw.
export function launchGuides(lights){
  const lanes=[]
  function guide(phase=0,slope=0){
    lanes.push([lights.ends.at(-2)??0,lights.ends.at(-1),phase,slope])
  }
  return {guide,lamps:(...args)=>indicators(...args as [unknown,unknown,unknown,unknown],lanes)}
}

export function indicators(lights,ranges,group,name,style,lanes=[]){
  const lamp=styles[style].glow,drive=lights.drive
  const time={value:0},gain={value:0}
  const glow={value:lamp.gain},core={value:new T.Vector3(...lamp.core)}
  const mesh=lights.mount(group,name+' · running lights',fxMaterial({vertex,fragment:fragment(drive),
    defines:{UNREST:lamp.unrest},uniforms:{time,gain,glow,core,...drive?.uniforms},fragmentChunks:lamp.unrest===1?['hash21_a','n2']:[]}))
  const {position:p}=mesh.geometry.attributes
  const jet=new T.BufferAttribute(new Float32Array(p.count*4),4)
  for(const [start,end,y,z,r] of ranges){
    for(let i=start;i<end;i++)jet.setXYZW(i,(p.getY(i)-y)/r,(p.getZ(i)-z)/r,y*7+z*13,1)
  }
  for(const [start,end,phase,slope] of lanes){
    for(let i=start;i<end;i++)jet.setXYZW(i,0,0,phase+p.getX(i)*slope,-1)
  }
  drive?.mark(jet)
  mesh.geometry.setAttribute('nozzle',jet)
  return (t,power)=>{
    time.value=t
    gain.value=power
  }
}
