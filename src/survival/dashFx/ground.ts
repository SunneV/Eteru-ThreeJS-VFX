import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {uploadPrefix} from '../../combat/uploads.js'
import {MAX_TRAILS} from '../movement.js'

// The sheet is clipped to the traversable segments. Its fibres grow
// along the dash. Wind, crack spacing and grain are fixed in world units.
const vertex=`
  attribute vec4 lineEnds,params;
  varying vec2 vPoint,vFloor;
  varying vec4 vState;
  void main(){
    vec2 d=lineEnds.zw-lineEnds.xy;
    float span=max(.001,length(d)),r=params.x;
    vec2 dir=d/span;
    vec2 side=vec2(dir.y,-dir.x);
    vec2 p=lineEnds.xy+d*uv.x+side*position.y*r*1.08;
    vFloor=p;
    vPoint=vec2(uv.x*span,position.y);
    vState=vec4(span,params.yzw);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.033,p.y,1.);
  }`
const fragment=`
  varying vec2 vPoint,vFloor;
  varying vec4 vState;
  float plates(vec2 p){
    vec2 cell=floor(p);
    vec2 local=fract(p);
    vec2 near=vec2(4.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 off=vec2(float(i),float(j));
      vec2 h=cell+off;
      vec2 jitter=vec2(noise(h*14.37),noise(h.yx*18.7+3.1));
      vec2 q=off+.13+.74*jitter-local;
      float d=dot(q,q);
      near=vec2(min(d,near.x),min(near.y,max(near.x,d)));
    }
    return sqrt(near.y)-sqrt(near.x);
  }
  void main(){
    float span=vState.x,age=vState.y,fade=vState.z,type=vState.w;
    float x=vPoint.x;
    vec2 p=vFloor;
    float grain=noise(p*4.6)+.19*noise(p*15.);
    float edge=abs(vPoint.y)+.22*(grain-.31)+.035*sin(x*22.);
    float mask=(1.-smoothstep(.72,1.,edge))*smoothstep(0.,.16,min(x,span-x));
    if(mask<.008)discard;
    float front=age*42.-x;
    float alpha=mask*fade*smoothstep(-.4,.63,front);
    float frost=1.-smoothstep(.0,2.1,abs(front));
    vec3 outColor;
    if(type<.5){
      float heat=noise(p*3.+vec2(.31,age*3.1)+grain);
      float fire=smoothstep(.56,1.02,heat*.71+grain*.44+.21*(1.-edge));
      outColor=mix(vec3(.118,.014,.006),vec3(1.84,.19,.012),fire);
      outColor+=vec3(.62,.27,.005)*fire*frost;
    }else{
      float cell=plates(p*1.93+grain*.17);
      float crack=1.-smoothstep(.007,.042,cell);
      float light=.25*grain+.46*(1.-edge)+.24*sin(9.*cell);
      if(type<1.5){
        float flash=pow(max(0.,cos(age*5.3-x*2.7+grain)),12.);
        outColor=mix(vec3(.014,.092,.29),vec3(.156,.738,1.),light);
        outColor+=vec3(.71,1.,1.4)*(.57*crack+frost+.51*flash);
      }else{
        outColor=mix(vec3(.049,.021,.015),vec3(.32,.147,.044),light);
        outColor+=vec3(.96,.41,.068)*crack*(.6+.5*frost);
      }
    }
    gl_FragColor=vec4(outColor,.82*alpha);
  }`
const tones={fire:0,ice:1,earth:2}
export function groundWake(parent){
  const limit=MAX_TRAILS*8
  const buffer=()=>[new Float32Array(limit*4),4,true]
  const g=instancedPlane({count:0,attributes:{lineEnds:buffer(),params:buffer()}})
  const {lineEnds,params}=g.attributes
  const mesh=new T.Mesh(g,fxMaterial({vertex,fragment,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true,fragmentChunks:['hash21_a','noise2d']}))
  mesh.name='Elemental ground'
  mesh.frustumCulled=mesh.visible=false
  mesh.renderOrder=1
  parent.add(mesh)
  let count=0
  function section(s,d,age,fade,t){
    if(count===limit)return
    lineEnds.setXYZW(count,s.ax,s.az,s.ax+(s.bx-s.ax)*t,s.az+(s.bz-s.az)*t)
    params.setXYZW(count,d.radius,age,fade,tones[d.element])
    count++
  }
  function put(d,age,fade,t){
    if(d.segments){
      for(const s of d.segments)section(s,d,age,fade,1)
    }else section(d,d,age,fade,t)
  }
  function flush(){
    mesh.visible=count>0
    g.instanceCount=count
    uploadPrefix(lineEnds,count)
    uploadPrefix(params,count)
    count=0
  }
  return {put,flush}
}
