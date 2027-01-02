import {sat,sq,hash21_a,noise2} from '../../core/glsl/index.js'

export const shared=`
uniform vec3 ink,amber,white;
uniform vec2 wind;
uniform vec3 head;
uniform float zt,p,school,form,orderNo,H,spin,charge,seal,thrust,flight,age,echo,front,burst,flow,opening,afterlight,seed,styleMode,grain;
uniform vec3 curve;
const float PI=3.14159265359,TAU=6.28318530718;
vec2 unit(float a){return vec2(cos(a),sin(a));}
${sat}
${sq}
${hash21_a}
${noise2}
float mist(vec2 q){
  float n=.5*noise2(q); q=mat2(1.71,-1.27,1.27,1.71)*q+3.1;
  n+=.25*noise2(q);q=mat2(1.1,-1.81,1.81,1.1)*q+6.3;
  n+=.15*noise2(q)+.1*noise2(q*2.35);
  return n;
}
vec3 path(float f){
  vec2 xz=unit(curve.z+f*curve.y)*sin(PI*f)*curve.x;
  return vec3(xz.x,H*(1.-f),xz.y);
}
vec3 grade(vec3 col){
  if(styleMode==1.)return mix(col,vec3(dot(col,vec3(.25,.65,.1))),.25)*.79;
  if(styleMode==2.)return col*1.14;
  if(styleMode==3.)return floor(col*5.+.42)/5.;
  return col;
}
`
export const finish=`
  #include <colorspace_fragment>
`
export const planeVertex=`
  varying vec2 uv0;
  void main(){
    uv0=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
