import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {billow,cards,premultiplied} from '../combat/space/plume.js'

// One fan of molten slivers. The short-lived filament stays on the cut
// plane as the heat wave and the contact sparks sweep through the hull.
const vertex=`
attribute vec4 point,throwDir;
attribute vec4 gas;
uniform vec3 across,plane;
uniform float time,radius,duration,offset,core,quiet;
uniform mat4 pieces[2];
varying vec2 disc;
varying vec4 puff;
uniform vec2 limits;
varying vec4 streak;
void main(){
  float u=position.x*.5+.5,kind=point.w;
  disc=position.xy;
  puff=vec4(0.);
  if(kind>4.5){
    // A ruptured conduit vents along the seam. The core eruption then
    // expands freely between the diverging halves of the hull.
    float vent=gas.w;
    float age=mix(core,time,step(.5,vent))-throwDir.w;
    float t=max(0.,age),u=clamp(t/gas.x,0.,1.);
    vec3 hub=point.xyz;
    if(vent>.5)hub=(pieces[int(vent)-1]*vec4(hub,1.)).xyz;
    vec3 vapor=hub+throwDir.xyz*(.78*(1.-exp(-2.2*t))+.22*t);
    float grow=(.27+.94*(1.-exp(-7.*t))+.28*u)*step(0.,age)*step(age,gas.x);
    vec4 eye=modelViewMatrix*vec4(vapor,1.);
    float a=gas.y*6.283+(gas.y-.5)*t*2.7;
    vec2 quad=mat2(cos(a),sin(a),-sin(a),cos(a))*disc;
    eye.xy+=quad*gas.z*grow;
    gl_Position=projectionMatrix*eye;
    float heat=mix(1.71,1.08,step(.5,vent));
    puff=vec4(u,gas.y,heat*quiet,smoothstep(.0,.055,age)*smoothstep(.0,gas.z*2.,-eye.z));
    streak=vec4(.0,.0,.0,kind);
    return;
  }
  float width,power,hot;
  vec3 p,v;
  if(kind<.5){
    v=across;
    p=plane*offset+across*mix(limits.y,limits.x,u);
    width=.091*radius;
    power=smoothstep(.0,.035,time);
    hot=u;
  }else{
    float age=time-throwDir.w*duration;
    v=throwDir.xyz;
    float t=max(0.,age),drag=1.-exp(-3.2*t);
    float path=max(0.,drag-(1.-u)*(.039+.031*kind)*(1.-drag));
    p=point.xyz+v*path;
    width=(.0021+.00115*kind)*radius*(.29+.71*u);
    power=smoothstep(.0,.021,age)*(1.-smoothstep(.07,.38+kind*.083,t))*u*.7;
    hot=exp(-12.*t)*u;
  }
  if(power<=0.||time>duration+.73){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 view=(modelViewMatrix*vec4(p,1.)).xyz;
  vec3 side=cross(mat3(modelViewMatrix)*v,view);
  view+=side/max(.00001,length(side))*position.y*max(width,-view.z*.00093);
  if(kind<.5)view*=1.-min(.54,1.08*radius/max(1.,-view.z));
  streak=vec4(position.y,power,hot,kind);
  gl_Position=projectionMatrix*vec4(view,1.);
}`

const fragment=`
#define main billowPixel
${billow}
#undef main
varying vec4 streak;
uniform vec3 heat,burn;
uniform float time,duration;
void main(){
  if(streak.w>4.5){billowPixel();return;}
  float d=abs(streak.x),hot=streak.z,power=streak.y;
  if(streak.w<.5){
    float u=streak.z,a=time-u*duration;
    power*=(1.-pow(abs(2.*u-1.),3.))*smoothstep(-.037,.004,a)*exp(-10.2*max(0.,a));
    hot=1.;
  }
  float glow=exp(-d*d*5.2);
  float core=exp(-d*d*(streak.w<.5?277.:15.));
  vec3 plasma=streak.w<.5?vec3(.98,.11,.025):mix(burn,heat,hot);
  vec3 color=plasma*glow*.71+mix(heat,vec3(.87,.97,1.),hot)*core*3.4;
  gl_FragColor=vec4(color*power,0.);
}`

export function cutStreak(data,uniforms,context){
  const vertices=[0,0,0,0],directions=[0,0,0,0]
  const {random,big}=context,{position,normal}=data.debris.attributes
  const p=new T.Vector3(),v=new T.Vector3()
  const {x:min,y:max}=uniforms.limits.value
  const sparks=big?158:72
  for(let i=0;i<sparks;i++){
    const j=Math.floor(random()*position.count)
    p.fromBufferAttribute(position,j)
    v.fromBufferAttribute(normal,j)
    v.addScaledVector(data.normal,(i%2?1:-1)*random()*1.17)
      .addScaledVector(data.across,-.27-random()*.58)
      .addScaledVector(data.along,(i%3?1:-1)*random()*.63)
      .normalize().multiplyScalar(uniforms.radius.value*(.19+1.03*random()))
    vertices.push(p.x,p.y,p.z,3+random())
    directions.push(v.x,v.y,v.z,(max-p.dot(data.across))/(max-min))
  }
  const gas=Array(vertices.length).fill(0)
  const {manner}=context,size=uniforms.radius.value
  const vents=big?14:7,clouds=big?24:16
  for(let i=0;i<vents+clouds;i++){
    const vent=i<vents,sign=i%2?1:-1
    const a=2.39996*i+random()*.38
    p.fromBufferAttribute(position,Math.floor(random()*position.count))
    if(vent){
      v.copy(data.normal).multiplyScalar(-sign*.18).addScaledVector(data.across,.54*Math.cos(a))
        .addScaledVector(data.along,.43*Math.sin(a))
    }else{
      p.multiplyScalar(.16)
      v.copy(data.across).multiplyScalar(Math.cos(a)).addScaledVector(data.along,Math.sin(a))
        .addScaledVector(data.normal,.63*(random()-.5)).multiplyScalar(.22+.68*random())
    }
    const delay=vent?uniforms.duration.value*(max-p.dot(data.across))/(max-min)+.014+random()*.26:random()*.153
    const life=(vent?.51:.98)+random()*(big?1.12:.64)
    const radius=size*(vent?.047+.058*random():.124+.158*random())
    v.multiplyScalar(size)
    vertices.push(p.x,p.y,p.z,5)
    directions.push(v.x,v.y,v.z,delay)
    gas.push(life,random(),radius,vent?(sign>0?2:1):0)
  }
  const geo=cards({point:[vertices,4],throwDir:[directions,4],gas:[gas,4]})
  const color=hex=>({value:new T.Color(hex)})
  const material=fxMaterial({vertex,fragment,chunks:['hash21_a','n2'],...premultiplied,
    side:T.DoubleSide,forceSinglePass:true,uniforms:{...uniforms,
      fireColor:color(manner.fire),hotColor:color(manner.hot),ashColor:color(manner.ash),soot:{value:manner.soot}}})
  const mesh=new T.Mesh(geo,material)
  mesh.name='Laser sweep and ejected melt'
  mesh.renderOrder=10
  return mesh
}
