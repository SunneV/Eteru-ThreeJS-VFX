import * as T from 'three'
import {particleSeeds,noiseTexture} from '../particleData.js'
import {polar as glslPolar} from '../../core/glsl/index.js'
import {fxMaterial} from '../../core/material.js'

const header = `
    uniform float time,code,turb,mode,extra;
    uniform vec2 wind;
    uniform vec3 base,mid,tip;
    varying vec4 info;
    varying vec2 coord;
    const float tau=6.28318530718;
    float bell(float a){return max(0.,4.*a*(1.-a));}
    float fade(float a){return smoothstep(0.,.09,a)*(1.-smoothstep(.68,1.,a));}
    ${glslPolar}
    vec3 palette(float h){return mix(mix(base,mid,sat(2.*h)),tip,sat(2.*h-1.));}
  `;

function strip(segments){
  const geometry=new T.InstancedBufferGeometry()
  const position=new T.Float32BufferAttribute(6*(segments+1),3)
  const Index=2*(segments+1)>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute
  const index=new Index(6*segments,1),ids=index.array
  for(let j=0;j<=segments;j++){
    const i=j*2,x=2*j/segments-1
    position.setXYZ(i,x,-1,0);position.setXYZ(i+1,x,1,0)
    if(j===segments)break
    const q=j*6
    ids[q]=i;ids[q+1]=i+2;ids[q+2]=i+1
    ids[q+3]=i+1;ids[q+4]=i+2;ids[q+5]=i+3
  }
  geometry.setAttribute('position',position);geometry.setIndex(index)
  return geometry
}

export function particleEmitter(group,u,{kind,density,mod,smoothness,extraCount,random}){
  let texRefs=0,atlas;
  return function emit(count,move,shade,order=6,segments=1,fixed=false) {
    const n = fixed ? count : Math.max(1,Math.round(count*extraCount*density*(mod?.44:1)));
    if(segments>12)segments=Math.max(9,Math.ceil(segments*smoothness))
    const geometry=strip(segments)
    const [rand,rand2]=particleSeeds(n,random)
    geometry.setAttribute('randoms',new T.InstancedBufferAttribute(rand,4));
    geometry.setAttribute('offsets',new T.InstancedBufferAttribute(rand2,4));
    geometry.instanceCount=n;
    const textured=shade.includes('n2(');
    if(textured&&!atlas){
      atlas=noiseTexture(random,128)
      // The last textured pass owns the atlas. Skip the generic uniform sweep.
      atlas.userData.shared=true
      u.grain.value=atlas
    }
    const material = fxMaterial({
      uniforms:u, side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,forceSinglePass:true,
      chunks:['sat','spin'],
      vertex:header+`
        attribute vec4 randoms,offsets;
        void main(){
          float t=time, a=randoms.x,b=randoms.y,c=randoms.z,d=randoms.w;
          float e=offsets.x,f=offsets.y,i=offsets.z,j=offsets.w;
          float r=fract(a+t*.5), h=c, alpha=1., angle=0.;
          float v=(position.x+1.)*.5, w=position.y;
          vec3 p=vec3(0.);
          vec2 sz=vec2(.1);
          coord=position.xy;
          bool flatOnGround=false;
          ${move}
          info=vec4(r,h,alpha,e);
          vec2 q=spin(angle)*(position.xy*sz);
          if(flatOnGround) p.xz+=q;
          vec4 mv=modelViewMatrix*vec4(p,1.);
          if(!flatOnGround) mv.xy+=q*length(modelViewMatrix[0].xyz);
          gl_Position=projectionMatrix*mv;
        }`,
      fragment:header+(textured?`
        uniform sampler2D grain;
        float n2(vec2 xy){
          vec2 u=fract(xy);
          return texture2D(grain,(floor(xy)+.5+u*u*(3.-2.*u))/128.).r;
        }`:'')+`
        float edge(float x,float dist){
          float aa=max(.008,.66*fwidth(dist));
          return 1.-smoothstep(x-aa,x+aa,dist);
        }
        void main(){
          vec2 q=coord;
          float r=info.x,h=info.y,k=info.w,alpha=info.z,l=length(q);
          vec3 col=palette(h);
          ${shade}
          if(alpha<.003)discard;
          gl_FragColor=vec4(col,sat(alpha));
        }`
    });
    if(textured) {
      texRefs++;
      material.addEventListener('dispose',function releaseGrain(){
        material.removeEventListener('dispose',releaseGrain)
        if(--texRefs===0)atlas.dispose()
      })
    }
    const mesh=new T.Mesh(geometry,material);
    mesh.frustumCulled=false;
    mesh.renderOrder=order;
    mesh.name='VFX · '+kind;
    group.add(mesh);
  }
}
