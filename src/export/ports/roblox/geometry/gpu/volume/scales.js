import {InstancedBufferAttribute} from 'three'
import {quadGrid} from '../quads.js'

// Keep samples across both distinct emission periods. Taking the first
// visible IDs makes every spark land early and leaves a hole at the hinge.
function cohorts(source){
  const {seat,trait}=source.attributes
  const ids=[],phases=[[],[]]
  for(let i=0;i<trait.count;i++)phases[Number(trait.getW(i)<0)].push(i)
  for(const phase of phases){
    const n=Math.min(phase.length,208)
    for(let i=0;i<n;i++)ids.push(phase[Math.floor((i+.27+.46*((i*.61803398875)%1))*phase.length/n)])
  }
  const geometry=quadGrid(source,2)
  for(const [name,attr] of Object.entries({seat,trait})){
    const dst=new InstancedBufferAttribute(new Float32Array(ids.length*4),4)
    for(let i=0;i<ids.length;i++)dst.copyAt(i,attr,ids[i])
    geometry.setAttribute(name,dst)
  }
  geometry.instanceCount=ids.length
  return geometry
}

// Preserve each falling scale's authored flight and hinge launch. The
// particle pool wraps these local axes in a closed six-vertex body.
export function scales(source,{vertexShader:vs,fragmentShader}){
  const cut=vs.lastIndexOf('vec4 mv=modelViewMatrix*vec4(a.xyz,1.)')
  if(cut<0||!vs.includes('shedAt(seat.zw')||!vs.includes('vec4 a=mote(life),b=mote(life+.006);'))return null
  const vertex=vs.slice(0,cut)+`
    vec3 travel=b.w>0.?b.xyz-a.xyz:vec3(0.);
    float speed=length(travel);
    vec3 along=speed>1e-5?travel/speed:vec3(0.,1.,0.);
    vec3 crosswise=cross(along,vec3(cos(trait.x*6.28),.3,sin(trait.x*6.28)));
    if(dot(crosswise,crosswise)<.0001)crosswise=cross(along,vec3(0.,1.,0.));
    float size=min(a.w,.034)*(trait.w<0.?2.1:mix(1.35,2.36,smoothstep(.04,.44,uReturn-uT)));
    vec3 delta=position.x*normalize(crosswise)+position.y*along*(1.+min(1.86,speed*24.));
    face=position.xy;vSeat=seat;vTrait=trait;vSpeed=speed;
    gl_Position=a.w>0.?modelMatrix*vec4(a.xyz+size*delta,1.):vec4(0.);
  }`
  const geometry=cohorts(source)
  return {geometry,instances:geometry.instanceCount,vertex,fragment:fragmentShader,spark:true,importance:21,share:16}
}
