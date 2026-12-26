import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

// An ablating plate spits small, faster fragments. Their first position
// and initial velocity come from the parent section of the actual wreck.
const vertex=`
attribute vec4 eject,seed;
attribute vec3 surface;
uniform float time;
varying vec4 trail;
void main(){
  float u=position.x,edge=position.y;
  float age=time-eject.w;
  float t=max(0.,age);
  float span=.78+1.6*seed.z;
  float life=clamp(t/span,0.,1.);
  float heat=(1.-life)*(1.-life);
  float drag=1.-exp(-.82*t);
  float q=max(0.,drag-(1.-u)*(.033+.056*seed.x)*heat);
  vec3 p=surface+eject.xyz*(q*1.22);
  float scatter=sin(seed.z*92.+q*14.);
  p.y+=q*q*(1.12*seed.y+.67*scatter);
  p.z+=q*q*cos(q*12.+seed.x*53.)*.64;
  vec3 view=(modelViewMatrix*vec4(p,1.)).xyz;
  vec3 v=mat3(modelViewMatrix)*eject.xyz;
  vec3 side=cross(v,view);
  float width=(.011+.016*seed.w)*(.18+.82*heat);
  width=max(width,-view.z*.00078)*(.21+.79*u);
  view+=side/max(length(side),.00001)*edge*width;
  gl_Position=projectionMatrix*vec4(view,1.);
  trail=vec4(u,edge,smoothstep(.0,.032,age)*heat,seed.x);
}`
const fragment=`
varying vec4 trail;
void main(){
  float stripe=exp(-3.3*trail.y*trail.y);
  float strength=trail.z*stripe*(.12+1.72*trail.x*trail.x);
  float hot=smoothstep(.63,.98,trail.x)*trail.z*trail.w;
  vec3 ember=mix(vec3(1.37,.19,.021),vec3(3.2,1.81,.61),hot);
  gl_FragColor=vec4(ember,strength);
}`

export function spall(parent,time,fragments,spec,random,compact){
  const count=compact?99:Math.round(147+spec.mass*86)
  const {position,burst,normal}=fragments.attributes
  const indices=[],pos=[],surface=[],eject=[],seed=[]
  const a=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3()
  for(let i=0;i<count;i++){
    const j=Math.floor(random()*position.count)
    a.fromBufferAttribute(position,j)
    n.fromBufferAttribute(normal,j)
    v.fromBufferAttribute(burst,j)
    n.addScaledVector(a,.19).normalize().multiplyScalar(3.7+random()*11)
    v.add(n).multiplyScalar(.69+.72*random())
    const delay=burst.getW(j)+random()*.26
    surface.push(a.x,a.y,a.z)
    eject.push(v.x,v.y,v.z,delay)
    seed.push(random(),random(),random(),random())
  }
  for(let i=0;i<=5;i++){
    pos.push(i/5,-1,0,i/5,1,0)
    const k=i*2
    if(i<5)indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  const geo=new T.InstancedBufferGeometry().setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const attr=(values,size)=>new T.InstancedBufferAttribute(new Float32Array(values),size)
  geo.setAttribute('surface',attr(surface,3))
  geo.setAttribute('eject',attr(eject,4))
  geo.setAttribute('seed',attr(seed,4))
  geo.instanceCount=count
  const mat=fxMaterial({vertex,fragment,uniforms:{time},depthWrite:false,transparent:true,
    side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending})
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Disintegrating plate spray'
  mesh.frustumCulled=false
  mesh.renderOrder=11
  parent.add(mesh)
  return mesh
}
