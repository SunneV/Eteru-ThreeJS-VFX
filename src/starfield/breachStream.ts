import * as T from 'three'
import {fxMaterial} from '../core/material.js'

// A short anchored strip for a cut, an escaping jet or an electric arc.
// Only the narrow axis faces the camera. Its depth follows the two ends.
export const plume=0,arc=1,cut=2

const vertex=`
attribute vec4 foot,tip,radiance;
uniform vec2 viewport;
varying vec4 lane,light;
void main(){
  vec4 a=projectionMatrix*viewMatrix*vec4(foot.xyz,1.);
  vec4 b=projectionMatrix*viewMatrix*vec4(tip.xyz,1.);
  if(min(a.w,b.w)<.25){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 p=(b.xy/b.w-a.xy/a.w)*viewport;
  float span=length(p);
  vec2 dir=span>.001?p/span:vec2(1.,0.);
  vec4 clip=mix(a,b,position.x);
  float scale=projectionMatrix[1][1]*viewport.y/clip.w;
  // The actual half-width is radius / 2 in device pixels. Retain a
  // sampled core on distant escort-sized targets at reduced resolution.
  float radius=clamp(foot.w*scale,6.4,max(6.4,viewport.y*.144));
  // A nearly end-on vent resolves to a small hot point at the opening.
  vec2 shift=dir*(position.x-.5)*max(0.,radius*.92-span);
  shift+=vec2(-dir.y,dir.x)*position.y*radius;
  clip.xy+=shift*clip.w/viewport;
  gl_Position=clip;
  lane=vec4(position.xy,tip.w,radiance.w);
  light=vec4(radiance.rgb,1./radius);
}`

const fragment=`
varying vec4 lane,light;
uniform float time;
void main(){
  float u=lane.x,v=lane.y,phase=fract(lane.z)*6.2831853;
  float flow=phase-time*13.7;
  float border=4.*u*(1.-u);
  float d,mask,fire;
  if(lane.z<1.){
    // A pressure-driven, tapered tongue with an incandescent core.
    float pulse=sin(u*9.+flow);
    float strand=sin(u*19.+flow*1.63);
    float path=u*(.12*pulse+.069*strand);
    float shocks=sin(21.*u+flow*.31);
    d=abs(v-path)/(.91-.62*u+.12*strand+.05*shocks);
    mask=(1.-smoothstep(.29,.92+.08*pulse,u))*(.73+.15*pulse+.12*shocks);
    fire=exp(-2.87*u);
  }else if(lane.z<2.){
    // Pin both ends of a broken, re-striking path. The smaller bends
    // change on discharge, never on a frame-dependent random timer.
    float tick=floor(time*17.+phase);
    vec2 node=floor(u*7.)+vec2(0.,1.);
    vec2 corners=fract(sin(node*17.53+tick*2.7+phase)*1347.162);
    float path=border*(mix(corners.x,corners.y,fract(u*7.))-.5);
    d=abs(v-path)/(.19+light.a*2.1);
    mask=.46+.47*border;
    fire=1.;
  }else{
    d=abs(v)/(.38+.09*sin(u*15.+phase));
    mask=border*(.84+.16*cos(u*21.+flow));
    fire=.74;
  }
  float core=exp(-15.*d*d),glow=exp(-4.*d*d);
  vec3 heat=light.rgb*(.77+.34*core)+vec3(1.,.91,.73)*fire*core;
  gl_FragColor=vec4(heat,glow*mask*lane.w);
}`

// A single instanced draw for every active wound, including in Eco.
// Positions live in world space alongside the free particles.
export function breachStream(parent,limit){
  const stream=new T.InstancedInterleavedBuffer(new Float32Array(limit*12),12)
  stream.setUsage(T.DynamicDrawUsage)
  const geometry=new T.InstancedBufferGeometry()
  geometry.instanceCount=0
  geometry.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3))
  geometry.setIndex([0,1,2,0,2,3])
  for(const [i,name] of ['foot','tip','radiance'].entries()){
    geometry.setAttribute(name,new T.InterleavedBufferAttribute(stream,4,i*4))
  }
  const time={value:0},viewport={value:new T.Vector2(1,1)}
  const material=fxMaterial({vertex,fragment,uniforms:{time,viewport},transparent:true,
    blending:T.AdditiveBlending,colorspace:false,depthWrite:false})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Hull ruptures'
  mesh.frustumCulled=mesh.visible=false
  mesh.renderOrder=18
  mesh.onBeforeRender=renderer=>renderer.getDrawingBufferSize(viewport.value)
  parent.add(mesh)
  let count=0
  function add(a,b,width,kind,phase,color,brightness){
    if(count===limit||brightness<.012)return
    const data=stream.array,i=count++*12
    a.toArray(data,i)
    data[i+3]=width
    b.toArray(data,i+4)
    data[i+7]=kind+phase*.99
    color.toArray(data,i+8)
    data[i+11]=brightness
  }
  function draw(clock){
    time.value=clock
    geometry.instanceCount=count
    mesh.visible=count>0
    if(!count)return
    stream.clearUpdateRanges()
    stream.addUpdateRange(0,count*12)
    stream.needsUpdate=true
    count=0
  }
  return {add,draw}
}
