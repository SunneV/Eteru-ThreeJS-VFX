import {polar as glslPolar,rot as glslRot} from '../../core/glsl/math.js'
import {fxMaterial} from '../../core/material.js'
import {instancedFromOwned} from '../../core/geometry/index.js'
import * as T from 'three'
import {profileSamples,mountProfile} from './profileBatch.js'

const shared=`
    uniform vec3 ink,mid,tip;
    uniform vec2 wind;
    uniform float tempo,phase,gain,launch,style,force,element,seedPhase,release;
    const float tau=6.28318530718;
    const float pi=3.14159265359;
    varying vec4 life,coord;
    ${glslPolar}
    ${glslRot}
    float random2(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float air(vec2 q){
      vec2 i=floor(q),p=fract(q);p=p*p*(3.-2.*p);
      return mix(mix(random2(i),random2(i+vec2(1.,0.)),p.x),
        mix(random2(i+vec2(.0,1.)),random2(i+vec2(1.)),p.x),p.y);
    }
    vec3 ramp(float x){
      float a=sat(x);
      return mix(mix(ink,mid,smoothstep(.02,.57,a)),tip,smoothstep(.53,1.08,a));
    }
  `

export function createEmpowerBatch({group,uniforms,detail,rand,toon}){
  return function draw(label,count,order,vertex,fragment,{divisions=1,add=true,sphere=false}={}){
    count=Math.max(1,Math.round(count))
    const attributes=profileSamples(count,rand,0)
    const source=sphere
      ?new T.SphereGeometry(1,Math.ceil(72*detail),Math.ceil(48*detail))
      :new T.PlaneGeometry(2,2,divisions,1)
    const geometry=instancedFromOwned(source,count,attributes)
    const mat=fxMaterial({
      uniforms,transparent:true,side:sphere?T.FrontSide:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      blending:add&&!toon?T.AdditiveBlending:T.NormalBlending,chunks:['sat','hash11_empower'],
      vertex:shared+`
        attribute vec4 jitter,samples;
        void main(){
          float t=tempo,a=jitter.x,b=jitter.y,c=jitter.z,d=jitter.w;
          float e=samples.x,f=samples.y,i=samples.z,j=samples.w;
          float u=uv.x,w=position.y;
          float delta=tau*i,point=phase;
          float zoom=length(modelViewMatrix[0].xyz);
          vec3 pos=vec3(0.);
          vec2 offset=vec2(0.);
          coord=vec4(position.xy,a,b);
          life=vec4(1.,u,w,d);
          ${vertex}
          vec4 mv=modelViewMatrix*vec4(pos,1.);
          mv.xy+=offset*zoom;
          gl_Position=projectionMatrix*mv;
        }`,
      fragment:shared+`
        float stroke(float x,float width){float aa=max(fwidth(x)*.62,.00045);return 1.-smoothstep(width-aa,width+aa,abs(x));}
        void main(){
          float t=tempo,alpha=0.;
          vec2 q=coord.xy;
          vec3 col=vec3(0.);
          ${fragment}
          alpha=sat(alpha*life.x*gain);
          if(alpha<.001)discard;
          if(style==3.){
            alpha=mix(alpha,floor(alpha*5.+.45)*.2,smoothstep(.06,.22,alpha));
            col=mix(ink,floor(col*5.+.56)*.2,.95);
          }
          if(style==1.){
            col=mix(col,vec3(dot(col,vec3(.27,.62,.11))),.23);
            col*=.67;
          }
          gl_FragColor=vec4(max(col,vec3(0.)),alpha);
        }`
    })
    mountProfile(group,geometry,mat,'Wzmocnienie · '+label,order)
  }
}
