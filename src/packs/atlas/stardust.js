import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {dynamics} from './dynamics.js'
import {tracer} from './starFlow.js'
import {ease} from './flightMotion.js'

const vertex=`
  attribute vec4 origin;
  attribute vec4 previous;
  varying vec2 uv0;
  varying float lengthRatio,gain,rare;
  void main(){
    vec4 head=modelViewMatrix*vec4(origin.xyz,1.);
    vec4 tail=modelViewMatrix*vec4(previous.xyz,1.);
    vec2 motion=head.xy-tail.xy;
    float len=length(motion);
    vec2 dir=len>.00001?motion/len:vec2(1.,0.);
    rare=previous.w;
    float r=(.008+rare*.032)*length(modelViewMatrix[0].xyz);
    r=max(r,-head.z*.0019);
    lengthRatio=min(13.,len/r);
    uv0=vec2(mix(-1.-lengthRatio,1.,uv.x),position.y);
    head.xy+=(dir*uv0.x+vec2(-dir.y,dir.x)*uv0.y)*r;
    gain=origin.w;
    gl_Position=projectionMatrix*head;
  }
`
const fragment=`
  varying vec2 uv0;
  varying float lengthRatio,gain,rare;
  uniform vec3 tint;
  void main(){
    vec2 d=abs(uv0);
    float r=length(d);
    float bulb=exp(-r*r*10.)+.27*exp(-r*r*4.);
    float ray=exp(-min(d.x,d.y)*18.-r*2.7)*rare;
    float tail=clamp(1.+uv0.x/max(.01,lengthRatio),0.,1.);
    float streak=uv0.x<0.?exp(-d.y*12.)*tail*tail*.7:0.;
    float light=gain*(bulb+2.7*ray+streak);
    if(light<.004)discard;
    gl_FragColor=vec4(mix(tint,vec3(1.,.95,.68),rare*.78)*2.1,light);
  }
`

export function stardust(group,r,rand){
  const count=Math.floor((r.lod>=2||r.quality==='eco'?2600:9600)*Math.min(1.6,r.density??1))
  const geometry=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(2,2)
  geometry.setIndex(quad.index)
  geometry.setAttribute('position',quad.attributes.position)
  geometry.setAttribute('uv',quad.attributes.uv)
  const channel=key=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
    geometry.setAttribute(key,a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const head=channel('origin'),tail=channel('previous')
  geometry.instanceCount=count
  const material=fxMaterial({vertex,fragment,uniforms:{tint:{value:new T.Color(r.colors[1])}},
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide})
  material.forceSinglePass=true
  const stars=new T.Mesh(geometry,material)
  stars.name='Sword tracers'
  stars.renderOrder=8
  stars.frustumCulled=false
  group.add(stars)
  const transport=dynamics(r),p=new T.Vector3(),q=new T.Vector3()
  return (t,wx,wz)=>{
    stars.visible=t>0&&t<20.95
    if(!stars.visible)return
    const map=transport([],t/21,wx,wz)
    const gain=ease(t*6)*(1-ease((t-19.8)/1.15))
    const moving=ease((t-.35)*3)*(1-ease((t-5.8)/1.2))
    for(let i=0;i<count;i++){
      const glow=tracer(i,t,rand,p)
      const rare=rand(i+2303)**8
      if(moving&&rare>.07)tracer(i,t-moving*(.034+.087*rare),rand,q)
      else q.copy(p)
      if(map){map(p,.24);map(q,.24)}
      head.setXYZW(i,p.x,p.y,p.z,glow*gain*(.37+.63*rare))
      tail.setXYZW(i,q.x,q.y,q.z,rare)
    }
    head.needsUpdate=tail.needsUpdate=true
  }
}
