import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {torches} from './fleets/torches.js'
import {flames} from './fleets/flames.js'

const vertex=`
attribute vec3 heading;
attribute float radius,slot;
varying vec2 trail;
uniform vec4 motors[HULLS];
varying vec4 motor;
void main(){
  trail=uv;
  motor=motors[int(slot)];
  vec3 p=(modelViewMatrix*vec4(position,1.)).xyz;
  vec3 tangent=mat3(modelViewMatrix)*heading;
  vec3 width=cross(tangent,p);
  p+=width/max(.0001,length(width))*uv.y*radius*(SPREAD+.21*motor.w);
  gl_Position=projectionMatrix*vec4(p,1.);
}`
const fragment=`
varying vec2 trail;
varying vec4 motor;
uniform float time;
void main(){
  float u=trail.x;
  float pressure=clamp(motor.w,0.,1.61);
  float slip=sin(29.*u-18.*time)+.57*cos(63.*u-23.*time);
  float ripple=sin(u*77.-22.*time+4.8*trail.y+.45*slip);
  float d=abs(trail.y+u*(slip*.031+ripple*.017))/(1.-.26*u);
  float node=abs(sin((21.+3.7*pressure)*u+7.*u*u-.39*sin(time*6.+.47*slip)));
  float taper=.37-.21*node+.035*ripple;
  float white=exp(-36.*d*d-4.9*u);
  float inner=exp(-17.*d*d-2.32*u);
  float diamonds=exp(-428.*(d-taper)*(d-taper))*(1.-u);
  float glow=exp(-4.26*d*d-1.99*u);
  float band=exp(-122.*(d-.396)*(d-.396)-8.*u);
  float tail=1.-smoothstep(.47,1.,u);
  vec3 col=vec3(.77,.91,1.)*(white*2.46+band*.69);
  col+=motor.rgb*(glow*.53+diamonds*.42+inner*(1.46-.61*node)+white*2.1);
  col*=tail*pressure*(.983+.043*slip+.068*ripple);
  gl_FragColor=vec4(col,1.);
}`

// Flight supplies the exact sampling function and gain. Transit toggles the
// hull's strip range independently of the rest of the fleet.
export function exhaust(color,flame='ion'){
  const tint=new T.Color(color)
  type Sample=(t:number,position:T.Vector3,rotation:T.Quaternion)=>void
  const drive:((t:number,sample:Sample,gain:number)=>void)&{
    sample?:Sample,motor?:T.Vector4,mesh?:{visible:boolean},flame?:string
  }=function(t,sample,gain){
    drive.sample=sample
    drive.motor.w=gain
  }
  drive.motor=new T.Vector4(tint.r,tint.g,tint.b,1)
  drive.mesh={visible:true}
  drive.flame=flame
  return drive
}

// Transparent hull reviews and captures composite in premultiplied RGBA.
// Keep the original additive RGB while leaving the empty corners clear.
const lightOutput=source=>`
${source.slice(0,source.lastIndexOf('}'))}
  #include <colorspace_fragment>
  vec3 c=gl_FragColor.rgb;
  gl_FragColor.a=clamp(max(c.r,max(c.g,c.b)),0.,1.);
}`

const plumes={...torches,...flames}
const torch={name:'Ion exhaust',fragment,reach:8.4,history:.21,spread:2.08}

// One draw for every kind of drive in the fleet.
export function fleetExhaust(parent,actors,compact,ion=torch){
  const kinds=Map.groupBy(actors,(actor:{thrust:ReturnType<typeof exhaust>})=>actor.thrust.flame)
  const streams=[...kinds].map(([kind,ships])=>stream(parent,ships,compact,plumes[kind]??ion))
  return (t,rate)=>{for(const update of streams)update(t,rate)}
}

function stream(parent,actors,compact,{name,fragment,reach,history,spread,soot}){
  const steps=compact?8:18
  const uv=[],width=[],slot=[],index=[]
  const ranges=actors.map(({jets,thrust},hull)=>{
    const start=index.length,offset=uv.length/2
    for(const jet of jets)for(let i=0;i<=steps;i++){
      const a=uv.length/2
      uv.push(i/steps,-1,i/steps,1)
      width.push(jet[3],jet[3])
      slot.push(hull,hull)
      if(i<steps)index.push(a,a+1,a+2,a+1,a+2,a+3)
    }
    return {jets,thrust,offset,start,end:index.length}
  })
  const position=new T.BufferAttribute(new Float32Array(width.length*3),3).setUsage(T.DynamicDrawUsage)
  const heading=new T.BufferAttribute(new Float32Array(width.length*3),3).setUsage(T.DynamicDrawUsage)
  const geo=new T.BufferGeometry().setIndex(index)
  geo.setAttribute('position',position).setAttribute('heading',heading)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2)).setAttribute('radius',new T.Float32BufferAttribute(width,1))
  geo.setAttribute('slot',new T.Float32BufferAttribute(slot,1))
  const time={value:0},motors={value:actors.map(actor=>actor.thrust.motor)}
  const mat=fxMaterial({vertex,fragment:soot?fragment:lightOutput(fragment),defines:{HULLS:actors.length,SPREAD:spread.toFixed(2)},uniforms:{motors,time},
    // Soot covers the sky behind it, every other plume only adds light.
    ...(soot?{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}:{blending:T.AdditiveBlending,premultipliedAlpha:true}),
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const mesh=new T.Mesh(geo,mat)
  mesh.name=name
  mesh.frustumCulled=false
  parent.add(mesh)
  // Repack only the index buffer on entry, destruction or reverse seek.
  const source=geo.index.array.slice()
  geo.index.setUsage(T.DynamicDrawUsage)
  let previous=-1
  function select(mask){
    if(previous===mask)return
    previous=mask
    let used=0
    for(const {start,end,thrust} of ranges)if(thrust.mesh.visible){
      geo.index.array.set(source.subarray(start,end),used)
      used+=end-start
    }
    geo.index.needsUpdate=true
    geo.setDrawRange(0,used)
    mesh.visible=used>0
  }
  const origin=new T.Vector3(),q=new T.Quaternion(),p=new T.Vector3(),dir=new T.Vector3()
  return (t,rate)=>{
    time.value=t*rate
    let mask=0
    for(let n=0;n<ranges.length;n++){
      const {jets,thrust,offset}=ranges[n]
      if(!thrust.mesh.visible)continue
      mask|=1<<n
      for(let i=0;i<=steps;i++){
        const u=i/steps
        thrust.sample(t-u*history*Math.min(thrust.motor.w,1)/rate,origin,q)
        dir.set(-1,0,0).applyQuaternion(q)
        for(let j=0;j<jets.length;j++){
          const [x,y,z,r]=jets[j],scale=(reach+.68*Math.sin(t*rate*11+j))*thrust.motor.w*r
          p.set(x-scale*u,y,z).applyQuaternion(q).add(origin)
          const a=offset+2*(j*(steps+1)+i)
          position.setXYZ(a,p.x,p.y,p.z).setXYZ(a+1,p.x,p.y,p.z)
          heading.setXYZ(a,dir.x,dir.y,dir.z).setXYZ(a+1,dir.x,dir.y,dir.z)
        }
      }
    }
    select(mask)
    if(mask)position.needsUpdate=heading.needsUpdate=true
  }
}
