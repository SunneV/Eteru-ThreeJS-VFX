import {polar as glslPolar,rot as glslRot} from '../../core/glsl/math.js'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/index.js'
import * as T from 'three'
import {profileSamples,mountProfile} from './profileBatch.js'

const shared=`
    uniform vec3 chroma,diffuse,pale;
    uniform vec2 gust;
    uniform float time,phase,sizeFactor,speedFactor,turb,mode,style,heat,magma,ramp,pivot,substance;
    varying vec4 flow,props;
    varying vec2 uv0;
    const float tau=6.28318530718;
    ${glslPolar}
    ${glslRot}
    float pulse(float u){return (.79+.13*cos(u*9.4)+.04*sin(u*22.3)+.09*sin(u*4.74));}
    vec3 temp(float z){
      vec3 deep=mix(vec3(.33,.018,.002),chroma,magma);
      vec3 mid=mix(vec3(1.,.153,.019),diffuse,magma);
      vec3 tip=mix(vec3(1.,.68,.22),pale,magma);
      vec3 e=mix(deep,mid,smoothstep(.04,.66,z));
      return mix(e,tip,smoothstep(.58,1.07,z))*(.44+3.46*z*z);
    }
  `
const noise=`
    uniform sampler2D noiseMap;
    float sampleField(vec3 p){
      vec3 i=floor(p),u=fract(p);
      u=u*u*(3.-2.*u);
      vec2 n=texture2D(noiseMap,(i.xy+u.xy+i.z*vec2(37.,17.)+.5)/256.).rg;
      return mix(n.x,n.y,u.z);
    }
    const mat3 twist=mat3(.00,.8,.60,-.8,.36,-.48,-.60,-.48,.64);
    float field(vec3 p){
      float a=sampleField(p)*.49;
      p=twist*p*2.07+41.1;
      a+=sampleField(p)*.262;
      p=twist*p*2.03+12.21;
      a+=sampleField(p)*.14;
      p=twist*p*2.08+7.82;
      a+=sampleField(p)*.072;
      p=twist*p*2.04+16.8;
      return a+sampleField(p)*.036;
    }
  `

export function createPlumeBatch({group,uniforms,detail,random}){
  return function draw(name,count,order,vertex,fragment,{segments=1,add=false,volume=true,solid=false}={}){
    // A flue needs axial subdivisions for its rolled lip and inner wall.
    const widthSegments=solid?Math.max(14,Math.round(detail*36)):1
    const num=Math.max(1,Math.round(count))
    const attributes=profileSamples(num,random,.5)
    const geometry=instancedPlane({segX:widthSegments,segY:segments,count:num,attributes})
    const material=fxMaterial({
      uniforms,transparent:!solid,depthWrite:solid,side:T.DoubleSide,forceSinglePass:true,
      blending:add?T.AdditiveBlending:T.NormalBlending,chunks:['sat'],
      vertex:shared+`
        attribute vec4 jitter,samples;
        void main(){
          float t=time,age=phase,a=jitter.x,b=jitter.y,c=jitter.z,d=jitter.w;
          float e=samples.x,f=samples.y,i=samples.z,j=samples.w;
          float angle=tau*fract(j*.381966+f*.08+pivot);
          float source=mode==3.&&substance!=22.?mix(-1.,1.,step(.5,mod(j,2.))):0.;
          float src=source*(substance==4.?.36:.78);
          float rate=speedFactor;
          float swirl=(mode==1.?2.62:mode==7.?1.73:1.)*turb;
          float op=mode==0.?.72:mode==4.?1.32:1.;
          float spread=sizeFactor;
          vec2 wind=gust*(mode==5.?2.15:mode==7.?1.52:1.);
          float rad=.5;
          vec3 pos=vec3(0.);
          vec2 bill=vec2(0.);
          float zoom=length(modelViewMatrix[0].xyz);
          props=jitter;uv0=position.xy;flow=vec4(0.);
          ${vertex}
          vec4 mv=modelViewMatrix*vec4(pos,1.);
          mv.xy+=bill*zoom;
          gl_Position=projectionMatrix*mv;
        }`,
      fragment:shared+(volume?noise:'')+`
        void main(){
          vec2 q=uv0;
          float t=time,s=flow.z,u=flow.y;
          float alpha=0.;
          vec3 col=vec3(0.);
          ${fragment}
          alpha=sat(alpha*flow.x*ramp);
          if(alpha<.001)discard;
          if(style>.35){
            float steps=style>.92?4.:9.;
            col=mix(col,floor(col*steps+.45)/steps,style*.84);
            alpha=mix(alpha,floor(alpha*steps+.5)/steps,style*smoothstep(.08,.27,alpha));
          }
          gl_FragColor=vec4(max(vec3(.0),col),alpha);
        }`
    })
    mountProfile(group,geometry,material,'Transport · '+name,order)
  }
}
