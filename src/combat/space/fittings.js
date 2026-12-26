import * as T from 'three'
import {temper} from './temper.js'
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

const steel=`
  // Stagger the plate pattern in local space, fade the joins below a
  // pixel. Distant forms keep the same average albedo without sparkling.
  vec3 plane=abs(facetNormal);
  vec2 panelUV=plane.x>max(plane.y,plane.z)?facetPos.zy:plane.z>plane.y?facetPos.xy:facetPos.xz;
  panelUV*=vec2(2.77,5.1);
  vec2 width=clamp(fwidth(panelUV),.0001,1.);
  panelUV.x+=.39*floor(panelUV.y);
  vec2 local=fract(panelUV);
  vec2 cell=floor(panelUV);
  float stamp=fract(dot(fract(cell*vec2(.1031,.11369)),vec2(41.53,43.53)));
  vec2 dist=min(local,1.-local);
  vec2 channels=smoothstep(vec2(.003),width+vec2(.016),dist);
  float seam=1.-min(channels.x,channels.y);
  float edge=smoothstep(.018,.029,dist.y)*(1.-smoothstep(.032,.034+width.y,dist.y));
  float level=1.-smoothstep(.048,.36,max(width.x,width.y));
  float metal=.93+.32*(stamp-.5)-.57*seam;
  diffuseColor.rgb*=mix(.88,metal,level);
  diffuseColor.rgb+=vec3(.039,.052,.065)*edge*level;
`

export function laminate(){
  const {bind,prepare}=temper()
  const m=new T.MeshStandardMaterial({vertexColors:true,fog:false,roughness:.5,metalness:.27,flatShading:true})
  const fields='varying vec3 facetPos,facetNormal;\n'
  m.onBeforeCompile=program=>{
    program.vertexShader=fields+program.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfacetPos=position;facetNormal=normal;')
    program.fragmentShader=fields+program.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+steel)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=level*(.11*(stamp-.5)+.22*seam);')
    bind(program)
  }
  m.customProgramCacheKey=()=>'fleet-laminate'
  return {material:m,prepare}
}

const vertex=`
attribute vec3 color;
attribute vec4 nozzle;
varying vec3 tint;
varying vec4 jet;
varying float marker;
uniform float time;
void main(){
  jet=nozzle;
  tint=color;
  marker=.93+.25*sin(position.x*1.7-time*3.1);
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
}`
const fragment=`
varying vec3 tint;
varying vec4 jet;
varying float marker;
uniform float time,gain;
void main(){
  vec3 color=tint*marker*2.35;
  if(jet.w>.5){
    float r=length(jet.xy);
    float start=smoothstep(.0,.28,gain);
    float swirl=.78+.22*cos(atan(jet.x,jet.y+.00001)*8.+time*9.+jet.z);
    float hot=exp(-4.78*r*r);
    float band=exp(-86.*(r-.68)*(r-.68))*swirl;
    color=vec3(.003,.007,.012);
    color+=tint*(.08+4.*band+hot*4.4)*start;
    color+=vec3(.75,.92,1.)*hot*2.27*gain;
  }
  gl_FragColor=vec4(color,1.);
}`

export function indicators(lights,ranges,group,name){
  const time={value:0},gain={value:0}
  const mesh=lights.mount(group,name+' · running lights',fxMaterial({vertex,fragment,uniforms:{time,gain}}))
  const {position:p}=mesh.geometry.attributes
  const jet=new T.BufferAttribute(new Float32Array(p.count*4),4)
  for(const [start,end,y,z,r] of ranges){
    for(let i=start;i<end;i++)jet.setXYZW(i,(p.getY(i)-y)/r,(p.getZ(i)-z)/r,y*7+z*13,1)
  }
  mesh.geometry.setAttribute('nozzle',jet)
  return (t,power)=>{
    time.value=t
    gain.value=power
  }
}
