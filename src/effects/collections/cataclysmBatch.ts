import {instancedFromOwned} from '../../core/geometry/instanced.js'
import {fxMaterial} from '../../core/material.js'
import * as T from 'three'
import {createShapes} from './cataclysmShapes.js'
import {createRays} from './cataclysmRays.js'

export function createBatches(group,params,none,{fine,quality,lod,cut,density,rain}){
  const base=`
    #define CALDERA_DETAIL ${fine?1:0}
    uniform vec3 darkX,midX,lightX;
    uniform vec2 windX;
    uniform float clockX,phaseX,startX,vitalX,fluxX,modeX,affinityX;
    const float tau=6.28318530718;
    varying vec2 uvX;
    varying vec4 styleX;
    varying vec3 localX;
  `
  const field=`
    uniform sampler2D noiseX;
    float n2(vec2 p){
      vec2 f=fract(p);
      return texture2D(noiseX,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
    }
    float fb(vec2 p){
      mat2 m=mat2(1.71,1.27,-1.27,1.71);
      float v=n2(p);p=m*p+.84;
      #if CALDERA_DETAIL
        v=.56*v+.27*n2(p);p=m*p+.74;
        return v+.17*n2(p);
      #else
        return .67*v+.33*n2(p);
      #endif
    }
    float halo(float d,float v){return exp(-abs(d)*v);}
    float ink(float d,float w){
      float a=clamp(.65*fwidth(d),.00065,.036);
      return 1.-smoothstep(w-a,w+a,abs(d));
    }
  `
  // A fixed set of GPU batches. Tracks only replace packed instance records.
  const pools=[]
  function batch(label,order,capacity,vert,frag,{blend=true,parts=1,extra='',noise=true,initialize}:{
  blend?:boolean,parts?:number,extra?:string,noise?:boolean,
  initialize?:(...buffers:Float32Array[])=>void
}={}){
    const g=instancedFromOwned(new T.PlaneGeometry(2,2,parts,1))
    const attrs=['aStart','aFinish','aParam','aHint'].map(name=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
      a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a)
      return a
    })
    g.instanceCount=0
    const m=fxMaterial({
      uniforms:params,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      blending:blend?T.AdditiveBlending:T.NormalBlending,chunks:['sat','rot'],
      vertex:base+`
        attribute vec4 aStart,aFinish,aParam,aHint;
        ${extra}
        void main(){
          styleX=aParam;
          uvX=position.xy;localX=vec3(0.);
          float t=clockX;
          vec4 mv=modelViewMatrix*vec4(aStart.xyz,1.);
          float unit=length(modelViewMatrix[0].xyz);
          ${vert}
          gl_Position=projectionMatrix*mv;
        }`,
      fragment:base+(noise?field:'')+`
        void main(){
          vec2 q=uvX;
          float t=clockX,s=styleX.x;
          vec3 col=midX;
          float alpha=1.;
          ${frag}
          alpha*=styleX.z*vitalX;
          if(alpha<.0014)discard;
          if(modeX<.5){
            alpha=floor(alpha*5.+.68)*.2;
            col=floor(min(col,vec3(1.25))*5.+.32)/5.;
          }else if(modeX<1.5)col=min(col*1.12,vec3(1.46));
          gl_FragColor=vec4(clamp(col,vec3(0.),vec3(8.)),sat(alpha));
        }`
    })
    const obj=new T.Mesh(g,m)
    obj.name='VFX · '+label;obj.frustumCulled=false;obj.renderOrder=order;group.add(obj)
    const [start,finish,param,hints]=attrs.map(a=>a.array as Float32Array)
    const b={n:0,finish(){
      obj.visible=this.n>0;g.instanceCount=this.n
      if(!this.n)return
      for(const a of attrs){a.clearUpdateRanges();a.addUpdateRange(0,this.n*4);a.needsUpdate=true}
    },write(p,v,width,k,phase,amp,angle=0,aux=0,hint=none,last=0){
      if(width<.001||amp<.002||this.n>=capacity)return
      const i=4*this.n++
      start[i]=p[0];start[i+1]=p[1];start[i+2]=p[2];start[i+3]=width
      finish[i]=v[0];finish[i+1]=v[1];finish[i+2]=v[2];finish[i+3]=aux
      param[i]=k;param[i+1]=phase;param[i+2]=amp;param[i+3]=angle
      hints[i]=hint[0];hints[i+1]=hint[1];hints[i+2]=hint[2];hints[i+3]=last
    }}
    if(initialize){
      initialize(start,finish,param,hints)
      b.n=capacity
      b.finish()
    }else pools.push(b)
    return b
  }
  const shapes=createShapes(batch)
  const rays=createRays(batch,{quality,lod,cut,density,rain})
  return {pools,...shapes,...rays}
}
