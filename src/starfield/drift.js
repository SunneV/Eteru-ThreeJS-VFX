import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {mulberry32} from '../core/rng.js'

// The grains stay in world space while the camera turns. Fade each one
// before wrapping its cell and bend its path around the moving bow.
const vertex=`
attribute vec4 grain;
uniform vec3 velocity;
uniform vec4 ship,origin;
uniform vec3 flash;
uniform float time,impulse;
uniform vec2 pixels;
varying vec4 light;
varying vec3 axis;
void main(){
  vec3 flow=grain.xyz*.085;
  vec3 local=mod(position-cameraPosition+flow*time+29.,58.)-29.;
  float d=length(local);
  float zone=smoothstep(1.05,4.,d)*(1.-smoothstep(19.,28.5,d));
  vec3 at=cameraPosition+local;
  vec3 radial=at-ship.xyz;
  float hull=length(radial);
  vec3 normal=radial/max(.01,hull);
  float speed=length(velocity);
  float head=dot(velocity,normal);
  float clear=max(0.,ship.w*1.07-hull);
  float wake=1.-smoothstep(ship.w,ship.w+3.4,hull);
  local+=normal*(clear+wake*speed*.21);
  vec3 drift=flow-velocity+normal*max(0.,head)*wake*.81;
  // A shock carries nearby particles outward, strongest near its origin.
  vec3 delta=at-origin.xyz;
  float distanceToBlast=length(delta);
  float age=time-origin.w;
  float reached=age-distanceToBlast*.061;
  float kick=max(0.,min(1.,reached*3.1))*impulse;
  float fade=1.-smoothstep(6.,22.,distanceToBlast);
  vec3 push=delta/max(.01,distanceToBlast)*fade;
  local+=push*kick*(1.-smoothstep(.66,2.,reached));
  float front=smoothstep(-.072,.048,reached)*(1.-smoothstep(.04,.48,reached))*impulse*fade;
  drift+=push*front*5.7;
  vec4 eye=vec4(mat3(viewMatrix)*local,1.);
  vec4 pos=projectionMatrix*eye;
  vec4 rate=projectionMatrix*vec4(mat3(viewMatrix)*drift,0.);
  float z=max(.35,pos.w);
  vec2 slope=(rate.xy-pos.xy*rate.w/z)/z*pixels*vec2(1.,-1.);
  float lengthPx=length(slope)*.009;
  float size=clamp((.015+.044*grain.w)*pixels.y/z,1.3,6.1);
  float trail=clamp(lengthPx/size,0.,4.);
  vec2 tangent=lengthPx>.001?normalize(slope):vec2(1.,0.);
  axis=vec3(tangent,1.+trail);
  gl_PointSize=size*axis.z;
  gl_Position=pos;
  float glint=max(0.,sin(time*(1.+grain.z)+grain.x*52.));
  float shine=glint*glint*glint*glint;
  vec3 tone=mix(vec3(.48,.69,.97),vec3(1.,.77,.5),smoothstep(.58,.93,grain.y));
  light=vec4(mix(tone,flash,clamp(front,0.,1.)),zone*(.18+grain.w*.45+.22*shine+front*.62));
}`

const fragment=`
varying vec4 light;
varying vec3 axis;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float y=dot(q,vec2(-axis.y,axis.x))*axis.z;
  float x=dot(q,axis.xy);
  float core=1.-smoothstep(.016,.68,x*x+y*y);
  gl_FragColor=vec4(light.rgb,light.a*core*(.7+.3*x));
}`

export function drift(scene,quality){
  const count=2480,next=mulberry32(4468)
  const vertices=new Float32Array(count*3),grains=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    for(let n=0;n<3;n++){
      vertices[i*3+n]=next()*58
      grains[i*4+n]=next()*2-1
    }
    grains[i*4+3]=next()**3
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(vertices,3))
  geo.setAttribute('grain',new T.BufferAttribute(grains,4))
  const velocity={value:new T.Vector3()},ship={value:new T.Vector4()},origin={value:new T.Vector4()}
  const time={value:0},pixels={value:new T.Vector2()},impulse={value:0},flash={value:new T.Color()}
  const uniforms={velocity,ship,origin,time,pixels,impulse,flash}
  const material=fxMaterial({vertex,fragment,uniforms,depthWrite:false,colorspace:false,
    transparent:true,blending:T.AdditiveBlending})
  const mesh=new T.Points(geo,material)
  mesh.frustumCulled=mesh.visible=false
  mesh.name='Local interstellar dust'
  scene.add(mesh)
  function pulse(point,color,at,power){
    if(power<impulse.value&&at-origin.value.w<.74)return
    origin.value.set(point.x,point.y,point.z,at)
    flash.value.copy(color).convertLinearToSRGB()
    impulse.value=power
  }
  function update(pilot,clock,width,height){
    mesh.visible=!!pilot
    if(!pilot){
      impulse.value=0
      return
    }
    geo.setDrawRange(0,Math.round(count*(quality?.density??1)))
    time.value=clock
    pixels.value.set(width,height)
    const {x,y=0,z,heading,velocity:speed,climb=0,radius}=pilot
    ship.value.set(x,y,z,radius)
    velocity.value.set(speed*Math.cos(heading),climb,speed*Math.sin(heading))
  }
  return {update,pulse}
}
