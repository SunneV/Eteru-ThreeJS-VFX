import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {breath} from './finale.js'

// One draw of strokes with three roles. 0: hot splinters of the real plates.
// 1: light that is sucked into the reactor before it goes. 2: slow embers
// that hang around the wreck for seconds.
const vertex=`
attribute vec4 eject,seed;
attribute vec4 surface;
uniform float time,core;
varying vec4 trail;
varying float cold;
void main(){
  float u=position.x,edge=position.y;
  float age=time-eject.w,role=surface.w;
  float t=max(0.,age),power=0.,width=0.,s=0.;
  vec3 p,heading=eject.xyz;
  if(role<.5){
    float life=clamp(t/(.78+1.6*seed.z),0.,1.);
    power=(1.-life)*(1.-life)*smoothstep(0.,.032,age);
    float drag=(1.-exp(-.82*t));
    float q=max(0.,drag-(1.-u)*(.04+.07*seed.x)*(1.-life));
    p=surface.xyz+eject.xyz*q*1.3;
    p.y+=q*q*(1.12*seed.y-.4);
    p.z+=q*q*cos(q*12.+seed.x*53.)*.5;
    width=(.012+.018*seed.w)*(.18+.82*power);
  }else if(role<1.5){
    float v=clamp(t/(.2+.16*seed.x),0.,1.);
    float head=1.-v*v,tail=min(1.,head+.34*v*(1.-u));
    s=mix(tail,head,u);
    float swirl=1.6*(1.-s)*seed.y;
    vec3 side=normalize(cross(eject.xyz,vec3(.31,.83,.46)));
    p=surface.xyz*.35+(eject.xyz*cos(swirl)+side*length(eject.xyz)*sin(swirl)*.5)*s;
    power=smoothstep(0.,.25,v)*(1.-smoothstep(.93,1.,v))*step(0.,age);
    width=.009+.016*seed.w;
  }else{
    float life=clamp(t/(2.6+3.*seed.z),0.,1.);
    float d=(1.-exp(-1.15*t));
    float wander=t*(.6+seed.y);
    p=surface.xyz+eject.xyz*d+vec3(sin(wander+seed.x*40.),cos(wander*1.3+seed.y*30.),sin(wander*.8+seed.w*20.))*.22*d;
    heading=vec3(seed.x-.5,seed.y-.5,seed.w-.5)+eject.xyz*.02;
    p+=normalize(heading)*(u-.5)*(.05+.1*seed.w+.25*exp(-3.*t));
    power=(1.-life)*(.45+.55*sin(t*(7.+9.*seed.x)+seed.y*50.))*smoothstep(0.,.05,age);
    width=.014+.018*seed.w;
  }
  vec3 view=(modelViewMatrix*vec4(p,1.)).xyz;
  vec3 v=mat3(modelViewMatrix)*heading;
  vec3 side=cross(v,view);
  width=max(width,-view.z*.0011)*(role>1.5?1.:.21+.79*u);
  view+=side/max(length(side),.00001)*edge*width;
  gl_Position=projectionMatrix*vec4(view,1.);
  trail=vec4(role>1.5?.8:u,edge,power,seed.x);
  cold=step(.5,role)*step(role,1.5);
}`
const fragment=`
varying vec4 trail;
varying float cold;
uniform vec3 fireColor,hotColor,coreColor;
void main(){
  float stripe=exp(-3.3*trail.y*trail.y);
  float strength=trail.z*stripe*(.12+1.72*trail.x*trail.x);
  float hot=smoothstep(.63,.98,trail.x)*trail.z*(.4+.6*trail.w);
  vec3 ember=mix(fireColor*1.3,hotColor*3.,hot);
  ember=mix(ember,coreColor*2.2,cold);
  gl_FragColor=vec4(ember,strength);
}`

export function spall(parent,shared,geometry,context){
  const {spec,manner,random,compact,impact,big,length,size}=context
  const {position,burst,normal,hub}=geometry.attributes
  const splinters=compact?102:Math.round(150+spec.mass*90)
  const inward=!big?0:compact?24:70,embers=compact?30:big?Math.round(120+spec.mass*40):60
  const surface=[],eject=[],seed=[]
  const a=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3()
  const add=(role,delay)=>{
    surface.push(a.x,a.y,a.z,role)
    eject.push(v.x,v.y,v.z,delay)
    seed.push(random(),random(),random(),random())
  }
  for(let i=0;i<splinters;i++){
    const j=Math.floor(random()*position.count)
    a.fromBufferAttribute(position,j)
    n.fromBufferAttribute(normal,j)
    v.set(burst.getX(j),burst.getY(j),burst.getZ(j))
    n.addScaledVector(a,.19).normalize().multiplyScalar(3.7+random()*(big?6+1.5*size:9))
    v.add(n).multiplyScalar(.69+.72*random())
    // One in four leaves during the chain, the rest with the core.
    add(0,big&&i%4===0?.05+(length-breath)*random():length+random()*.2)
  }
  const direction=()=>v.set(random()-.5,random()-.5,random()-.5).normalize()
  for(let i=0;i<inward;i++){
    a.copy(impact??a.set(0,0,0))
    direction().multiplyScalar(size*(.7+1.1*random()))
    add(1,length-breath-.14+random()*.27)
  }
  for(let i=0;i<embers;i++){
    const j=Math.floor(random()*hub.count)
    a.set(hub.getX(j),hub.getY(j),hub.getZ(j)).multiplyScalar(.7)
    direction().multiplyScalar(size*(.25+1.25*random()**1.5))
    add(2,length+random()*.3)
  }
  const indices=[],pos=[]
  for(let i=0;i<=5;i++){
    pos.push(i/5,-1,0,i/5,1,0)
    const k=i*2
    if(i<5)indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  const geo=new T.InstancedBufferGeometry().setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  for(const [name,values] of Object.entries({surface,eject,seed}))
    geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),4))
  geo.instanceCount=eject.length/4
  const color=hex=>({value:new T.Color(hex)})
  const mesh=new T.Mesh(geo,fxMaterial({vertex,fragment,depthWrite:false,transparent:true,side:T.DoubleSide,
    forceSinglePass:true,blending:T.AdditiveBlending,
    uniforms:{...shared,fireColor:color(manner.fire),hotColor:color(manner.hot),coreColor:color(manner.core)}}))
  mesh.name='Disintegrating plate spray'
  mesh.renderOrder=11
  parent.add(mesh)
  return mesh
}
