import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

// Burning gas as camera-facing billows. Premultiplied colour lets one draw
// hold both the light of the fire and the soot that covers what is behind.
export const billow=`
varying vec2 disc;
varying vec4 puff;
uniform vec3 fireColor,hotColor,ashColor;
uniform float soot;
void main(){
  float r2=dot(disc,disc);
  if(r2>1.)discard;
  float u=puff.x,seed=puff.y,heatScale=puff.z;
  float dome=sqrt(1.-r2);
  vec2 q=disc*(1.55-.5*u)+seed*vec2(17.3,9.1);
  float a=n2(q*1.6-vec2(0.,1.1*u));
  float b=n2(q*3.7+2.3*a-1.6*u);
  float c=n2(q*8.9+1.9*b);
  float body=.5*a+.32*b+.18*c;
  float dense=smoothstep(.0,.36+.42*u,dome*.98+body*1.15-.84-.5*u*u);
  float heat=clamp(1.7*body+.35*dome-.42-1.5*u+.25*(c-.5),0.,1.)*heatScale;
  float shade=.35+.65*clamp(.5+.55*disc.y+.35*disc.x+1.4*(body-.5),0.,1.);
  vec3 smoke=ashColor*shade*(.5+.9*c);
  vec3 fire=fireColor*(.2*smoothstep(.02,.2,heat)+1.5*smoothstep(.2,.66,heat))+hotColor*(3.*smoothstep(.62,1.2,heat));
  float cover=clamp(soot*(.5+.6*smoothstep(.08,.45,u)),0.,.94);
  float fade=puff.w*(1.-smoothstep(.62,1.,u));
  gl_FragColor=vec4((fire*(.45+.55*dome)+smoke*cover)*dense*fade,dense*fade*cover);
}`

export const premultiplied={transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}

export function billowMaterial(vertex,uniforms,manner){
  const color=(hex,gain=1)=>({value:new T.Color(hex).multiplyScalar(gain)})
  return fxMaterial({vertex,fragment:billow,chunks:['hash21_a','n2'],side:T.DoubleSide,forceSinglePass:true,...premultiplied,
    uniforms:{...uniforms,fireColor:color(manner.fire),hotColor:color(manner.hot),ashColor:color(manner.ash,.55),soot:{value:manner.soot}}})
}

export function cards(rows){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geometry.setIndex([0,1,2,0,2,3])
  let count=0
  for(const [name,[values,size]] of Object.entries<[ArrayLike<number>,number]>(rows)){
    geometry.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),size))
    count=values.length/size
  }
  geometry.instanceCount=count
  return geometry
}
