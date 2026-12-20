import {particleSeeds} from '../particleData.js'
import {polar as glslPolar} from '../../core/glsl/index.js'
import {volumeBytes,volumeMap} from '../volumeNoise.js'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/index.js'
import {instanceBands} from '../../core/geometry/instanceBands.js'
import * as T from 'three'
import {chainDelay} from '../../engine/events/flames.js'

let cached
function thermalLattice(){
  // Texture contents remain independently editable by live tools.
  return volumeMap((cached??=volumeBytes(347)).slice())
}
const header=`
    uniform vec3 shade,tint,bright;
    uniform float detail,seconds,turbulence,extra,period,ember,ident,origin;
    uniform vec2 air;
    varying vec2 uv0;
    varying float localEvent;
    varying vec4 life,patchData;
    const float tau=6.28318530718;
    ${glslPolar}
    mat2 rot(float a){vec2 z=polar(a);return mat2(z.x,z.y,-z.y,z.x);}
    float ageAt(float t){return fract(t/period)*period;}
    float pulse(float t){return .91+.053*sin(t*12.7)+.043*sin(25.3*t)+.03*sin(5.1*t);}
    vec3 temp(float heat){
      float a=sat(heat);
      vec3 cool=mix(shade*.28,tint*1.19,smoothstep(.02,.74,a));
      vec3 warm=mix(cool,bright*vec3(2.4,1.53,.76),smoothstep(.72,1.09,a));
      vec3 palette=mix(cool,bright*1.76,smoothstep(.64,1.09,a));
      return mix(palette,warm,ember)*(1.+2.65*max(0.,heat-.75));
    }
  `
const noise=`
    uniform sampler2D lattice;
    float n(vec3 p){
      vec3 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      vec2 c=texture2D(lattice,(i.xy+f.xy+i.z*vec2(37.,17.)+.5)/256.).rg;
      return mix(c.x,c.y,f.z);
    }
    const mat3 twist=mat3(.00,.8,.60,-.8,.36,-.48,-.60,-.48,.64);
    float field(vec3 p){
      float f=n(p)*.485;
      p=twist*p*2.08+13.81;
      f+=n(p)*.257;
      if(detail>=3.)return .5+(f-.371)*1.12;
      p=twist*p*2.06+7.13;
      f+=n(p)*.138;
      if(detail>=2.)return .5+(f-.44)*1.06;
      p=twist*p*2.04+31.7;
      f+=n(p)*.077;
      p=twist*p*2.03+12.6;
      return f+n(p)*.043;
    }
  `

export function combustionDraw(group,uniforms,{recipe,kind,mist,chain,lod,random}){
  return function draw(count,order,vs,fs,{add=false,textured=true,segments=1}={}){
    if(textured&&!uniforms.lattice)uniforms.lattice={value:thermalLattice()}
    const rows=segments===1?1:Math.max(9,Math.ceil(segments*[1.69,1.25,.84,.56][Math.min(3,lod)]))
    const budget=count>5&&lod>=2?.68:1
    const num=chain?3*Math.max(1,Math.round(count*budget*.48)):Math.max(1,Math.round(count*budget))
    const [a,b]=particleSeeds(num,random)
    const g=instancedPlane({segY:rows,count:num,attributes:{jitter:[a,4],params:[b,4]}})
    const mat=fxMaterial({
      uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      blending:add?T.AdditiveBlending:T.NormalBlending,chunks:['sat'],
      vertex:header+`
        attribute vec4 jitter,params;
        vec4 mv(vec3 p){return modelViewMatrix*vec4(p,1.);}
        float scaleOf(){return length(modelViewMatrix[0].xyz);}
        void main(){
          float t=seconds,evt=ageAt(t),a=jitter.x,b=jitter.y,c=jitter.z,d=jitter.w;
          float e=params.x,f=params.y,i=params.z,j=params.w;
          ${chain?`
            float lane=mod(j,3.);
            float local=evt-period*lane*${chainDelay};
            evt=max(0.,local);
          `:''}
          localEvent=evt;
          vec3 pos=vec3(0.);
          uv0=position.xy;life=vec4(0.);patchData=jitter;
          vec2 offset=vec2(0.);
          ${vs}
          ${chain?`
            pos.x+=1.76*(lane-1.);
            if(local<0.)life.x=0.;
            else life.x*=smoothstep(.0,.026,local);
          `:''}
          if(life.x<.0009){gl_Position=vec4(3.,3.,3.,1.);return;}
          vec4 view=mv(pos);
          view.xy+=offset*scaleOf();
          gl_Position=projectionMatrix*view;
        }`,
      fragment:header+(textured?noise:'')+`
        void main(){
          float t=seconds,evt=localEvent;
          vec2 q=uv0;
          float fade=life.x,age=life.y,s=life.z,h=life.w;
          float alpha=0.;
          vec3 col=vec3(0.);
          ${fs}
          if(alpha<.001)discard;
          gl_FragColor=vec4(max(col,vec3(0.)),sat(alpha));
        }`
    })
    const mesh=new T.Mesh(g,mat)
    mesh.frustumCulled=false;mesh.renderOrder=order;mesh.name='Thermal transport · '+kind
    group.add(mesh)
    if(recipe.splitParts&&mist)instanceBands(mesh,'params','Low mist','High mist')
  }
}
