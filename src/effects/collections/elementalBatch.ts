import {polar as glslPolar,parabolicBell,atlasFieldNoise} from '../../core/glsl/index.js'
import {fxMaterial} from '../../core/material.js'
import {instancedGrid} from '../../core/geometry/index.js'
import * as T from 'three'
import {sampleVolume} from './spatial.js'

export function createElementalBatch({group,detail,rand,uniforms,gale}){
  const header=`
    ${sampleVolume}
    uniform sampler2D atlas;
    uniform vec3 deep,mid,hot;
    uniform vec2 drift;
    uniform float t,phase,life,flowCount,hand,reach,heightScale,girth,variation,style,energy,randSeed;
    varying vec2 uv0,flowCoord;
    varying vec3 world,rayStart,rayEnd,streamNormal;
    varying vec4 info;
    const float tau=6.28318530718;
    ${gale?`
    uniform float period;
    uniform vec2 eddy;
    // Keep forward advection while fitting a whole number of laps.
    float laps(float hz){return phase*max(1.,floor(.5+period*hz));}
    float turns(float radians){return tau*laps(radians/tau);}
    `:''}${parabolicBell}
    ${atlasFieldNoise(detail>.6)}
    ${glslPolar}
    vec3 palette(float h){return mix(mix(deep,mid,sat(2.*h)),hot,sat(2.*h-1.));}
    float lifeOf(float z){return smoothstep(.0,.13,z)*(1.-smoothstep(.59,1.,z));}
    vec3 bent(vec3 p){
      p.x*=reach;
      p.y*=heightScale;
      p.z*=min(reach,1.07);
      p.xz+=drift*min(p.y,5.)*.014;
      ${gale?`
      if(variation==3.){
        p.x*=.8+.2*cos(phase*tau);
        p.z+=.47*sin(phase*tau)*p.x;
      }
      if(variation==5.)p.x+=.22*sin(phase*tau+.27*p.y);
      `:`if(variation==3.)p.x*=cos(phase*tau*.62);
      if(variation==5.)p.x+=.22*sin(phase*tau*.93+.27*p.y);
      `}if(variation==7.)p.z+=.34*sin(3.*p.y+phase*tau);
      if(variation==9.)p.xz*=1.+.069*cos(phase*tau*2.-p.y);
      return p;
    }
  `
  // An indexed cross section is shared per draw. Animation only changes
  // uniforms, including the ballistic paths and all stream cross sections.
  function batch(name,{order,instances,columns:nx,rows:ny},motion,surface,model=''){
    const count=Math.max(1,Math.round(instances))
    const geo=instancedGrid(nx,ny,{typed:true})
    const A=new Float32Array(count*4),B=new Float32Array(count*4)
    for(let i=0,j=0;i<count;i++,j+=4){
      A[j]=rand();A[j+1]=rand();A[j+2]=rand();A[j+3]=rand()
      B[j]=rand();B[j+1]=rand();B[j+2]=i;B[j+3]=(i+.5)/count
    }
    geo.setAttribute('attrA',new T.InstancedBufferAttribute(A,4))
    geo.setAttribute('attrB',new T.InstancedBufferAttribute(B,4))
    geo.instanceCount=count
    const mat=fxMaterial({
      name:'Elemental · '+name,uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,forceSinglePass:true,
      chunks:['sat'],
      vertex:header+model+`
        attribute vec4 attrA,attrB;
        void main(){
          float a=attrA.x,b=attrA.y,c=attrA.z,d=attrA.w,e=attrB.x,f=attrB.y;
          float j=attrB.z,i=attrB.w,u=position.x,v=position.y;
          vec2 q=position.xy*2.-1.;
          rayStart=vec3(0.);rayEnd=vec3(0.);streamNormal=vec3(0.);
          uv0=q;flowCoord=position.xy;info=vec4(a,b,c,1.);
          vec3 p=vec3(0.),velocity=vec3(0.,1.,0.);vec2 size=vec2(0.);
          ${motion}
          world=(modelMatrix*vec4(p,1.)).xyz;
          vec4 mv=modelViewMatrix*vec4(p,1.);
          vec2 dir=(modelViewMatrix*vec4(velocity,0.)).xy;
          dir/=max(length(dir),1.e-6);
          mv.xy+=mat2(dir.y,-dir.x,dir.x,dir.y)*(q*size)*length(modelViewMatrix[0].xyz);
          gl_Position=projectionMatrix*mv;
        }`,
      fragment:header+`
        vec3 facet(vec3 rip){
          vec3 n=cross(dFdx(world),dFdy(world));
          return normalize(n*inversesqrt(max(dot(n,n),1.e-18))+rip+vec3(.00001));
        }
        float edge(float x,float target){float w=max(fwidth(x)*.68,.005);return 1.-smoothstep(target-w,target+w,x);}
        void main(){
          vec3 col=hot;
          float alpha=info.w;
          vec2 q=uv0;
          ${surface}
          if(style==1.)col=mix(col,vec3(dot(col,vec3(.23,.66,.11))),.093)*.79;
          if(style==2.)col=mix(col,floor(col*8.+.5)/8.,.44);
          if(style==3.){col=floor(min(col,vec3(1.62))*5.+.41)/5.;alpha=smoothstep(.15,.23,alpha)*.95;}
          alpha*=life;
          if(alpha<.006)discard;
          gl_FragColor=vec4(max(vec3(0.),col),sat(alpha));
        }`
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.frustumCulled=false;mesh.renderOrder=order;mesh.name='Elemental · '+name
    group.add(mesh)
    return mat
  }
  return batch
}
